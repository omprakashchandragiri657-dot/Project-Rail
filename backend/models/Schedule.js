const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required']
    },
    journeyDate: {
      type: Date,
      required: [true, 'Journey date is required']
    },
    departureTime: {
      type: String,
      required: [true, 'Departure time is required'],
      trim: true,
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Departure time must be in HH:MM format']
    },
    arrivalTime: {
      type: String,
      required: [true, 'Arrival time is required'],
      trim: true,
      match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Arrival time must be in HH:MM format']
    },
    scheduleStatus: {
      type: String,
      enum: ['active', 'cancelled', 'completed'],
      default: 'active'
    },
    chartPreparationAt: {
      type: Date
    }
  },
  {
    timestamps: true
  }
);

// Compound index: trainId + journeyDate must be unique
scheduleSchema.index({ trainId: 1, journeyDate: 1 }, { unique: true });

// Validate that journeyDate is not in the past
scheduleSchema.pre('save', async function () {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  if (this.journeyDate < today) {
    throw new Error('Journey date cannot be in the past');
  }
});

module.exports = mongoose.model('Schedule', scheduleSchema);