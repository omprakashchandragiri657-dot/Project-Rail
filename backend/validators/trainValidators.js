const { body, param, query } = require('express-validator');

const trainNumberParam = [
  param('trainNumber')
    .trim()
    .notEmpty()
    .withMessage('Train number is required')
    .isNumeric()
    .withMessage('Train number must be numeric')
];

const createTrainValidators = [
  body('trainNumber')
    .trim()
    .notEmpty()
    .withMessage('Train number is required')
    .isNumeric()
    .withMessage('Train number must be numeric'),
  body('trainName')
    .trim()
    .notEmpty()
    .withMessage('Train name is required')
    .isLength({ max: 100 })
    .withMessage('Train name must be at most 100 characters'),
  body('stops')
    .optional()
    .isArray({ min: 1 })
    .withMessage('Stops must be a non-empty array'),
  body('stops.*.stationCode')
    .optional()
    .trim()
    .isAlphanumeric()
    .withMessage('Station code must be alphanumeric')
    .toUpperCase(),
  body('stops.*.stopOrder')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Stop order must be a positive integer'),
  body('stops.*.arrivalTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Arrival time must be in HH:MM format'),
  body('stops.*.departureTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Departure time must be in HH:MM format'),
  body('stops.*.dayOffset')
    .optional()
    .isInt({ min: 0 })
    .withMessage('Day offset must be a non-negative integer'),
  body('stops.*.distanceKm')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Distance must be a non-negative number'),
  body('coachCategories')
    .optional()
    .isArray({ min: 1 })
    .withMessage('Coach categories must be a non-empty array'),
  body('coachCategories.*.name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Coach category name is required'),
  body('coachCategories.*.seatCount')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Seat count must be at least 1'),
  body('coachCategories.*.racLimit')
    .optional()
    .isInt({ min: 0 })
    .withMessage('RAC limit must be a non-negative integer'),
  body('coachCategories.*.reservationCharge')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Reservation charge must be non-negative'),
  body('coachCategories.*.ratePerKm')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Rate per km must be non-negative'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

const updateTrainValidators = [
  ...trainNumberParam,
  body('trainName')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Train name must be at most 100 characters'),
  body('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

const trainQueryValidators = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('isActive')
    .optional()
    .isBoolean()
    .withMessage('isActive must be a boolean')
];

module.exports = {
  trainNumberParam,
  createTrainValidators,
  updateTrainValidators,
  trainQueryValidators
};