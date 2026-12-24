const { createBooking } = require('../createBooking');
const ApiError = require('../utils/ApiError');

const User = require('../models/User');
const Train = require('../models/Train');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Passenger = require('../models/Passenger');
const Seat = require('../models/Seat');
const SeatAllocation = require('../models/SeatAllocation');
const mongoose = require('mongoose');

const models = {
  Schedule,
  Train,
  Booking,
  Passenger,
  Seat,
  SeatAllocation,
};

// Mongoose instance wrapped so createBooking's conn.base.Types.ObjectId() works
const conn = { base: mongoose, ...mongoose };

const createBookingService = async ({ userId, request, idempotencyKey }) => {
  if (!idempotencyKey) {
    throw new ApiError(400, 'Idempotency key required');
  }
  if (!request || !request.passengers?.length) {
    throw new ApiError(400, 'No passengers');
  }

  const { scheduleId, fromStation, toStation, coachCategory } = request;

  // Validate schedule exists
  const schedule = await Schedule.findById(scheduleId).lean();
  if (!schedule) {
    throw new ApiError(404, 'Schedule not found');
  }

  // Validate train exists
  const train = await Train.findById(schedule.trainId).lean();
  if (!train) {
    throw new ApiError(404, 'Train not found');
  }

  // Validate coach category exists on train
  const category = train.coachCategories.find(
    (c) => c.name === coachCategory
  );
  if (!category) {
    throw new ApiError(400, 'Invalid coach category');
  }

  // Fare calculation per SRS FR-06:
  // Fare per passenger = reservation charge + (rate per km × distance between stations)
  const stops = [...train.stops].sort((a, b) => a.stopOrder - b.stopOrder);
  const fromIdx = stops.findIndex((s) => s.stationCode === fromStation);
  const toIdx = stops.findIndex((s) => s.stationCode === toStation);
  if (fromIdx < 0 || toIdx <= fromIdx) {
    throw new ApiError(400, 'Invalid journey');
  }

  const distanceKm =
    stops[toIdx].distanceKm - stops[fromIdx].distanceKm;
  const farePerPassenger =
    category.reservationCharge + category.ratePerKm * distanceKm;
  const totalFare = farePerPassenger * request.passengers.length;

  const computeFare = () => totalFare;

  const result = await createBooking({
    conn,
    models,
    userId,
    idempotencyKey,
    request,
    computeFare,
  });

  return result;
};

const getMyBookings = async (userId) => {
  const bookings = await Booking.find({ userId })
    .populate('trainId', 'trainNumber trainName')
    .populate('scheduleId', 'journeyDate departureTime arrivalTime scheduleStatus')
    .sort({ createdAt: -1 })
    .lean();
  return { bookings };
};

const getBookingByPnr = async (userId, pnr) => {
  const booking = await Booking.findOne({ userId, pnr })
    .populate('trainId', 'trainNumber trainName')
    .populate('scheduleId', 'journeyDate departureTime arrivalTime scheduleStatus')
    .lean();
  if (!booking) throw new ApiError(404, 'Booking not found');
  const passengers = await Passenger.find({ bookingId: booking._id }).lean();
  return { ...booking, passengers };
};

const getBookingById = async (userId, bookingId) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new ApiError(400, 'Invalid booking ID');
  }
  const booking = await Booking.findOne({ _id: bookingId, userId })
    .populate('trainId', 'trainNumber trainName')
    .populate('scheduleId', 'journeyDate departureTime arrivalTime scheduleStatus')
    .lean();
  if (!booking) throw new ApiError(404, 'Booking not found');
  const passengers = await Passenger.find({ bookingId: booking._id }).lean();
  return { ...booking, passengers };
};

const cancelBooking = async (userId, bookingId) => {
  if (!mongoose.isValidObjectId(bookingId)) {
    throw new ApiError(400, 'Invalid booking ID');
  }
  const booking = await Booking.findOne({ _id: bookingId, userId });
  if (!booking) throw new ApiError(404, 'Booking not found');
  if (booking.bookingStatus === 'Cancelled') return booking;
  booking.bookingStatus = 'Cancelled';
  booking.cancelledAt = new Date();
  await booking.save();
  await Passenger.updateMany({ bookingId: booking._id }, { reservationStatus: 'Cancelled' });
  await SeatAllocation.deleteMany({ passengerId: { $in: await Passenger.distinct('_id', { bookingId: booking._id }) } });
  return booking;
};

module.exports = {
  createBookingService,
  getMyBookings,
  getBookingByPnr,
  getBookingById,
  cancelBooking
};
