const express = require('express');
const router = express.Router();
const trainController = require('../controllers/trainController');
const {
  trainNumberParam,
  createTrainValidators,
  updateTrainValidators,
  trainQueryValidators
} = require('../validators/trainValidators');
const validationMiddleware = require('../middleware/validationMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public routes
router.get('/', trainQueryValidators, validationMiddleware, trainController.getTrains);
router.get(
  '/:trainNumber',
  trainNumberParam,
  validationMiddleware,
  trainController.getTrain
);

// Admin-only routes
router.post(
  '/',
  protect,
  authorize('admin'),
  createTrainValidators,
  validationMiddleware,
  trainController.createTrain
);
router.put(
  '/:trainNumber',
  protect,
  authorize('admin'),
  updateTrainValidators,
  validationMiddleware,
  trainController.updateTrain
);
router.delete(
  '/:trainNumber',
  protect,
  authorize('admin'),
  trainNumberParam,
  validationMiddleware,
  trainController.deleteTrain
);

module.exports = router;