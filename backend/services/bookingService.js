const mongoose = require('mongoose');
const { createBooking } = require('../createBooking');
const ApiError = require('../utils/ApiError');

const User = require('../models/User');
const Train = require('../models/Train');
const Schedule = require('../models/Schedule');
const Booking = require('../models/Booking');
const Passenger = require('../models/Passenger');
const Seat = require('../models/Seat');
const SeatAllocation = require('../models/SeatAllocation');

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

module.exports = { createBookingService };
