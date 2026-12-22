const mongoose = require('mongoose');

const waitlistHistorySchema = new mongoose.Schema(
  {
    trainNumber: {
      type: String,
      required: [true, 'Train number is required'],
      trim: true,
      uppercase: true,
    },
    journeyDate: {
      type: Date,
      required: [true, 'Journey date is required'],
    },
    coachCategory: {
      type: String,
      required: true,
      enum: ['Sleeper', 'AC3Tier', 'AC2Tier', 'AC1Tier', 'General'],
    },
    waitlistCategory: {
      type: String,
      enum: ['RAC', 'WL'],
      required: true,
    },
    recordedPosition: {
      type: Number,
      required: [true, 'Recorded position is required'],
      min: [1, 'Position must be at least 1'],
    },
    recordedAt: {
      type: Date,
      default: Date.now,
    },
    observedOutcome: {
      type: String,
      enum: ['Confirmed', 'RemainedRAC', 'RemainedWL', 'Cancelled'],
    },
    dataSource: {
      type: String,
      enum: ['Simulated', 'Real'],
      default: 'Simulated',
    },
  },
  { timestamps: true }
);

waitlistHistorySchema.index({ trainNumber: 1, journeyDate: 1 });

module.exports = mongoose.model('WaitlistHistory', waitlistHistorySchema);