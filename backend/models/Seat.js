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
    seatStatus: {
      type: String,
      enum: ['Available', 'Blocked'],
      default: 'Available',
    },
  },
  { timestamps: true }
);

// Schedule + coach category lookup
seatSchema.index({ scheduleId: 1, coachCategory: 1 });

// Unique seat inventory per schedule, class, coach and seat
seatSchema.index(
  { scheduleId: 1, coachCategory: 1, coachNumber: 1, seatNumber: 1 },
  { unique: true }
);

module.exports = mongoose.model('Seat', seatSchema);
