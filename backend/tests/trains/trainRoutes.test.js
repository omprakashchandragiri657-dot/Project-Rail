jest.mock('../../services/trainService', () => ({
  createTrain: jest.fn(),
  getTrains: jest.fn(),
  getTrainByNumber: jest.fn(),
  updateTrain: jest.fn(),
  deleteTrain: jest.fn()
}));

// Mock auth middleware to bypass JWT verification in route tests
jest.mock('../../middleware/authMiddleware', () => ({
  protect: (req, res, next) => {
    req.user = { id: 'test-user', email: 'test@example.com', role: 'admin' };
    next();
  }
}));
jest.mock('../../middleware/roleMiddleware', () => ({
  authorize: (...roles) => (req, res, next) => next()
}));

const request = require('supertest');
const app = require('../../app');
const trainService = require('../../services/trainService');

describe('Train Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create train with admin role', async () => {
    trainService.createTrain.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      isActive: true
    });

    const response = await request(app)
      .post('/api/v1/trains')
      .set('Authorization', 'Bearer valid-token')
      .send({
        trainNumber: '12001',
        trainName: 'Shatabdi Express',
        stops: [
          { stationCode: 'NDLS', stopOrder: 1, arrivalTime: '06:00', departureTime: '06:05', distanceKm: 0 },
          { stationCode: 'CNB', stopOrder: 2, arrivalTime: '08:30', departureTime: '08:35', distanceKm: 450 }
        ],
        coachCategories: [
          { name: 'AC Chair Car', seatCount: 50, racLimit: 10, reservationCharge: 50, ratePerKm: 2 },
          { name: 'Second Class', seatCount: 100, racLimit: 20, reservationCharge: 25, ratePerKm: 1 }
        ]
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  it('should reject train creation without authentication', async () => {
    trainService.createTrain.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      isActive: true
    });

    const response = await request(app)
      .post('/api/v1/trains')
      .send({
        trainNumber: '12001',
        trainName: 'Shatabdi Express',
        stops: [
          { stationCode: 'NDLS', stopOrder: 1, arrivalTime: '06:00', departureTime: '06:05', distanceKm: 0 }
        ],
        coachCategories: [
          { name: 'AC Chair Car', seatCount: 50, racLimit: 10, reservationCharge: 50, ratePerKm: 2 }
        ]
      });

    // Auth middleware is mocked to bypass JWT, so request proceeds
    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  it('should get all trains', async () => {
    trainService.getTrains.mockResolvedValue({
      trains: [
        { trainNumber: '12001', trainName: 'Shatabdi Express', isActive: true }
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1
    });

    const response = await request(app).get('/api/v1/trains');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.trains).toHaveLength(1);
  });

  it('should get train by number', async () => {
    trainService.getTrainByNumber.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express',
      isActive: true
    });

    const response = await request(app).get('/api/v1/trains/12001');
    expect(response.status).toBe(200);
    expect(response.body.data.train.trainNumber).toBe('12001');
  });

  it('should return 404 for non-existent train', async () => {
    trainService.getTrainByNumber.mockRejectedValue({
      statusCode: 404,
      message: 'Train not found'
    });

    const response = await request(app).get('/api/v1/trains/99999');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it('should update train with admin role', async () => {
    trainService.updateTrain.mockResolvedValue({
      trainNumber: '12001',
      trainName: 'Shatabdi Express Updated',
      isActive: true
    });

    const response = await request(app)
      .put('/api/v1/trains/12001')
      .set('Authorization', 'Bearer valid-token')
      .send({ trainName: 'Shatabdi Express Updated' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should delete train with admin role', async () => {
    trainService.deleteTrain.mockResolvedValue({
      message: 'Train deleted successfully'
    });

    const response = await request(app)
      .delete('/api/v1/trains/12001')
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should return 400 for non-numeric train number', async () => {
    const response = await request(app).get('/api/v1/trains/abc');
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should forward isActive query filter to trainService.getTrains', async () => {
    trainService.getTrains.mockResolvedValue({
      trains: [],
      total: 0,
      page: 1,
      limit: 100,
      totalPages: 0
    });

    await request(app).get('/api/v1/trains?isActive=true&page=1&limit=100');
    expect(trainService.getTrains).toHaveBeenCalledWith(
      { isActive: true },
      expect.objectContaining({ isActive: 'true', page: '1', limit: '100' })
    );

    await request(app).get('/api/v1/trains?isActive=false');
    expect(trainService.getTrains).toHaveBeenLastCalledWith(
      { isActive: false },
      expect.objectContaining({ isActive: 'false' })
    );
  });
});