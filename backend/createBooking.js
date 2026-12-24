const crypto = require('crypto');

class ApiError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const fingerprint = (r) => crypto.createHash('sha256').update(JSON.stringify([
  r.scheduleId, r.fromStation, r.toStation, r.coachCategory,
  r.passengers.map((p) => [p.passengerName, p.age, p.gender]),
])).digest('hex');

// userId comes from the JWT, never from the request body.
// models: { Schedule, Train, Booking, Passenger, Seat, SeatAllocation }
async function createBooking({ conn, models, userId, request, idempotencyKey, computeFare }) {
  const { Schedule, Train, Booking, Passenger, Seat, SeatAllocation } = models;
  if (!idempotencyKey) throw new ApiError(400, 'Idempotency key required');
  if (!request.passengers?.length) throw new ApiError(400, 'No passengers');
  const requestHash = fingerprint(request);

  for (let attempt = 1; attempt <= 3; attempt++) {
    // Replay check, repeated on every attempt
    const existing = await Booking.findOne({ userId, idempotencyKey }).lean();
    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new ApiError(409, 'Idempotency key reused with a different request');
      }
      const passengers = await Passenger.find({ bookingId: existing._id }).lean();
      return { booking: existing, passengers, replayed: true };
    }

    const session = await conn.startSession();
    try {
      let result;
      // The driver retries transient errors and unknown commit results itself.
      // The callback can run more than once, so it holds no state between runs.
      await session.withTransaction(async () => {
        const { scheduleId, fromStation, toStation, coachCategory } = request;
        const schedule = await Schedule.findById(scheduleId).session(session).lean();
        if (!schedule) throw new ApiError(404, 'Schedule not found');
        const train = await Train.findById(schedule.trainId).session(session).lean();

        const stops = [...train.stops].sort((a, b) => a.stopOrder - b.stopOrder);
        const from = stops.findIndex((s) => s.stationCode === fromStation);
        const to = stops.findIndex((s) => s.stationCode === toStation);
        if (from < 0 || to <= from) throw new ApiError(400, 'Invalid journey');
        const segments = Array.from({ length: to - from }, (_, i) => from + i);

        // Seats taken on ANY requested segment, read inside this transaction
        const taken = await SeatAllocation.find(
          { scheduleId, coachCategory, segmentIndex: { $in: segments } }
        ).session(session).lean();
        const takenKeys = new Set(taken.map((a) => `${a.coachNumber}:${a.seatNumber}`));
        const free = (await Seat.find({ scheduleId, coachCategory, seatStatus: 'Available' })
          .session(session).lean())
          .filter((s) => !takenKeys.has(`${s.coachNumber}:${s.seatNumber}`));
        if (free.length < request.passengers.length) {
          throw new ApiError(409, 'Not enough seats');
        }

        const [booking] = await Booking.create([{
          userId, scheduleId, fromStation, toStation, coachCategory,
          idempotencyKey, requestHash,
          pnr: String(crypto.randomInt(1e9, 1e10)),
          totalFare: computeFare({ train, from, to, coachCategory, count: request.passengers.length }),
          bookingStatus: 'Confirmed',
        }], { session });

        // Pair each passenger with a seat BEFORE inserting, so no index matching is needed later
        const pairs = request.passengers.map((p, i) => ({
          seat: free[i],
          passenger: {
            _id: new conn.base.Types.ObjectId(),
            bookingId: booking._id,
            passengerName: p.passengerName, age: p.age, gender: p.gender,
            reservationStatus: 'Confirmed', // decided by the server
          },
        }));
        const passengers = await Passenger.insertMany(pairs.map((x) => x.passenger), { session });
        await SeatAllocation.insertMany(pairs.flatMap(({ seat, passenger }) =>
          segments.map((segmentIndex) => ({
            scheduleId, coachCategory,
            coachNumber: seat.coachNumber, seatNumber: seat.seatNumber,
            segmentIndex, passengerId: passenger._id,
          }))), { session });

        result = { booking: booking.toObject(), passengers, replayed: false };
      });
      return result;
    } catch (err) {
      // Duplicate key (seat, PNR or idempotency key): start again with fresh reads
      if (err.code === 11000) continue;
      if (err.hasErrorLabel?.('UnknownTransactionCommitResult')) {
        throw new ApiError(503, 'Outcome unknown. Retry with the same idempotency key');
      }
      throw err;
    } finally {
      await session.endSession();
    }
  }
  throw new ApiError(409, 'Could not complete booking, please retry');
}

module.exports = { createBooking, ApiError };
