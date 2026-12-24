const { body, param, query } = require('express-validator');

const scheduleIdParam = [
  param('scheduleId')
    .trim()
    .notEmpty()
    .withMessage('Schedule ID is required')
    .isMongoId()
    .withMessage('Schedule ID must be a valid MongoDB ObjectId')
];

const createScheduleValidators = [
  body('trainId')
    .trim()
    .notEmpty()
    .withMessage('Train ID is required')
    .isMongoId()
    .withMessage('Train ID must be a valid MongoDB ObjectId'),
  body('journeyDate')
    .notEmpty()
    .withMessage('Journey date is required')
    .isISO8601()
    .withMessage('Journey date must be a valid ISO 8601 date')
    .toDate(),
  body('departureTime')
    .trim()
    .notEmpty()
    .withMessage('Departure time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Departure time must be in HH:MM format'),
  body('arrivalTime')
    .trim()
    .notEmpty()
    .withMessage('Arrival time is required')
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Arrival time must be in HH:MM format'),
  body('scheduleStatus')
    .optional()
    .isIn(['active', 'cancelled', 'completed'])
    .withMessage('Schedule status must be active, cancelled, or completed'),
  body('chartPreparationAt')
    .optional()
    .isISO8601()
    .withMessage('Chart preparation time must be a valid ISO 8601 date')
    .toDate()
];

const updateScheduleValidators = [
  ...scheduleIdParam,
  body('journeyDate')
    .optional()
    .isISO8601()
    .withMessage('Journey date must be a valid ISO 8601 date')
    .toDate(),
  body('departureTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Departure time must be in HH:MM format'),
  body('arrivalTime')
    .optional()
    .matches(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/)
    .withMessage('Arrival time must be in HH:MM format'),
  body('scheduleStatus')
    .optional()
    .isIn(['active', 'cancelled', 'completed'])
    .withMessage('Schedule status must be active, cancelled, or completed'),
  body('chartPreparationAt')
    .optional()
    .isISO8601()
    .withMessage('Chart preparation time must be a valid ISO 8601 date')
    .toDate()
];

const scheduleQueryValidators = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('trainId')
    .optional()
    .isMongoId()
    .withMessage('Train ID must be a valid MongoDB ObjectId'),
  query('scheduleStatus')
    .optional()
    .isIn(['active', 'cancelled', 'completed'])
    .withMessage('Schedule status must be active, cancelled, or completed')
];

module.exports = {
  scheduleIdParam,
  createScheduleValidators,
  updateScheduleValidators,
  scheduleQueryValidators
};