const { body, param, query } = require('express-validator');

const createBookingValidators = [
  body('scheduleId')
    .trim()
    .notEmpty()
    .withMessage('Schedule ID is required')
    .isMongoId()
    .withMessage('Schedule ID must be a valid MongoDB ObjectId'),
  body('fromStation')
    .trim()
    .notEmpty()
    .withMessage('From station is required')
    .isAlphanumeric()
    .withMessage('From station must be alphanumeric')
    .toUpperCase(),
  body('toStation')
    .trim()
    .notEmpty()
    .withMessage('To station is required')
    .isAlphanumeric()
    .withMessage('To station must be alphanumeric')
    .toUpperCase(),
  body('coachCategory')
    .trim()
    .notEmpty()
    .withMessage('Coach category is required')
    .isLength({ min: 1, max: 20 })
    .withMessage('Coach category must be between 1 and 20 characters'),
  body('passengers')
    .isArray({ min: 1 })
    .withMessage('Passengers must be a non-empty array'),
  body('passengers.*.passengerName')
    .trim()
    .notEmpty()
    .withMessage('Passenger name is required')
    .isLength({ max: 100 })
    .withMessage('Passenger name must be at most 100 characters'),
  body('passengers.*.age')
    .isInt({ min: 0, max: 120 })
    .withMessage('Age must be between 0 and 120'),
  body('passengers.*.gender')
    .isIn(['M', 'F', 'O'])
    .withMessage('Gender must be M, F, or O'),
];

const bookingIdParam = [
  param('bookingId')
    .trim()
    .notEmpty()
    .withMessage('Booking ID is required')
    .isMongoId()
    .withMessage('Booking ID must be a valid MongoDB ObjectId'),
];

module.exports = {
  createBookingValidators,
  bookingIdParam,
};
