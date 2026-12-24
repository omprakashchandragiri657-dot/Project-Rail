const request = require('supertest');
const app = require('../../app');
const scheduleService = require('../../services/scheduleService');

jest.mock('../../services/scheduleService', () => ({
  createSchedule: jest.fn(),
  getSchedules: jest.fn(),
  getScheduleById: jest.fn(),
  updateSchedule: jest.fn(),
  deleteSchedule: jest.fn()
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

describe('Schedule Routes', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should create schedule with admin role', async () => {
    scheduleService.createSchedule.mockResolvedValue({
      _id: '507f1f77bcf86cd799439012',
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: '2026-12-25',
      scheduleStatus: 'active'
    });

    const response = await request(app)
      .post('/api/v1/schedules')
      .set('Authorization', 'Bearer valid-token')
      .send({
        trainId: '507f1f77bcf86cd799439011',
        journeyDate: '2026-12-25',
        departureTime: '06:00',
        arrivalTime: '12:00'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
  });

  it('should reject schedule creation without authentication', async () => {
    const response = await request(app)
      .post('/api/v1/schedules')
      .send({
        trainId: '507f1f77bcf86cd799439011',
        journeyDate: '2026-12-25',
        departureTime: '06:00',
        arrivalTime: '12:00'
      });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('should get all schedules', async () => {
    scheduleService.getSchedules.mockResolvedValue({
      schedules: [
        {
          _id: '507f1f77bcf86cd799439012',
          trainId: '507f1f77bcf86cd799439011',
          journeyDate: '2026-12-25',
          scheduleStatus: 'active'
        }
      ],
      total: 1,
      page: 1,
      limit: 10,
      totalPages: 1
    });

    const response = await request(app).get('/api/v1/schedules');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.schedules).toHaveLength(1);
  });

  it('should get schedule by ID', async () => {
    scheduleService.getScheduleById.mockResolvedValue({
      _id: '507f1f77bcf86cd799439012',
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: '2026-12-25',
      scheduleStatus: 'active'
    });

    const response = await request(app).get(
      '/api/v1/schedules/507f1f77bcf86cd799439012'
    );
    expect(response.status).toBe(200);
    expect(response.body.data.schedule._id).toBe('507f1f77bcf86cd799439012');
  });

  it('should return 404 for non-existent schedule', async () => {
    scheduleService.getScheduleById.mockRejectedValue({
      statusCode: 404,
      message: 'Schedule not found'
    });

    const response = await request(app).get(
      '/api/v1/schedules/507f1f77bcf86cd799439012'
    );
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
  });

  it('should return 400 for invalid schedule ID format', async () => {
    const response = await request(app).get('/api/v1/schedules/invalid-id');
    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should update schedule with admin role', async () => {
    scheduleService.updateSchedule.mockResolvedValue({
      _id: '507f1f77bcf86cd799439012',
      scheduleStatus: 'cancelled'
    });

    const response = await request(app)
      .put('/api/v1/schedules/507f1f77bcf86cd799439012')
      .set('Authorization', 'Bearer valid-token')
      .send({ scheduleStatus: 'cancelled' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should delete schedule with admin role', async () => {
    scheduleService.deleteSchedule.mockResolvedValue({
      message: 'Schedule deleted successfully'
    });

    const response = await request(app)
      .delete('/api/v1/schedules/507f1f77bcf86cd799439012')
      .set('Authorization', 'Bearer valid-token');

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
  });

  it('should forward trainId and scheduleStatus query filters to scheduleService.getSchedules', async () => {
    scheduleService.getSchedules.mockResolvedValue({
      schedules: [],
      total: 0,
      page: 1,
      limit: 100,
      totalPages: 0
    });

    const trainId = '507f1f77bcf86cd799439011';
    const response = await request(app).get(
      `/api/v1/schedules?trainId=${trainId}&scheduleStatus=active&limit=100`
    );

    expect(response.status).toBe(200);
    expect(scheduleService.getSchedules).toHaveBeenCalledWith(
      { trainId, scheduleStatus: 'active' },
      expect.objectContaining({ trainId, scheduleStatus: 'active', limit: '100' })
    );
  });
});
