const bcrypt = require('bcrypt');
const User = require('../../models/User');
const Train = require('../../models/Train');
const Schedule = require('../../models/Schedule');

const getAsyncSaveMiddleware = (schema) => {
  const hooks = schema.s.hooks._pres.get('save') || [];
  return hooks.find(
    (hook) => hook.fn.constructor.name === 'AsyncFunction'
  )?.fn;
};

describe('Mongoose 9 model middleware compatibility', () => {
  it('should load all migrated models and expose async save middleware', () => {
    expect(getAsyncSaveMiddleware(User.schema)).toBeDefined();
    expect(getAsyncSaveMiddleware(Train.schema)).toBeDefined();
    expect(getAsyncSaveMiddleware(Schedule.schema)).toBeDefined();
  });

  it('should hash a modified User password using the async save middleware', async () => {
    const user = new User({
      name: 'Migration Test',
      email: 'migration@example.com',
      password: 'password123',
      role: 'customer'
    });
    const middleware = getAsyncSaveMiddleware(User.schema);

    await middleware.call(user);

    expect(user.password).not.toBe('password123');
    await expect(bcrypt.compare('password123', user.password)).resolves.toBe(true);
  });

  it('should keep the same password when the User password is unchanged', async () => {
    const user = new User({
      name: 'Migration Test',
      email: 'migration@example.com',
      password: 'password123'
    });
    user.isModified = jest.fn(() => false);
    const middleware = getAsyncSaveMiddleware(User.schema);

    await middleware.call(user);

    expect(user.password).toBe('password123');
  });

  it('should reject duplicate Train stop orders through async middleware', async () => {
    const train = new Train({
      trainNumber: '12001',
      trainName: 'Migration Test Express',
      stops: [
        {
          stationCode: 'AAA',
          stopOrder: 1,
          arrivalTime: '08:00',
          departureTime: '08:05'
        },
        {
          stationCode: 'BBB',
          stopOrder: 1,
          arrivalTime: '09:00',
          departureTime: '09:05'
        }
      ]
    });
    const middleware = getAsyncSaveMiddleware(Train.schema);

    await expect(middleware.call(train)).rejects.toThrow(
      'Stop order values must be unique within a train'
    );
  });

  it('should accept unique Train stop orders through async middleware', async () => {
    const train = new Train({
      trainNumber: '12001',
      trainName: 'Migration Test Express',
      stops: [
        {
          stationCode: 'AAA',
          stopOrder: 1,
          arrivalTime: '08:00',
          departureTime: '08:05'
        },
        {
          stationCode: 'BBB',
          stopOrder: 2,
          arrivalTime: '09:00',
          departureTime: '09:05'
        }
      ]
    });
    const middleware = getAsyncSaveMiddleware(Train.schema);

    await expect(middleware.call(train)).resolves.toBeUndefined();
  });

  it('should reject a past Schedule journey date through async middleware', async () => {
    const schedule = new Schedule({
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: new Date('2020-01-01'),
      departureTime: '08:00',
      arrivalTime: '10:00'
    });
    const middleware = getAsyncSaveMiddleware(Schedule.schema);

    await expect(middleware.call(schedule)).rejects.toThrow(
      'Journey date cannot be in the past'
    );
  });

  it('should accept a future Schedule journey date through async middleware', async () => {
    const schedule = new Schedule({
      trainId: '507f1f77bcf86cd799439011',
      journeyDate: new Date('2099-01-01'),
      departureTime: '08:00',
      arrivalTime: '10:00'
    });
    const middleware = getAsyncSaveMiddleware(Schedule.schema);

    await expect(middleware.call(schedule)).resolves.toBeUndefined();
  });
});
