process.env.JWT_SECRET = 'jest-only-test-secret';
process.env.JWT_EXPIRES_IN = '1d';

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

const User = require('../../models/User');
const authService = require('../../services/authService');
const ApiError = require('../../utils/ApiError');

describe('Auth Service - Security', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    User.findOne = jest.fn();
    User.create = jest.fn();
  });

  it('should force role to customer even when role admin is supplied', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockImplementation((data) => ({
      _id: '123',
      ...data,
      toJSON: () => ({ ...data, password: undefined })
    }));

    const result = await authService.createUser({
      name: 'Hacker',
      email: 'hacker@example.com',
      password: 'password123',
      role: 'admin'
    });

    expect(result.user.role).toBe('customer');
    expect(User.create).toHaveBeenCalledWith(
      expect.objectContaining({ role: 'customer' })
    );
  });

  it('should strip unexpected fields from registration data', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockImplementation((data) => ({
      _id: '123',
      ...data,
      toJSON: () => ({ ...data, password: undefined })
    }));

    await authService.createUser({
      name: 'Test',
      email: 'test@example.com',
      password: 'password123',
      role: 'admin',
      isActive: false,
      createdAt: '2020-01-01',
      updatedAt: '2020-01-01',
      isAdmin: true
    });

    const createArgs = User.create.mock.calls[0][0];
    expect(createArgs.role).toBe('customer');
    expect(createArgs.isActive).toBeUndefined();
    expect(createArgs.createdAt).toBeUndefined();
    expect(createArgs.updatedAt).toBeUndefined();
    expect(createArgs.isAdmin).toBeUndefined();
  });

  it('should reject non-string email to prevent query operator injection', async () => {
    await expect(
      authService.createUser({
        name: 'Test',
        email: { '$gt': '' },
        password: 'password123'
      })
    ).rejects.toThrow(ApiError);

    await expect(
      authService.createUser({
        name: 'Test',
        email: { '$ne': null },
        password: 'password123'
      })
    ).rejects.toThrow(ApiError);

    expect(User.findOne).not.toHaveBeenCalled();
    expect(User.create).not.toHaveBeenCalled();
  });

  it('should reject non-string email in authenticateUser', async () => {
    await expect(
      authService.authenticateUser({ '$gt': '' }, 'password123')
    ).rejects.toThrow(ApiError);

    expect(User.findOne).not.toHaveBeenCalled();
  });

  it('should create user with valid data', async () => {
    User.findOne.mockResolvedValue(null);
    User.create.mockResolvedValue({
      _id: '123',
      name: 'Test',
      email: 'test@example.com',
      role: 'customer',
      toJSON: () => ({ _id: '123', name: 'Test', email: 'test@example.com', role: 'customer' })
    });

    const result = await authService.createUser({
      name: 'Test',
      email: 'test@example.com',
      password: 'password123'
    });

    expect(result.user.role).toBe('customer');
    expect(result.token).toBeDefined();
  });

  it('should reject duplicate email registration', async () => {
    User.findOne.mockResolvedValue({ _id: 'existing', email: 'test@example.com' });

    await expect(
      authService.createUser({
        name: 'Test',
        email: 'test@example.com',
        password: 'password123'
      })
    ).rejects.toThrow(ApiError);
  });
});