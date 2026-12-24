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
      required: [true, 'Coach category is required'],
      trim: true,
    },
    coachNumber: {
      type: String,
      required: [true, 'Coach number is required'],
      trim: true,
    },
    seatNumber: {
      type: Number,
      required: [true, 'Seat number is required'],
      min: [1, 'Seat number must be at least 1'],
    },
    segmentIndex: {
      type: Number,
      required: [true, 'Segment index is required'],
      min: [0, 'Segment index must be non-negative'],
    },
    passengerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Passenger',
      required: [true, 'Passenger reference is required'],
    },
  },
  { timestamps: true }
);

// Unique across schedule, coach category, coach, seat and segment
seatAllocationSchema.index(
  { scheduleId: 1, coachCategory: 1, coachNumber: 1, seatNumber: 1, segmentIndex: 1 },
  { unique: true }
);

module.exports = mongoose.model('SeatAllocation', seatAllocationSchema);
