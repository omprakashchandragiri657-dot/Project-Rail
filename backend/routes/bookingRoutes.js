const express = require('express');
const router = express.Router();
const bookingController = require('../controllers/bookingController');
const {
  createBookingValidators,
} = require('../validators/bookingValidators');
const validationMiddleware = require('../middleware/validationMiddleware');
const { protect } = require('../middleware/authMiddleware');

// Authenticated customer booking route
router.post(
  '/',
  protect,
  createBookingValidators,
  validationMiddleware,
  bookingController.createBooking
);
router.get('/my-bookings', protect, bookingController.getMyBookings);
router.get('/pnr/:pnr', protect, bookingController.getBookingByPnr);
router.get('/:bookingId', protect, bookingController.getBookingById);
router.post('/:bookingId/cancel', protect, bookingController.cancelBooking);

module.exports = router;
