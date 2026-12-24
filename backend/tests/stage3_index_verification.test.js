const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const os = require('node:os');
const User = require('../models/User');
const Station = require('../models/Station');
const Train = require('../models/Train');
const Schedule = require('../models/Schedule');

jest.setTimeout(120000);

const models = [User, Station, Train, Schedule];
const expectedIndexes = [
  { model: User, name: 'email_1', key: { email: 1 } },
  { model: Station, name: 'stationCode_1', key: { stationCode: 1 } },
  { model: Train, name: 'trainNumber_1', key: { trainNumber: 1 } },
  {
    model: Schedule,
    name: 'trainId_1_journeyDate_1',
    key: { trainId: 1, journeyDate: 1 }
  }
];

describe('Stage 3: Mongoose initialization and index verification', () => {
  let replSet;
  let modelsInitialized;

  beforeAll(async () => {
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    await mongoose.connect(replSet.getUri(), {
      dbName: 'stage3-index-verification',
      runtimeAdapters: { os }
    });
    await Promise.all(models.map((model) => model.init()));
    modelsInitialized = true;
  });

  afterAll(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
    if (replSet) {
      await replSet.stop();
    }
  });

  it('initializes all four production models after connecting', () => {
    expect(modelsInitialized).toBe(true);
  });

  it('creates each expected unique index in MongoDB', async () => {
    for (const expected of expectedIndexes) {
      const indexes = await expected.model.collection.listIndexes().toArray();
      const index = indexes.find(({ name }) => name === expected.name);

      expect(index).toMatchObject({
        name: expected.name,
        key: expected.key,
        unique: true
      });
    }
  });

  it('enforces each unique index with isolated records', async () => {
    const suffix = new mongoose.Types.ObjectId().toString();
    const trainNumber = parseInt(suffix.slice(-8), 16).toString();
    const journeyDate = new Date();
    journeyDate.setDate(journeyDate.getDate() + 7);
    journeyDate.setHours(12, 0, 0, 0);

    await User.create({
      name: 'Stage Three',
      email: `stage3-${suffix}@example.test`,
      password: 'stage3-password'
    });
    await expect(
      User.create({
        name: 'Stage Three Duplicate',
        email: `stage3-${suffix}@example.test`,
        password: 'stage3-password'
      })
    ).rejects.toMatchObject({ code: 11000 });

    await Station.create({
      stationCode: `S${suffix.slice(-8)}`,
      stationName: 'Stage Three Station',
      city: 'Test City',
      state: 'Test State'
    });
    await expect(
      Station.create({
        stationCode: `S${suffix.slice(-8)}`,
        stationName: 'Duplicate Stage Three Station',
        city: 'Test City',
        state: 'Test State'
      })
    ).rejects.toMatchObject({ code: 11000 });

    await Train.create({
      trainNumber,
      trainName: 'Stage Three Train'
    });
    await expect(
      Train.create({
        trainNumber,
        trainName: 'Duplicate Stage Three Train'
      })
    ).rejects.toMatchObject({ code: 11000 });

    const schedule = {
      trainId: new mongoose.Types.ObjectId(),
      journeyDate,
      departureTime: '08:00',
      arrivalTime: '10:00'
    };
    await Schedule.create(schedule);
    await expect(Schedule.create(schedule)).rejects.toMatchObject({ code: 11000 });
  });
});