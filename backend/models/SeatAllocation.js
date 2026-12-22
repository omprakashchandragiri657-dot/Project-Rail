const mongoose = require('mongoose');

const seatAllocationSchema = new mongoose.Schema(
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
    segmentIndex: {
      type: Number,
      required: [true, 'Segment index is required'],
      min: [0, 'Segment index cannot be negative'],
    },
    passengerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Passenger',
      required: [true, 'Passenger reference is required'],
    },
  },
  { timestamps: true }
);

// Unique across scheduleId, coachCategory, coachNumber, seatNumber and segmentIndex
seatAllocationSchema.index(
  {
    scheduleId: 1,
    coachCategory: 1,
    coachNumber: 1,
    seatNumber: 1,
    segmentIndex: 1,
  },
  { unique: true }
);

module.exports = mongoose.model('SeatAllocation', seatAllocationSchema);