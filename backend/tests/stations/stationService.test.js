jest.mock('../../models/Station', () => {
  const mongoose = require('mongoose');
  const { Schema, model } = mongoose;
  const stationSchema = new Schema({
    stationCode: { type: String, required: true, unique: true, uppercase: true },
    stationName: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true }
  }, { timestamps: true });
  return model('Station', stationSchema);
});

const Station = require('../../models/Station');
const stationService = require('../../services/stationService');
const ApiError = require('../../utils/ApiError');

describe('Station Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    Station.findOne = jest.fn();
    Station.create = jest.fn();
    Station.find = jest.fn();
    Station.countDocuments = jest.fn();
  });

  it('should create a station successfully', async () => {
    Station.findOne.mockResolvedValue(null);
    Station.create.mockResolvedValue({
      stationCode: 'NDLS',
      stationName: 'New Delhi',
      city: 'Delhi',
      state: 'Delhi'
    });

    const station = await stationService.createStation({
      stationCode: 'NDLS',
      stationName: 'New Delhi',
      city: 'Delhi',
      state: 'Delhi'
    });

    expect(station.stationCode).toBe('NDLS');
    expect(Station.create).toHaveBeenCalledWith(
      expect.objectContaining({ stationCode: 'NDLS' })
    );
  });

  it('should reject duplicate station code', async () => {
    Station.findOne.mockResolvedValue({
      stationCode: 'NDLS',
      stationName: 'New Delhi'
    });

    await expect(
      stationService.createStation({
        stationCode: 'NDLS',
        stationName: 'New Delhi',
        city: 'Delhi',
        state: 'Delhi'
      })
    ).rejects.toThrow(ApiError);
  });

  it('should get stations with pagination', async () => {
    const mockStations = [
      { stationCode: 'NDLS', stationName: 'New Delhi', city: 'Delhi', state: 'Delhi' }
    ];
    Station.find.mockReturnValue({
      skip: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      sort: jest.fn().mockResolvedValue(mockStations)
    });
    Station.countDocuments.mockResolvedValue(1);

    const result = await stationService.getStations({}, { page: 1, limit: 10 });

    expect(result.stations).toHaveLength(1);
    expect(result.total).toBe(1);
    expect(result.page).toBe(1);
  });

  it('should get station by code', async () => {
    Station.findOne.mockResolvedValue({
      stationCode: 'NDLS',
      stationName: 'New Delhi',
      city: 'Delhi',
      state: 'Delhi'
    });

    const station = await stationService.getStationByCode('NDLS');
    expect(station.stationCode).toBe('NDLS');
  });

  it('should return 404 for non-existent station', async () => {
    Station.findOne.mockResolvedValue(null);

    await expect(stationService.getStationByCode('NONEXISTENT')).rejects.toThrow(
      ApiError
    );
  });

  it('should update station successfully', async () => {
    const mockStation = {
      stationCode: 'NDLS',
      stationName: 'New Delhi',
      city: 'Delhi',
      state: 'Delhi',
      save: jest.fn()
    };
    Station.findOne.mockResolvedValue(mockStation);

    const updated = await stationService.updateStation('NDLS', {
      stationName: 'New Delhi Railway Station'
    });

    expect(updated.stationName).toBe('New Delhi Railway Station');
    expect(mockStation.save).toHaveBeenCalled();
  });

  it('should delete station successfully', async () => {
    const mockStation = {
      stationCode: 'NDLS',
      deleteOne: jest.fn()
    };
    Station.findOne.mockResolvedValue(mockStation);

    const result = await stationService.deleteStation('NDLS');
    expect(result.message).toBe('Station deleted successfully');
    expect(mockStation.deleteOne).toHaveBeenCalled();
  });

  it('should return 404 when deleting non-existent station', async () => {
    Station.findOne.mockResolvedValue(null);

    await expect(
      stationService.deleteStation('NONEXISTENT')
    ).rejects.toThrow(ApiError);
  });
});