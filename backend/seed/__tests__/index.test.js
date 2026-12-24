const mongoose = require('mongoose');

jest.mock('../xlsxReader', () => ({ readWorkbook: jest.fn() }));
jest.mock('../transform', () => ({ transformWorkbook: jest.fn() }));
jest.mock('../validate', () => ({ validateDataset: jest.fn() }));
jest.mock('../seedRunner', () => ({ runIdempotentSeed: jest.fn() }));
jest.mock('../../config/env', () => ({ loadEnv: jest.fn() }));
jest.mock('../../config/db', () => jest.fn());

const { readWorkbook } = require('../xlsxReader');
const { transformWorkbook } = require('../transform');
const { validateDataset } = require('../validate');
const { runIdempotentSeed } = require('../seedRunner');
const { loadEnv } = require('../../config/env');
const connectDB = require('../../config/db');
const { parseArgs, main } = require('../index');

const validTransformed = {
  stations: [{ stationCode: 'ALP', stationName: 'Alpha' }],
  trains: [{ trainNumber: '12001', trainName: 'Test Exp', stops: [], isActive: true }],
  stats: {
    totalSheets: 2,
    trainSheets: 1,
    stationsParsed: 1,
    trainsParsed: 1,
    stopsParsed: 0,
    nonDailyTrains: 0
  }
};

const validValidation = {
  valid: true,
  errors: [],
  warnings: [],
  summary: {
    stationsValidated: 1,
    trainsValidated: 1,
    stopsValidated: 0,
    stationFailures: 0,
    trainFailures: 0,
    errorCount: 0,
    warningCount: 0
  }
};

describe('seed CLI (index.js)', () => {
  const originalUri = process.env.MONGODB_URI;
  let disconnectSpy;
  let logSpy;
  let errSpy;

  beforeEach(() => {
    jest.clearAllMocks();
    process.exitCode = 0;
    delete process.env.MONGODB_URI;
    readWorkbook.mockReturnValue({ filePath: 'mock.xlsx', sheets: [] });
    transformWorkbook.mockReturnValue(validTransformed);
    validateDataset.mockResolvedValue(validValidation);
    runIdempotentSeed.mockResolvedValue({
      stations: { inserted: 1, updated: 0, unchanged: 0, failed: 0 },
      trains: { inserted: 1, updated: 0, unchanged: 0, failed: 0 },
      errors: []
    });
    connectDB.mockResolvedValue();
    disconnectSpy = jest.spyOn(mongoose, 'disconnect').mockResolvedValue();
    logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});
    errSpy = jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    process.exitCode = 0;
    if (originalUri === undefined) delete process.env.MONGODB_URI;
    else process.env.MONGODB_URI = originalUri;
    disconnectSpy.mockRestore();
    logSpy.mockRestore();
    errSpy.mockRestore();
  });

  test('parseArgs enforces dry-run default and rejects conflicts or unknown flags', () => {
    expect(parseArgs([])).toMatchObject({ dryRun: true, apply: false, showSamples: true });
    expect(parseArgs(['--apply', '--file', 'data.xlsx', '--no-samples'])).toMatchObject({
      apply: true,
      dryRun: false,
      showSamples: false
    });
    expect(() => parseArgs(['--apply', '--dry-run'])).toThrow(/Cannot pass both/);
    expect(() => parseArgs(['--apply=false'])).toThrow(/Unknown CLI argument/);
    expect(() => parseArgs(['--file'])).toThrow(/Unknown CLI argument/);
  });

  test('dry-run never calls loadEnv, connectDB, or runIdempotentSeed', async () => {
    await main(['--dry-run', '--no-samples']);
    expect(loadEnv).not.toHaveBeenCalled();
    expect(connectDB).not.toHaveBeenCalled();
    expect(runIdempotentSeed).not.toHaveBeenCalled();
    expect(disconnectSpy).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(0);
  });

  test('invalid dataset aborts before connectDB even when --apply is passed', async () => {
    validateDataset.mockResolvedValue({
      ...validValidation,
      valid: false,
      errors: [{ sheet: '12001', row: 4, field: 'distanceKm', message: 'Negative distance' }],
      summary: { ...validValidation.summary, errorCount: 1 }
    });
    process.env.MONGODB_URI = 'mongodb://mock-only';

    await main(['--apply', '--no-samples']);
    expect(loadEnv).not.toHaveBeenCalled();
    expect(connectDB).not.toHaveBeenCalled();
    expect(runIdempotentSeed).not.toHaveBeenCalled();
    expect(process.exitCode).toBe(1);
  });

  test('--apply connects and always disconnects on success and on seed error', async () => {
    process.env.MONGODB_URI = 'mongodb://mock-only';
    const originalReadyState = mongoose.connection._readyState;
    mongoose.connection._readyState = 1;

    try {
      await main(['--apply', '--no-samples']);
      expect(loadEnv).toHaveBeenCalledTimes(1);
      expect(connectDB).toHaveBeenCalledTimes(1);
      expect(runIdempotentSeed).toHaveBeenCalledTimes(1);
      expect(disconnectSpy).toHaveBeenCalledTimes(1);

      runIdempotentSeed.mockRejectedValueOnce(new Error('Simulated fatal seed error'));
      await expect(main(['--apply', '--no-samples'])).rejects.toThrow('Simulated fatal seed error');
      expect(disconnectSpy).toHaveBeenCalledTimes(2);
    } finally {
      mongoose.connection._readyState = originalReadyState;
    }
  });
});
