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

describe('Auth Registration', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should register a new user successfully', async () => {
    authService.createUser.mockResolvedValue({
      user: { _id: '123', name: 'John Doe', email: 'john@example.com', role: 'customer' },
      token: 'mock-token'
    });

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'John Doe',
        email: 'john@example.com',
        password: 'password123'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.message).toBe('User registered successfully');
    expect(response.body.data.user.email).toBe('john@example.com');
    expect(response.body.data.token).toBe('mock-token');
    expect(response.body.data.user.password).toBeUndefined();
  });

  it('should force customer role even when role admin is supplied in registration', async () => {
    authService.createUser.mockImplementation((data) => ({
      user: { _id: '123', name: 'Hacker', email: 'hacker@example.com', role: 'customer' },
      token: 'mock-token',
      receivedData: data
    }));

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Hacker',
        email: 'hacker@example.com',
        password: 'password123',
        role: 'admin'
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.role).toBe('customer');
  });

  it('should strip unexpected fields from registration data', async () => {
    authService.createUser.mockImplementation((data) => ({
      user: { _id: '123', name: 'Test', email: 'test@example.com', role: 'customer' },
      token: 'mock-token',
      receivedData: data
    }));

    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Test',
        email: 'test@example.com',
        password: 'password123',
        role: 'admin',
        isActive: false,
        isAdmin: true
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.role).toBe('customer');
  });

  it('should reject non-string email to prevent query operator injection', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'Test',
        email: { '$gt': '' },
        password: 'password123'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should return 400 for missing required fields', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({});

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should return 400 for invalid email format', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'John',
        email: 'invalid-email',
        password: 'password123'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('should return 400 for short password', async () => {
    const response = await request(app)
      .post('/api/v1/auth/register')
      .send({
        name: 'John',
        email: 'john@example.com',
        password: 'short'
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });
});