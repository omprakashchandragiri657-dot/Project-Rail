jest.mock('../../models/Schedule', () => {
  const mongoose = require('mongoose');
  const { Schema, model } = mongoose;
  const scheduleSchema = new Schema({
    trainId: { type: mongoose.Schema.Types.ObjectId, ref: 'Train', required: true },
    journeyDate: { type: Date, required: true },
    departureTime: { type: String, required: true },
    arrivalTime: { type: String, required: true },
    scheduleStatus: { type: String, enum: ['active', 'cancelled', 'completed'], default: 'active' },
    chartPreparationAt: { type: Date }
  }, { timestamps: true });
  scheduleSchema.index({ trainId: 1, journeyDate: 1 }, { unique: true });
  return model('Schedule', scheduleSchema);
});
jest.mock('../../models/Train', () => {
  const mongoose = require('mongoose');
  const { Schema, model } = mongoose;
  const trainSchema = new Schema({
    trainNumber: { type: String, required: true },
    trainName: { type: String, required: true }
  });
  return model('Train', trainSchema);
});

const Schedule = require('../../models/Schedule');
const Train = require('../../models/Train');
const scheduleService = require('../../services/scheduleService');
const ApiError = require('../../utils/ApiError');

describe('Schedule Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Schedule.findOne = jest.fn();
    Schedule.create = jest.fn();
    Schedule.find = jest.fn();
    Schedule.countDocuments = jest.fn();
    Train.findById = jest.fn();
  });

  it('should create a schedule successfully', async () => {
    Train.findById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      trainNumber: '12001',
      trainName: 'Shatabdi Express'
    });
    Schedule.findOne.mockResolvedValue(null);
    Schedule.create.mockResolvedValue({
      _id: '507f1f77bcf86cd799439012',
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: new Date('2026-12-25'),
      scheduleStatus: 'active'
    });

    const schedule = await scheduleService.createSchedule({
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: '2026-12-25',
      departureTime: '06:00',
      arrivalTime: '12:00'
    });

    expect(schedule.scheduleStatus).toBe('active');
    expect(Schedule.create).toHaveBeenCalled();
  });

  it('should reject invalid train reference', async () => {
    Train.findById.mockResolvedValue(null);

    await expect(
      scheduleService.createSchedule({
        trainId: '507f1f77bcf86cd799439011',
        journeyDate: '2026-12-25',
        departureTime: '06:00',
        arrivalTime: '12:00'
      })
    ).rejects.toThrow(ApiError);
  });

  it('should reject duplicate schedule for same train and date', async () => {
    Train.findById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439011',
      trainNumber: '12001',
      trainName: 'Shatabdi Express'
    });
    Schedule.findOne.mockResolvedValue({
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: new Date('2026-12-25')
    });

    await expect(
      scheduleService.createSchedule({
        trainId: '507f1f77bcf86cd799439011',
        journeyDate: '2026-12-25',
        departureTime: '06:00',
        arrivalTime: '12:00'
      })
    ).rejects.toThrow(ApiError);
  });

  it('should get schedules with pagination', async () => {
    const mockSchedules = [
      {
        _id: '507f1f77bcf86cd799439012',
        trainId: '507f1f77bcf86cd799439011',
        journeyDate: new Date('2026-12-25'),
        scheduleStatus: 'active'
      }
    ];
    Schedule.find.mockReturnValue({
      populate: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue(mockSchedules)
    });
    Schedule.countDocuments.mockResolvedValue(1);

    const result = await scheduleService.getSchedules({}, { page: 1, limit: 10 });

    expect(result.schedules).toHaveLength(1);
    expect(result.total).toBe(1);
  });

  it('should get schedule by ID', async () => {
    Schedule.findById = jest.fn().mockReturnValue({
      populate: jest.fn().mockResolvedValue({
        _id: '507f1f77bcf86cd799439012',
        trainId: '507f1f77bcf86cd799439011',
        journeyDate: new Date('2026-12-25'),
        scheduleStatus: 'active'
      })
    });

    const schedule = await scheduleService.getScheduleById('507f1f77bcf86cd799439012');
    expect(schedule._id).toBe('507f1f77bcf86cd799439012');
  });

  it('should return 404 for non-existent schedule', async () => {
    Schedule.findById = jest.fn().mockReturnValue({
      populate: jest.fn().mockResolvedValue(null)
    });

    await expect(
      scheduleService.getScheduleById('507f1f77bcf86cd799439012')
    ).rejects.toThrow(ApiError);
  });

  it('should delete schedule successfully', async () => {
    const mockSchedule = {
      _id: '507f1f77bcf86cd799439012',
      deleteOne: jest.fn()
    };
    Schedule.findById = jest.fn().mockResolvedValue(mockSchedule);

    const result = await scheduleService.deleteSchedule('507f1f77bcf86cd799439012');
    expect(result.message).toBe('Schedule deleted successfully');
    expect(mockSchedule.deleteOne).toHaveBeenCalled();
  });
});