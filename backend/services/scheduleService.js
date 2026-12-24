const Schedule = require('../models/Schedule');
const Train = require('../models/Train');
const ApiError = require('../utils/ApiError');

const createSchedule = async (scheduleData) => {
  // Validate train reference exists
  const train = await Train.findById(scheduleData.trainId);
  if (!train) {
    throw new ApiError(400, 'Invalid train reference');
  }

  // Check for duplicate trainId + journeyDate
  const existingSchedule = await Schedule.findOne({
    trainId: scheduleData.trainId,
    journeyDate: scheduleData.journeyDate
  });
  if (existingSchedule) {
    throw new ApiError(409, 'Schedule already exists for this train and journey date');
  }

  const schedule = await Schedule.create(scheduleData);
  return schedule;
};

const getSchedules = async (filter = {}, options = {}) => {
  const { page = 1, limit = 10 } = options;
  const query = { ...filter };

  const skip = (page - 1) * limit;
  const [schedules, total] = await Promise.all([
    Schedule.find(query)
      .populate('trainId', 'trainNumber trainName')
      .skip(skip)
      .limit(limit)
      .sort({ journeyDate: 1, departureTime: 1 }),
    Schedule.countDocuments(query)
  ]);

  return {
    schedules,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit)
  };
};

const getScheduleById = async (scheduleId) => {
  const schedule = await Schedule.findById(scheduleId).populate(
    'trainId',
    'trainNumber trainName'
  );
  if (!schedule) {
    throw new ApiError(404, 'Schedule not found');
  }
  return schedule;
};

const updateSchedule = async (scheduleId, updateData) => {
  const schedule = await Schedule.findById(scheduleId);
  if (!schedule) {
    throw new ApiError(404, 'Schedule not found');
  }

  // If changing trainId, validate new train exists
  if (updateData.trainId && updateData.trainId !== schedule.trainId.toString()) {
    const train = await Train.findById(updateData.trainId);
    if (!train) {
      throw new ApiError(400, 'Invalid train reference');
    }
  }

  // If changing journeyDate, check for duplicate
  if (
    updateData.journeyDate &&
    new Date(updateData.journeyDate).getTime() !==
      new Date(schedule.journeyDate).getTime()
  ) {
    const existing = await Schedule.findOne({
      trainId: updateData.trainId || schedule.trainId,
      journeyDate: updateData.journeyDate
    });
    if (existing) {
      throw new ApiError(409, 'Schedule already exists for this train and journey date');
    }
  }

  Object.assign(schedule, updateData);
  await schedule.save();
  return schedule.populate('trainId', 'trainNumber trainName');
};

const deleteSchedule = async (scheduleId) => {
  const schedule = await Schedule.findById(scheduleId);
  if (!schedule) {
    throw new ApiError(404, 'Schedule not found');
  }

  await schedule.deleteOne();
  return { message: 'Schedule deleted successfully' };
};

module.exports = {
  createSchedule,
  getSchedules,
  getScheduleById,
  updateSchedule,
  deleteSchedule
};