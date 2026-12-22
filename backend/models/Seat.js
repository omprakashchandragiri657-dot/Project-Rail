const mongoose = require('mongoose');

const seatSchema = new mongoose.Schema(
  {
    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: [true, 'Schedule reference is required'],
    },
    coachCategory: {
      type: String,
      required: true,
      enum: ['Sleeper', 'AC3Tier', 'AC2Tier', 'AC1Tier', 'General'],
    },
    coachNumber: {
      type: String,
      required: true,
      trim: true,
    },
    seatNumber: {
      type: String,
      required: true,
      trim: true,
    },
    seatStatus: {
      type: String,
      enum: ['available', 'blocked'],
      default: 'available',
    },
  },
  { timestamps: true }
);

// Unique seat inventory record per schedule, class, coach and seat
seatSchema.index(
  { scheduleId: 1, coachCategory: 1, coachNumber: 1, seatNumber: 1 },
  { unique: true }
);

seatSchema.index({ scheduleId: 1, coachCategory: 1 });

module.exports = mongoose.model('Seat', seatSchema);