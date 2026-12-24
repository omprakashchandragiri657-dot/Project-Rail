jest.mock('../../models/Train', () => {
  const mongoose = require('mongoose');
  const { Schema, model } = mongoose;
  const stopSchema = new Schema({
    stationCode: { type: String, required: true },
    stopOrder: { type: Number, required: true },
    arrivalTime: { type: String, required: true },
    departureTime: { type: String, required: true },
    dayOffset: { type: Number, default: 0 },
    distanceKm: { type: Number, default: 0 }
  });
  const coachCategorySchema = new Schema({
    name: { type: String, required: true },
    seatCount: { type: Number, required: true },
    racLimit: { type: Number, default: 0 },
    reservationCharge: { type: Number, required: true },
    ratePerKm: { type: Number, required: true }
  });
  const trainSchema = new Schema({
    trainNumber: { type: String, required: true, unique: true },
    trainName: { type: String, required: true },
    stops: [stopSchema],
    coachCategories: [coachCategorySchema],
    isActive: { type: Boolean, default: true }
  }, { timestamps: true });
  return model('Train', trainSchema);
});

const Train = require('../../models/Train');
const trainService = require('../../services/trainService');
const ApiError = require('../../utils/ApiError');

describe('Train Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Train.findOne = jest.fn();
    Train.create = jest.fn();
    Train.find = jest.fn();
    Train.countDocuments = jest.fn();
  });

  it('should create a train successfully', async () => {
    Train.findOne.mockResolvedValue(null);
    Train.create.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      isActive: true
    });

    const train = await trainService.createTrain({
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      stops: [],
      coachCategories: []
    });

    expect(train.trainNumber).toBe('12001');
    expect(Train.create).toHaveBeenCalledWith(
      expect.objectContaining({ trainNumber: '12001' })
    );
  });

  it('should reject duplicate train number', async () => {
    Train.findOne.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express'
    });

    await expect(
      trainService.createTrain({
        trainNumber: '12001',
        trainName: 'Shatabdi Express',
        stops: [],
        coachCategories: []
      })
    ).rejects.toThrow(ApiError);
  });

  it('should get trains with pagination', async () => {
    const mockTrains = [
      { trainNumber: '12001', trainName: 'Shatabdi Express', isActive: true }
    ];
    Train.find.mockReturnValue({
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue(mockTrains)
    });
    Train.countDocuments.mockResolvedValue(1);

    const result = await trainService.getTrains({}, { page: 1, limit: 10 });

    expect(result.trains).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
  });

  it('should get train by number', async () => {
    Train.findOne.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      isActive: true
    });

    const train = await trainService.getTrainByNumber('12001');
    expect(train.trainNumber).toBe('12001');
  });

  it('should return 404 for non-existent train', async () => {
    Train.findOne.mockResolvedValue(null);

    await expect(
      trainService.getTrainByNumber('99999')
    ).rejects.toThrow(ApiError);
  });

  it('should update train successfully', async () => {
    const mockTrain = {
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      isActive: true,
      save: jest.fn()
    };
    Train.findOne.mockResolvedValue(mockTrain);

    const updated = await trainService.updateTrain('12001', {
      trainName: 'Shatabdi Express Updated'
    });

    expect(updated.trainName).toBe('Shatabdi Express Updated');
    expect(mockTrain.save).toHaveBeenCalled();
  });

  it('should delete train successfully', async () => {
    const mockTrain = {
      trainNumber: '12001',
      deleteOne: jest.fn()
    };
    Train.findOne.mockResolvedValue(mockTrain);

    const result = await trainService.deleteTrain('12001');
    expect(result.message).toBe('Train deleted successfully');
    expect(mockTrain.deleteOne).toHaveBeenCalled();
  });

  it('should return 404 when deleting non-existent train', async () => {
    Train.findOne.mockResolvedValue(null);

    await expect(
      trainService.deleteTrain('99999')
    ).rejects.toThrow(ApiError);
  });
});