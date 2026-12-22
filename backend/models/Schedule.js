const mongoose = require('mongoose');

const scheduleSchema = new mongoose.Schema(
  {
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required'],
    },
    journeyDate: {
      type: Date,
      required: [true, 'Journey date is required'],
    },
    departureTime: {
      type: String,
      required: true,
    },
    arrivalTime: {
      type: String,
      required: true,
    },
    scheduleStatus: {
      type: String,
      enum: ['Active', 'Cancelled', 'Rescheduled', 'Completed'],
      default: 'Active',
    },
    chartPreparationAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

scheduleSchema.index({ trainId: 1, journeyDate: 1 });

module.exports = mongoose.model('Schedule', scheduleSchema);