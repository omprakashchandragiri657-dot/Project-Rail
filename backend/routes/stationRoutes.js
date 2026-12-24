const express = require('express');
const router = express.Router();
const stationController = require('../controllers/stationController');
const {
  stationCodeParam,
  createStationValidators,
  updateStationValidators,
  stationQueryValidators
} = require('../validators/stationValidators');
const validationMiddleware = require('../middleware/validationMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public routes
router.get('/', stationQueryValidators, validationMiddleware, stationController.getStations);
router.get('/:stationCode', stationCodeParam, validationMiddleware, stationController.getStation);

// Admin-only routes
router.post(
  '/',
  protect,
  authorize('admin'),
  createStationValidators,
  validationMiddleware,
  stationController.createStation
);
router.put(
  '/:stationCode',
  protect,
  authorize('admin'),
  updateStationValidators,
  validationMiddleware,
  stationController.updateStation
);
router.delete(
  '/:stationCode',
  protect,
  authorize('admin'),
  stationCodeParam,
  validationMiddleware,
  stationController.deleteStation
);

module.exports = router;