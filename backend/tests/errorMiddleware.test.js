const request = require('supertest');
const app = require('../app');
const errorMiddleware = require('../middleware/errorMiddleware');
const { ApiError: BookingApiError } = require('../createBooking');
const ApiError = require('../utils/ApiError');

describe('Error Middleware', () => {
  const mockRes = () => {
    const res = {};
    res.status = jest.fn().mockReturnValue(res);
    res.json = jest.fn().mockReturnValue(res);
    return res;
  };

  it('should return 404 for unknown routes', async () => {
    const response = await request(app).get('/api/v1/unknown-route');
    expect(response.status).toBe(404);
    expect(response.body.success).toBe(false);
    expect(response.body.message).toBe('Route not found');
  });

  it('should propagate status from createBooking ApiError', () => {
    const res = mockRes();
    errorMiddleware(new BookingApiError(409, 'Not enough seats'), {}, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(409);
    expect(res.json).toHaveBeenCalledWith(
      expect.objectContaining({ success: false, message: 'Not enough seats' })
    );
  });

  it('should propagate statusCode from utils ApiError and default unknown errors to 500', () => {
    const res1 = mockRes();
    errorMiddleware(new ApiError(404, 'Not found'), {}, res1, jest.fn());
    expect(res1.status).toHaveBeenCalledWith(404);

    const res2 = mockRes();
    errorMiddleware(new Error('Unexpected'), {}, res2, jest.fn());
    expect(res2.status).toHaveBeenCalledWith(500);
  });
});