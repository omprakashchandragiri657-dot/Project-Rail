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

module.exports = router;
