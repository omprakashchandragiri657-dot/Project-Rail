// Integration tests for booking workflow using production models and MongoMemoryReplSet
// Run with: node --test booking.integration.test.js
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { createBooking } = require('../createBooking');
const Train = require('../models/Train');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Passenger = require('../models/Passenger');
const Seat = require('../models/Seat');
const SeatAllocation = require('../models/SeatAllocation');

const { Schema, Types } = mongoose;

const models = {
  Schedule,
  Train,
  Booking,
  Passenger,
  Seat,
  SeatAllocation,
};

const conn = { base: mongoose, ...mongoose };

const userId = new Types.ObjectId();
let replSet;
let scheduleId;
let trainId;

before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all(Object.values(models).map((m) => m.init()));
});

after(async () => {
  await mongoose.disconnect();
  await replSet.stop();
});

beforeEach(async () => {
  await Promise.all(Object.values(models).map((m) => m.deleteMany({})));

  const train = await Train.create({
    trainNumber: '12001',
    trainName: 'Integration Test Express',
    stops: [
      { stationCode: 'A', stopOrder: 1, arrivalTime: '08:00', departureTime: '08:05', distanceKm: 0 },
      { stationCode: 'B', stopOrder: 2, arrivalTime: '09:00', departureTime: '09:10', distanceKm: 100 },
      { stationCode: 'C', stopOrder: 3, arrivalTime: '10:00', departureTime: '10:05', distanceKm: 200 },
    ],
    coachCategories: [
      { name: 'SL', seatCount: 2, racLimit: 0, reservationCharge: 20, ratePerKm: 0.5 },
    ],
    isActive: true,
  });
  trainId = train._id;

  const schedule = await Schedule.create({
    trainId,
    journeyDate: new Date('2099-01-01'),
    departureTime: '08:00',
    arrivalTime: '10:00',
    scheduleStatus: 'active',
  });
  scheduleId = schedule._id;

  await Seat.create([
    { scheduleId, coachCategory: 'SL', coachNumber: 'S1', seatNumber: 1, seatStatus: 'Available' },
    { scheduleId, coachCategory: 'SL', coachNumber: 'S1', seatNumber: 2, seatStatus: 'Available' },
  ]);
});

const book = (key, from = 'A', to = 'C', name = 'Asha') =>
  createBooking({
    conn,
    models,
    userId,
    idempotencyKey: key,
    computeFare: () => 100,
    request: {
      scheduleId: String(scheduleId),
      fromStation: from,
      toStation: to,
      coachCategory: 'SL',
      passengers: [{ passengerName: name, age: 30, gender: 'F' }],
    },
  });

const countBookings = () => Booking.countDocuments();
const countPassengers = () => Passenger.countDocuments();
const countSeatAllocations = () => SeatAllocation.countDocuments();

test('successful booking creates booking, passenger, and seat allocations', async () => {
  const result = await book('k1');
  assert.equal(result.replayed, false);
  assert.ok(result.booking.pnr);
  assert.equal(result.booking.bookingStatus, 'Confirmed');
  assert.equal(result.passengers.length, 1);
  assert.equal(await countBookings(), 1);
  assert.equal(await countPassengers(), 1);
  assert.equal(await countSeatAllocations(), 2);
});

test('same idempotency key submitted concurrently creates exactly one booking', async () => {
  const results = await Promise.all([
    book('same-key'),
    book('same-key'),
    book('same-key'),
  ]);

  assert.equal(results.length, 3);
  const pnrs = new Set(results.map((r) => r.booking.pnr));
  assert.equal(pnrs.size, 1);
  assert.equal(await countBookings(), 1);
  assert.equal(await countPassengers(), 1);
});

test('same idempotency key with a different request is rejected', async () => {
  await book('diff-key', 'A', 'C', 'Asha');
  await assert.rejects(
    book('diff-key', 'A', 'C', 'Ravi'),
    { message: 'Idempotency key reused with a different request' }
  );
  assert.equal(await countBookings(), 1);
});

test('last-seat concurrency protection: exactly one wins', async () => {
  await book('pre-book', 'A', 'B', 'Pre');

  const results = await Promise.allSettled(
    Array.from({ length: 10 }, (_, i) => book(`last-seat-${i}`))
  );

  const fulfilled = results.filter((r) => r.status === 'fulfilled');
  const rejected = results.filter((r) => r.status === 'rejected');

  assert.equal(fulfilled.length, 1);
  assert.equal(rejected.length, 9);
  rejected.forEach((r) => {
    assert.equal(r.reason.status, 409);
  });
  assert.equal(await countBookings(), 2);
  assert.equal(await countPassengers(), 2);
  assert.equal(await countSeatAllocations(), 3);
});

test('seat reuse on non-overlapping journey segments', async () => {
  await book('ab-key', 'A', 'B', 'Traveler1');
  await book('bc-key', 'B', 'C', 'Traveler2');

  assert.equal(await countBookings(), 2);
  assert.equal(await countPassengers(), 2);
  assert.equal(await countSeatAllocations(), 2);
});