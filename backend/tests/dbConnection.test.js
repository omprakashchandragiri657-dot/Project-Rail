jest.mock('mongoose', () => ({
  connect: jest.fn()
}));

const mongoose = require('mongoose');
const connectDB = require('../config/db');

describe('Database Connection', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should reject an absent URI argument', async () => {
    await expect(connectDB()).rejects.toThrow('MONGODB_URI is required');
    expect(mongoose.connect).not.toHaveBeenCalled();
  });

  it('should pass the explicit URI to mongoose exactly once', async () => {
    const connection = { connection: { host: 'isolated-test-host' } };
    mongoose.connect.mockResolvedValue(connection);

    const result = await connectDB('mongodb://127.0.0.1:27017/railreserve_test');

    expect(mongoose.connect).toHaveBeenCalledTimes(1);
    expect(mongoose.connect).toHaveBeenCalledWith(
      'mongodb://127.0.0.1:27017/railreserve_test',
      expect.objectContaining({
        serverSelectionTimeoutMS: 5000,
        retryWrites: true,
        w: 'majority'
      })
    );
    expect(result).toBe(connection);
  });

  it('should let MongoDB SRV select the address family', async () => {
    mongoose.connect.mockResolvedValue({ connection: { host: 'atlas-host' } });

    await connectDB('mongodb+srv://isolated.example/railreserve_test');

    expect(mongoose.connect.mock.calls[0][1]).not.toHaveProperty('family');
  });

  it('should propagate the original mongoose connection error', async () => {
    const originalError = new Error('isolated connection failed');
    mongoose.connect.mockRejectedValue(originalError);

    await expect(
      connectDB('mongodb://127.0.0.1:27017/railreserve_test')
    ).rejects.toBe(originalError);
  });
});