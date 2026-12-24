// Run: npm i mongoose mongodb-memory-server && node --test booking.test.js
const { test, before, after, beforeEach } = require('node:test');
const assert = require('node:assert');
const mongoose = require('mongoose');
const { MongoMemoryReplSet } = require('mongodb-memory-server');
const { createBooking } = require('./createBooking');

const { Schema, Types } = mongoose;
const id = Schema.Types.ObjectId;
// Stand-in schemas. Swap in the Database Team's models once approved.
const model = (name, def, index) => {
  const s = new Schema(def);
  if (index) s.index(index, { unique: true });
  return mongoose.model(name, s);
};
const seatKey = { scheduleId: 1, coachCategory: 1, coachNumber: 1, seatNumber: 1 };
const seatDef = { scheduleId: id, coachCategory: String, coachNumber: String, seatNumber: Number };
const models = {
  Train: model('Train', { stops: [{ stationCode: String, stopOrder: Number }] }),
  Schedule: model('Schedule', { trainId: id }),
  Booking: model('Booking', { userId: id, scheduleId: id, fromStation: String, toStation: String,
    coachCategory: String, idempotencyKey: String, requestHash: String,
    pnr: { type: String, unique: true }, totalFare: Number, bookingStatus: String },
    { userId: 1, idempotencyKey: 1 }),
  Passenger: model('Passenger', { bookingId: id, passengerName: String, age: Number,
    gender: String, reservationStatus: String }),
  Seat: model('Seat', { ...seatDef, seatStatus: String }, seatKey),
  SeatAllocation: model('SeatAllocation', { ...seatDef, segmentIndex: Number, passengerId: id },
    { ...seatKey, segmentIndex: 1 }),
};

let replSet, scheduleId;
const userId = new Types.ObjectId();
before(async () => {
  replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
  await mongoose.connect(replSet.getUri());
  await Promise.all(Object.values(models).map((m) => m.init()));
});
after(async () => { await mongoose.disconnect(); await replSet.stop(); });
beforeEach(async () => {
  await Promise.all(Object.values(models).map((m) => m.deleteMany({})));
  const train = await models.Train.create({ stops: ['A', 'B', 'C'].map((stationCode, i) => ({ stationCode, stopOrder: i })) });
  scheduleId = (await models.Schedule.create({ trainId: train._id }))._id;
  await models.Seat.create({ scheduleId, coachCategory: 'SL', coachNumber: 'S1', seatNumber: 1, seatStatus: 'Available' });
});

const book = (key, from = 'A', to = 'C', name = 'Asha') => createBooking({
  conn: mongoose.connection, models, userId, idempotencyKey: key, computeFare: () => 100,
  request: { scheduleId: String(scheduleId), fromStation: from, toStation: to, coachCategory: 'SL',
    passengers: [{ passengerName: name, age: 30, gender: 'F' }] },
});
const count = () => models.Booking.countDocuments();

test('10 requests for the last seat: exactly one wins', async () => {
  const r = await Promise.allSettled(Array.from({ length: 10 }, (_, i) => book(`k${i}`)));
  assert.equal(r.filter((x) => x.status === 'fulfilled').length, 1);
  r.filter((x) => x.status === 'rejected').forEach((x) => assert.equal(x.reason.status, 409));
  assert.equal(await count(), 1);
  assert.equal(await models.Passenger.countDocuments(), 1);
  assert.equal(await models.SeatAllocation.countDocuments(), 2);
});
test('same key sent concurrently creates one booking', async () => {
  const r = await Promise.all([book('same'), book('same'), book('same')]);
  assert.equal(new Set(r.map((x) => x.booking.pnr)).size, 1);
  assert.equal(await count(), 1);
});
test('same key with a different request is rejected', async () => {
  await book('k');
  await assert.rejects(book('k', 'A', 'C', 'Ravi'), { status: 409 });
});
test('seat is reused on non-overlapping segments', async () => {
  await book('ab', 'A', 'B');
  await book('bc', 'B', 'C');
  assert.equal(await count(), 2);
});
