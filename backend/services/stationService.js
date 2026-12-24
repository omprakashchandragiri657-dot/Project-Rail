const Station = require('../models/Station');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

const createStation = async (stationData) => {
  const existingStation = await Station.findOne({
    stationCode: stationData.stationCode.toUpperCase()
  });
  if (existingStation) {
    throw new ApiError(409, 'Station code already exists');
  }

  const station = await Station.create(stationData);
  return station;
};

const getStations = async (filter = {}, options = {}) => {
  const { page = 1, limit = 10, search } = options;
  const query = { ...filter };

  if (search) {
    query.$or = [
      { stationName: new RegExp(search, 'i') },
      { stationCode: new RegExp(search, 'i') },
      { city: new RegExp(search, 'i') },
      { state: new RegExp(search, 'i') }
    ];
  }

  const skip = (page - 1) * limit;
  const [stations, total] = await Promise.all([
    Station.find(query).skip(skip).limit(limit).sort({ stationCode: 1 }),
    Station.countDocuments(query)
  ]);

  return {
    stations,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit)
  };
};

const getStationByCode = async (stationCode) => {
  const station = await Station.findOne({ stationCode: stationCode.toUpperCase() });
  if (!station) {
    throw new ApiError(404, 'Station not found');
  }
  return station;
};

const updateStation = async (stationCode, updateData) => {
  const station = await Station.findOne({ stationCode: stationCode.toUpperCase() });
  if (!station) {
    throw new ApiError(404, 'Station not found');
  }

  // Prevent updating stationCode to an existing value
  if (updateData.stationCode && updateData.stationCode.toUpperCase() !== stationCode) {
    const existing = await Station.findOne({
      stationCode: updateData.stationCode.toUpperCase()
    });
    if (existing) {
      throw new ApiError(409, 'Station code already exists');
    }
  }

  Object.assign(station, updateData);
  await station.save();
  return station;
};

const deleteStation = async (stationCode) => {
  const station = await Station.findOne({ stationCode: stationCode.toUpperCase() });
  if (!station) {
    throw new ApiError(404, 'Station not found');
  }

  await station.deleteOne();
  return { message: 'Station deleted successfully' };
};

module.exports = {
  createStation,
  getStations,
  getStationByCode,
  updateStation,
  deleteStation
};