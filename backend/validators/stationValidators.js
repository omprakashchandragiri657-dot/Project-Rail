const { body, param, query } = require('express-validator');

const stationCodeParam = [
  param('stationCode')
    .trim()
    .notEmpty()
    .withMessage('Station code is required')
    .isLength({ min: 2, max: 10 })
    .withMessage('Station code must be between 2 and 10 characters')
    .isAlphanumeric()
    .withMessage('Station code must be alphanumeric')
    .toUpperCase()
];

const createStationValidators = [
  body('stationCode')
    .trim()
    .notEmpty()
    .withMessage('Station code is required')
    .isLength({ min: 2, max: 10 })
    .withMessage('Station code must be between 2 and 10 characters')
    .isAlphanumeric()
    .withMessage('Station code must be alphanumeric')
    .toUpperCase(),
  body('stationName')
    .trim()
    .notEmpty()
    .withMessage('Station name is required')
    .isLength({ max: 100 })
    .withMessage('Station name must be at most 100 characters'),
  body('city')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('City is required')
    .isLength({ max: 50 })
    .withMessage('City must be at most 50 characters'),
  body('state')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('State is required')
    .isLength({ max: 50 })
    .withMessage('State must be at most 50 characters')
];

const updateStationValidators = [
  ...stationCodeParam,
  body('stationName')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Station name must be at most 100 characters'),
  body('city')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('City must be at most 50 characters'),
  body('state')
    .optional()
    .trim()
    .isLength({ max: 50 })
    .withMessage('State must be at most 50 characters')
];

const stationQueryValidators = [
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('Page must be a positive integer'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100'),
  query('search')
    .optional()
    .trim()
    .isLength({ max: 100 })
    .withMessage('Search must be at most 100 characters')
];

module.exports = {
  stationCodeParam,
  createStationValidators,
  updateStationValidators,
  stationQueryValidators
};