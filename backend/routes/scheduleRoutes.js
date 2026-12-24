const express = require('express');
const router = express.Router();
const scheduleController = require('../controllers/scheduleController');
const {
  scheduleIdParam,
  createScheduleValidators,
  updateScheduleValidators,
  scheduleQueryValidators
} = require('../validators/scheduleValidators');
const validationMiddleware = require('../middleware/validationMiddleware');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');

// Public routes
router.get(
  '/',
  scheduleQueryValidators,
  validationMiddleware,
  scheduleController.getSchedules
);
router.get(
  '/:scheduleId',
  scheduleIdParam,
  validationMiddleware,
  scheduleController.getSchedule
);

// Admin-only routes
router.post(
  '/',
  protect,
  authorize('admin'),
  createScheduleValidators,
  validationMiddleware,
  scheduleController.createSchedule
);
router.put(
  '/:scheduleId',
  protect,
  authorize('admin'),
  updateScheduleValidators,
  validationMiddleware,
  scheduleController.updateSchedule
);
router.delete(
  '/:scheduleId',
  protect,
  authorize('admin'),
  scheduleIdParam,
  validationMiddleware,
  scheduleController.deleteSchedule
);

module.exports = router;