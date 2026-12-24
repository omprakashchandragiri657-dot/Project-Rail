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

const getMyBookings = asyncHandler(async (req, res) => {
  const result = await bookingService.getMyBookings(req.user.id);
  res.status(200).json({
    success: true,
    message: 'Bookings retrieved successfully',
    data: result
  });
});

const getBookingByPnr = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingByPnr(req.user.id, req.params.pnr);
  res.status(200).json({
    success: true,
    message: 'Booking retrieved successfully',
    data: { booking }
  });
});

const getBookingById = asyncHandler(async (req, res) => {
  const booking = await bookingService.getBookingById(req.user.id, req.params.bookingId);
  res.status(200).json({
    success: true,
    message: 'Booking retrieved successfully',
    data: { booking }
  });
});

const cancelBooking = asyncHandler(async (req, res) => {
  const booking = await bookingService.cancelBooking(req.user.id, req.params.bookingId);
  res.status(200).json({
    success: true,
    message: 'Booking cancelled successfully',
    data: { booking }
  });
});

module.exports = {
  createBooking,
  getMyBookings,
  getBookingByPnr,
  getBookingById,
  cancelBooking
};
