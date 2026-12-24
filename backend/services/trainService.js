const Train = require('../models/Train');
const ApiError = require('../utils/ApiError');

const createTrain = async (trainData) => {
  const existingTrain = await Train.findOne({ trainNumber: trainData.trainNumber });
  if (existingTrain) {
    throw new ApiError(409, 'Train number already exists');
  }

  const train = await Train.create(trainData);
  return train;
};

const getTrains = async (filter = {}, options = {}) => {
  const { page = 1, limit = 10 } = options;
  const query = { ...filter };

  const skip = (page - 1) * limit;
  const [trains, total] = await Promise.all([
    Train.find(query).skip(skip).limit(limit).sort({ trainNumber: 1 }),
    Train.countDocuments(query)
  ]);

  return {
    trains,
    total,
    page: parseInt(page),
    limit: parseInt(limit),
    totalPages: Math.ceil(total / limit)
  };
};

const getTrainByNumber = async (trainNumber) => {
  const train = await Train.findOne({ trainNumber });
  if (!train) {
    throw new ApiError(404, 'Train not found');
  }
  return train;
};

const updateTrain = async (trainNumber, updateData) => {
  const train = await Train.findOne({ trainNumber });
  if (!train) {
    throw new ApiError(404, 'Train not found');
  }

  if (updateData.trainNumber && updateData.trainNumber !== trainNumber) {
    const existing = await Train.findOne({ trainNumber: updateData.trainNumber });
    if (existing) {
      throw new ApiError(409, 'Train number already exists');
    }
  }

  Object.assign(train, updateData);
  await train.save();
  return train;
};

const deleteTrain = async (trainNumber) => {
  const train = await Train.findOne({ trainNumber });
  if (!train) {
    throw new ApiError(404, 'Train not found');
  }

  await train.deleteOne();
  return { message: 'Train deleted successfully' };
};

module.exports = {
  createTrain,
  getTrains,
  getTrainByNumber,
  updateTrain,
  deleteTrain
};