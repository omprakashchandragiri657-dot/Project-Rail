const request = require('supertest');
const app = require('../../app');
const stationService = require('../../services/stationService');

jest.mock('../../services/stationService', () => ({
  createStation: jest.fn(),
  getStations: jest.fn(),
  getStationByCode: jest.fn(),
  updateStation: jest.fn(),
  deleteStation: jest.fn()
}));

// Mock auth middleware to bypass JWT verification in route tests
jest.mock('../../middleware/authMiddleware', () => {
  const ApiError = require('../../utils/ApiError');
  return {
    protect: (req, res, next) => {
      if (
        req.headers.authorization &&
        req.headers.authorization.startsWith('Bearer')
      ) {
        // Simulate valid JWT authentication for test purposes
        req.user = { id: 'test-user', email: 'test@example.com', role: 'admin' };
      } else {
        return next(new ApiError(401, 'Not authorized, no token'));
      }
      next();
    }
  };
});
jest.mock('../../middleware/roleMiddleware', () => ({
  authorize: (...roles) => (req, res, next) => next()
}));

describe('Station Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create station with admin role', async () => {
    stationService.createStation.mockResolvedValue({
      stationCode: 'NDLS',
      stationName: 'New Delhi',
      city: 'Delhi',
      state: 'Delhi'
    });

    const response = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', 'Bearer valid-token')
      .send({
        stationCode: 'NDLS',
        stationName: 'New Delhi',
        city: 'Delhi',
        state: 'Delhi'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  it('should create a station with only stationCode and stationName', async () => {
    stationService.createStation.mockResolvedValue({
      stationCode: 'GNT',
      stationName: 'Guntur Junction'
    });

    const response = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', 'Bearer valid-token')
      .send({ stationCode: 'GNT', stationName: 'Guntur Junction' });

    expect(response.status).toBe(201);
    expect(stationService.createStation).toHaveBeenCalledWith({
      stationCode: 'GNT',
      stationName: 'Guntur Junction'
    });
  });

  it('should accept city and state when supplied', async () => {
    stationService.createStation.mockResolvedValue({
      stationCode: 'GNT',
      stationName: 'Guntur Junction',
      city: 'Guntur',
      state: 'Andhra Pradesh'
    });

    const response = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', 'Bearer valid-token')
      .send({
        stationCode: 'GNT',
        stationName: 'Guntur Junction',
        city: 'Guntur',
        state: 'Andhra Pradesh'
      });

    expect(response.status).toBe(201);
  });

  it.each([
    ['stationCode', { stationName: 'Guntur Junction' }],
    ['stationName', { stationCode: 'GNT' }]
  ])('should reject station creation without %s', async (_field, station) => {
    const response = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', 'Bearer valid-token')
      .send(station);

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(stationService.createStation).not.toHaveBeenCalled();
  });

  it.each([
    ['city', ''],
    ['city', 'C'.repeat(51)],
    ['state', 'S'.repeat(51)]
  ])('should reject invalid supplied %s values', async (field, value) => {
    const response = await request(app)
      .post('/api/v1/stations')
      .set('Authorization', 'Bearer valid-token')
      .send({
        stationCode: 'GNT',
        stationName: 'Guntur Junction',
        [field]: value
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(stationService.createStation).not.toHaveBeenCalled();
  });

  it('should reject station creation without authentication', async () => {
    const response = await request(app)
      .post('/api/v1/stations')
      .send({
        stationCode: 'NDLS',
        stationName: 'New Delhi',
        city: 'Delhi',
        state: 'Delhi'
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('should get all stations', async () => {
    stationService.getStations.mockResolvedValue({
      stations: [
        { stationCode: 'NDLS', stationName: 'New Delhi', city: 'Delhi', state: 'Delhi' }
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1
    });

    const response = await request(app).get('/api/v1/stations');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.stations).toHaveLength(1);
  });

  it('should get station by code', async () => {
    stationService.getStationByCode.mockResolvedValue({
      stationCode: 'NDLS',
      stationName: 'New Delhi',
      city: 'Delhi',
      state: 'Delhi'
    });

    const response = await request(app).get('/api/v1/stations/NDLS');
    expect(response.status).toBe(200);
    expect(response.body.data.station.stationCode).toBe('NDLS');
  });

  it('should return 404 for non-existent station with valid code', async () => {
    stationService.getStationByCode.mockRejectedValue({
      statusCode: 404,
      message: 'Station not found'
    });

    const response = await request(app).get('/api/v1/stations/XYZ');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it('should return 400 for station code exceeding max length', async () => {
    const response = await request(app).get('/api/v1/stations/NONEXISTENT');
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should update station with admin role', async () => {
    stationService.updateStation.mockResolvedValue({
      stationCode: 'NDLS',
      stationName: 'New Delhi Updated',
      city: 'Delhi',
      state: 'Delhi'
    });

    const response = await request(app)
      .put('/api/v1/stations/NDLS')
      .set('Authorization', 'Bearer valid-token')
      .send({ stationName: 'New Delhi Updated' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should delete station with admin role', async () => {
    stationService.deleteStation.mockResolvedValue({
      message: 'Station deleted successfully'
    });

    const response = await request(app)
      .delete('/api/v1/stations/NDLS')
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should return 404 for valid station code that does not exist', async () => {
    stationService.getStationByCode.mockRejectedValue({
      statusCode: 404,
      message: 'Station not found'
    });

    const response = await request(app).get('/api/v1/stations/ab');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });
});
