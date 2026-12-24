const bookingService = require('../services/bookingService');
const asyncHandler = require('../utils/asyncHandler');

const createBooking = asyncHandler(async (req, res) => {
  const { scheduleId, fromStation, toStation, coachCategory, passengers } =
    req.body;
  const idempotencyKey = req.headers['idempotency-key'];
  const userId = req.user.id;

  const result = await bookingService.createBookingService({
    userId,
    request: {
      scheduleId,
      fromStation,
      toStation,
      coachCategory,
      passengers,
    },
    idempotencyKey,
  });

  res.status(201).json({
    success: true,
    message: result.replayed
      ? 'Booking retrieved (idempotent replay)'
      : 'Booking created successfully',
    data: {
      booking: result.booking,
      passengers: result.passengers,
      replayed: result.replayed,
    },
  });
});

module.exports = { createBooking };
