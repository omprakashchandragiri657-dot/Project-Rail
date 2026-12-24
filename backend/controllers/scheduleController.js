const scheduleService = require('../services/scheduleService');
const asyncHandler = require('../utils/asyncHandler');

const createSchedule = asyncHandler(async (req, res) => {
  const schedule = await scheduleService.createSchedule(req.body);
  res.status(201).json({
    success: true,
    message: 'Schedule created successfully',
    data: { schedule }
  });
});

const getSchedules = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.trainId) {
    filter.trainId = req.query.trainId;
  }
  if (req.query.scheduleStatus) {
    filter.scheduleStatus = req.query.scheduleStatus;
  }

  const result = await scheduleService.getSchedules(filter, req.query);
  res.status(200).json({
    success: true,
    message: 'Schedules retrieved successfully',
    data: result
  });
});

const getSchedule = asyncHandler(async (req, res) => {
  const schedule = await scheduleService.getScheduleById(req.params.scheduleId);
  res.status(200).json({
    success: true,
    message: 'Schedule retrieved successfully',
    data: { schedule }
  });
});

const updateSchedule = asyncHandler(async (req, res) => {
  const schedule = await scheduleService.updateSchedule(
    req.params.scheduleId,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Schedule updated successfully',
    data: { schedule }
  });
});

const deleteSchedule = asyncHandler(async (req, res) => {
  await scheduleService.deleteSchedule(req.params.scheduleId);
  res.status(200).json({
    success: true,
    message: 'Schedule deleted successfully',
    data: {}
  });
});

module.exports = {
  createSchedule,
  getSchedules,
  getSchedule,
  updateSchedule,
  deleteSchedule
};