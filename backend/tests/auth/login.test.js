jest.mock('../../models/User', () => {
  const mongoose = require('mongoose');
  const { Schema, model } = mongoose;
  const userSchema = new Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true, select: false },
    phone: String,
    role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
    isActive: { type: Boolean, default: true }
  }, { timestamps: true });
  return model('User', userSchema);
});

jest.mock('../../services/authService', () => ({
  createUser: jest.fn(),
  authenticateUser: jest.fn(),
  generateToken: jest.fn(() => 'mock-token')
}));

const request = require('supertest');
const app = require('../../app');
const authService = require('../../services/authService');

describe('Auth Login', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should login successfully with valid credentials', async () => {
    authService.authenticateUser.mockResolvedValue({
      user: { _id: '123', name: 'John Doe', email: 'john@example.com', role: 'customer' },
      token: 'mock-token'
    });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'john@example.com', password: 'password123' });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('Login successful');
    expect(response.body.data.token).toBe('mock-token');
    expect(response.body.data.user.password).toBeUndefined();
  });

  it('should return 401 for invalid credentials', async () => {
    authService.authenticateUser.mockRejectedValue({
      statusCode: 401,
      message: 'Invalid credentials'
    });

    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'john@example.com', password: 'wrongpassword' });

    expect(response.status).toBe(401);
    expect(response.body.success).toBe(false);
  });

  it('should return 400 for missing fields', async () => {
    const response = await request(app)
      .post('/api/v1/auth/login')
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});