const trainService = require('../services/trainService');
const asyncHandler = require('../utils/asyncHandler');

const createTrain = asyncHandler(async (req, res) => {
  const train = await trainService.createTrain(req.body);
  res.status(201).json({
    success: true,
    message: 'Train created successfully',
    data: { train }
  });
});

const getTrains = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.isActive !== undefined) {
    filter.isActive = req.query.isActive === 'true' || req.query.isActive === true;
  }

  const result = await trainService.getTrains(filter, req.query);
  res.status(200).json({
    success: true,
    message: 'Trains retrieved successfully',
    data: result
  });
});

const getTrain = asyncHandler(async (req, res) => {
  const train = await trainService.getTrainByNumber(req.params.trainNumber);
  res.status(200).json({
    success: true,
    message: 'Train retrieved successfully',
    data: { train }
  });
});

const updateTrain = asyncHandler(async (req, res) => {
  const train = await trainService.updateTrain(req.params.trainNumber, req.body);
  res.status(200).json({
    success: true,
    message: 'Train updated successfully',
    data: { train }
  });
});

const deleteTrain = asyncHandler(async (req, res) => {
  await trainService.deleteTrain(req.params.trainNumber);
  res.status(200).json({
    success: true,
    message: 'Train deleted successfully',
    data: {}
  });
});

module.exports = {
  createTrain,
  getTrains,
  getTrain,
  updateTrain,
  deleteTrain
};