/**
 * RailReserve - Database Seed Script
 *
 * Seeds sample (simulated) data for all 10 collections per the approved
 * database design (docs/RailReserve Database.md, Section 7).
 *
 * Usage:
 *   cd backend
 *   cp .env.example .env   # set MONGODB_URI
 *   node scripts/seed.js
 *
 * NOTE: All railway information here is clearly labeled as simulated data.
 */

require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');

const User = require('../models/User');
const Station = require('../models/Station');
const Train = require('../models/Train');
const Schedule = require('../models/Schedule');
const Seat = require('../models/Seat');
const Booking = require('../models/Booking');
const Passenger = require('../models/Passenger');
const SeatAllocation = require('../models/SeatAllocation');
const WaitlistHistory = require('../models/WaitlistHistory');
const AuditLog = require('../models/AuditLog');

const COACH_CATEGORIES = ['Sleeper', 'AC3Tier', 'AC2Tier', 'AC1Tier', 'General'];

const stationsData = [
  { stationCode: 'NDLS', stationName: 'New Delhi', city: 'New Delhi', state: 'Delhi' },
  { stationCode: 'BCT', stationName: 'Mumbai Central', city: 'Mumbai', state: 'Maharashtra' },
  { stationCode: 'HYB', stationName: 'Hyderabad Deccan', city: 'Hyderabad', state: 'Telangana' },
  { stationCode: 'SBC', stationName: 'Bangalore City', city: 'Bengaluru', state: 'Karnataka' },
  { stationCode: 'MAS', stationName: 'Chennai Central', city: 'Chennai', state: 'Tamil Nadu' },
  { stationCode: 'HWH', stationName: 'Howrah Junction', city: 'Kolkata', state: 'West Bengal' },
  { stationCode: 'JP', stationName: 'Jaipur Junction', city: 'Jaipur', state: 'Rajasthan' },
  { stationCode: 'LKO', stationName: 'Lucknow Charbagh', city: 'Lucknow', state: 'Uttar Pradesh' },
];

const trainsData = [
  {
    trainNumber: '12301',
    trainName: 'Rajdhani Express',
    stops: [
      { stationCode: 'NDLS', stopOrder: 1, arrivalTime: '00:00', departureTime: '16:55', dayOffset: 0, distanceKm: 0 },
      { stationCode: 'KOTA', stopOrder: 2, arrivalTime: '20:15', departureTime: '20:20', dayOffset: 0, distanceKm: 485 },
      { stationCode: 'BCT', stopOrder: 3, arrivalTime: '08:35', departureTime: '08:45', dayOffset: 1, distanceKm: 1385 },
    ],
    coachCategories: [
      { name: 'AC1Tier', seatCount: 24, racLimit: 0, reservationCharge: 40, ratePerKm: 2.3 },
      { name: 'AC2Tier', seatCount: 48, racLimit: 0, reservationCharge: 35, ratePerKm: 1.8 },
      { name: 'AC3Tier', seatCount: 64, racLimit: 10, reservationCharge: 25, ratePerKm: 1.2 },
    ],
    isActive: true,
  },
  {
    trainNumber: '12002',
    trainName: 'Shatabdi Express',
    stops: [
      { stationCode: 'NDLS', stopOrder: 1, arrivalTime: '00:00', departureTime: '06:00', dayOffset: 0, distanceKm: 0 },
      { stationCode: 'JP', stopOrder: 2, arrivalTime: '10:35', departureTime: '10:40', dayOffset: 0, distanceKm: 288 },
    ],
    coachCategories: [
      { name: 'AC1Tier', seatCount: 24, racLimit: 0, reservationCharge: 40, ratePerKm: 2.3 },
      { name: 'AC2Tier', seatCount: 48, racLimit: 0, reservationCharge: 35, ratePerKm: 1.8 },
      { name: 'AC3Tier', seatCount: 64, racLimit: 5, reservationCharge: 25, ratePerKm: 1.2 },
    ],
    isActive: true,
  },
  {
    trainNumber: '12627',
    trainName: 'Tamil Nadu Express',
    stops: [
      { stationCode: 'NDLS', stopOrder: 1, arrivalTime: '00:00', departureTime: '20:00', dayOffset: 0, distanceKm: 0 },
      { stationCode: 'MAS', stopOrder: 2, arrivalTime: '09:15', departureTime: '09:30', dayOffset: 1, distanceKm: 2183 },
    ],
    coachCategories: [
      { name: 'Sleeper', seatCount: 72, racLimit: 20, reservationCharge: 15, ratePerKm: 0.8 },
      { name: 'AC3Tier', seatCount: 64, racLimit: 10, reservationCharge: 25, ratePerKm: 1.2 },
      { name: 'AC2Tier', seatCount: 48, racLimit: 5, reservationCharge: 35, ratePerKm: 1.8 },
    ],
    isActive: true,
  },
  {
    trainNumber: '12303',
    trainName: 'Howrah Mail',
    stops: [
      { stationCode: 'HWH', stopOrder: 1, arrivalTime: '00:00', departureTime: '09:00', dayOffset: 0, distanceKm: 0 },
      { stationCode: 'NDLS', stopOrder: 2, arrivalTime: '10:45', departureTime: '11:00', dayOffset: 1, distanceKm: 1452 },
    ],
    coachCategories: [
      { name: 'Sleeper', seatCount: 72, racLimit: 20, reservationCharge: 15, ratePerKm: 0.8 },
      { name: 'AC3Tier', seatCount: 64, racLimit: 10, reservationCharge: 25, ratePerKm: 1.2 },
      { name: 'General', seatCount: 96, racLimit: 0, reservationCharge: 5, ratePerKm: 0.4 },
    ],
    isActive: true,
  },
];

const usersData = [
  { name: 'Rahul Sharma', email: 'rahul@example.com', phone: '+919876543210', role: 'customer', isActive: true },
  { name: 'Priya Patel', email: 'priya@example.com', phone: '+918765432109', role: 'customer', isActive: true },
  { name: 'Amit Singh', email: 'amit@example.com', phone: '+917654321098', role: 'customer', isActive: true },
  { name: 'Admin User', email: 'admin@railreserve.com', phone: '+919000000000', role: 'admin', isActive: true },
];

const journeyDate = new Date('2026-12-25T00:00:00Z');

async function seed() {
  await connectDB();

  // Clear existing data (simulated data only - safe for dev/test)
  await Promise.all([
    User.deleteMany({}),
    Station.deleteMany({}),
    Train.deleteMany({}),
    Schedule.deleteMany({}),
    Seat.deleteMany({}),
    Booking.deleteMany({}),
    Passenger.deleteMany({}),
    SeatAllocation.deleteMany({}),
    WaitlistHistory.deleteMany({}),
    AuditLog.deleteMany({}),
  ]);

  // 1. Stations
  const stations = await Station.insertMany(stationsData);
  console.log(`Seeded ${stations.length} stations`);
  const stationMap = {};
  stations.forEach((s) => { stationMap[s.stationCode] = s._id; });

  // 2. Trains
  const trains = await Train.insertMany(trainsData);
  console.log(`Seeded ${trains.length} trains`);
  const trainMap = {};
  trains.forEach((t) => { trainMap[t.trainNumber] = t._id; });

  // 3. Users
  const users = await User.insertMany(usersData.map((u) => ({ ...u, password: 'hashed_password_placeholder' })));
  console.log(`Seeded ${users.length} users`);
  const customerUsers = users.filter((u) => u.role === 'customer');
  const adminUser = users.find((u) => u.role === 'admin');

  // 4. Schedules
  const schedules = [];
  for (const train of trains) {
    for (let offset = 0; offset < 3; offset++) {
      const d = new Date(journeyDate);
      d.setDate(d.getDate() + offset);
      schedules.push({
        trainId: train._id,
        journeyDate: d,
        departureTime: train.stops[0].departureTime,
        arrivalTime: train.stops[train.stops.length - 1].arrivalTime,
        scheduleStatus: 'Active',
      });
    }
  }
  const scheduleDocs = await Schedule.insertMany(schedules);
  console.log(`Seeded ${scheduleDocs.length} schedules`);

  // 5. Seats - one seat inventory record per schedule, coach category, coach, seat
  const seats = [];
  for (const schedule of scheduleDocs) {
    const train = trains.find((t) => t._id.equals(schedule.trainId));
    const coachCategories = train.coachCategories;
    const numCoachesPerCategory = 2;
    for (const cc of coachCategories) {
      for (let c = 1; c <= numCoachesPerCategory; c++) {
        const coachNumber = `${cc.slice(0, 2)}${c}`;
        for (let s = 1; s <= Math.min(cc.seatCount, 12); s++) {
          seats.push({
            scheduleId: schedule._id,
            coachCategory: cc.name,
            coachNumber,
            seatNumber: `S${s}`,
            seatStatus: 'available',
          });
        }
      }
    }
  }
  const seatDocs = await Seat.insertMany(seats);
  console.log(`Seeded ${seatDocs.length} seats`);

  // 6. Bookings
  const bookingDocs = [];
  const pnrPrefix = 'PNR';
  let pnrCounter = 100000;
  for (let i = 0; i < 5; i++) {
    const schedule = scheduleDocs[i % scheduleDocs.length];
    const user = customerUsers[i % customerUsers.length];
    const train = trains.find((t) => t._id.equals(schedule.trainId));
    pnrCounter += 1;
    bookingDocs.push({
      pnr: `${pnrPrefix}${pnrCounter}`,
      userId: user._id,
      trainId: train._id,
      scheduleId: schedule._id,
      journeyDate: schedule.journeyDate,
      coachCategory: train.coachCategories[0].name,
      fromStation: train.stops[0].stationCode,
      toStation: train.stops[train.stops.length - 1].stationCode,
      totalFare: 1200 + i * 100,
      refundAmount: 0,
      bookingStatus: 'Booked',
      bookingType: 'Confirmed',
    });
  }
  const bookings = await Booking.insertMany(bookingDocs);
  console.log(`Seeded ${bookings.length} bookings`);

  // 7. Passengers
  const passengers = [];
  for (const booking of bookings) {
    passengers.push({
      bookingId: booking._id,
      passengerName: 'Sample Passenger',
      age: 30,
      gender: 'Male',
      reservationStatus: 'Confirmed',
    });
  }
  const passengerDocs = await Passenger.insertMany(passengers);
  console.log(`Seeded ${passengerDocs.length} passengers`);

  // 8. SeatAllocations - one per seat per segment
  const allocations = [];
  for (const booking of bookings) {
    const schedule = scheduleDocs.find((s) => s._id.equals(booking.scheduleId));
    const passenger = passengerDocs.find((p) => p.bookingId.equals(booking._id));
    const train = trains.find((t) => t._id.equals(schedule.trainId));
    const cc = train.coachCategories.find((c) => c.name === booking.coachCategory);
    const coachNumber = `${cc.name.slice(0, 2)}1`;
    for (let seg = 0; seg < train.stops.length - 1; seg++) {
      allocations.push({
        scheduleId: schedule._id,
        coachCategory: cc.name,
        coachNumber,
        seatNumber: `S${seg + 1}`,
        segmentIndex: seg,
        passengerId: passenger._id,
      });
    }
  }
  const allocationDocs = await SeatAllocation.insertMany(allocations);
  console.log(`Seeded ${allocationDocs.length} seat allocations`);

  // Mark allocated seats as blocked
  const uniqueSeatKeys = new Set();
  allocationDocs.forEach((a) => {
    uniqueSeatKeys.add(`${a.scheduleId}|${a.coachCategory}|${a.coachNumber}|${a.seatNumber}`);
  });
  for (const key of uniqueSeatKeys) {
    const [scheduleId, coachCategory, coachNumber, seatNumber] = key.split('|');
    await Seat.updateOne(
      { scheduleId, coachCategory, coachNumber, seatNumber },
      { seatStatus: 'blocked' }
    );
  }

  // 9. WaitlistHistory
  const waitlistDocs = [];
  for (const train of trains) {
    for (const cc of COACH_CATEGORIES) {
      waitlistDocs.push({
        trainNumber: train.trainNumber,
        journeyDate,
        coachCategory: cc,
        waitlistCategory: 'WL',
        recordedPosition: Math.floor(Math.random() * 50) + 1,
        recordedAt: new Date(),
        observedOutcome: 'Confirmed',
        dataSource: 'Simulated',
      });
    }
  }
  const waitlist = await WaitlistHistory.insertMany(waitlistDocs);
  console.log(`Seeded ${waitlist.length} waitlist history records`);

  // 10. AuditLogs
  const auditDocs = [
    { adminId: adminUser._id, action: 'SEED_DATABASE', recordId: null },
    { adminId: adminUser._id, action: 'CREATE_TRAIN', recordId: trains[0]._id },
    { adminId: adminUser._id, action: 'UPDATE_SCHEDULE', recordId: scheduleDocs[0]._id },
  ];
  const auditLogs = await AuditLog.insertMany(auditDocs);
  console.log(`Seeded ${auditLogs.length} audit logs`);

  console.log('\nDatabase seeding complete. All data is simulated.');
  await mongoose.connection.close();
  process.exit(0);
}

seed().catch((err) => {
  console.error('Seed error:', err);
  process.exit(1);
});