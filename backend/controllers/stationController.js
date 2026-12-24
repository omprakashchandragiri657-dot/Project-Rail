const stationService = require('../services/stationService');
const asyncHandler = require('../utils/asyncHandler');

const createStation = asyncHandler(async (req, res) => {
  const station = await stationService.createStation(req.body);
  res.status(201).json({
    success: true,
    message: 'Station created successfully',
    data: { station }
  });
});

const getStations = asyncHandler(async (req, res) => {
  const result = await stationService.getStations({}, req.query);
  res.status(200).json({
    success: true,
    message: 'Stations retrieved successfully',
    data: result
  });
});

const getStation = asyncHandler(async (req, res) => {
  const station = await stationService.getStationByCode(req.params.stationCode);
  res.status(200).json({
    success: true,
    message: 'Station retrieved successfully',
    data: { station }
  });
});

const updateStation = asyncHandler(async (req, res) => {
  const station = await stationService.updateStation(
    req.params.stationCode,
    req.body
  );
  res.status(200).json({
    success: true,
    message: 'Station updated successfully',
    data: { station }
  });
});

const deleteStation = asyncHandler(async (req, res) => {
  await stationService.deleteStation(req.params.stationCode);
  res.status(200).json({
    success: true,
    message: 'Station deleted successfully',
    data: {}
  });
});

module.exports = {
  createStation,
  getStations,
  getStation,
  updateStation,
  deleteStation
};