const mongoose = require('mongoose');

const stopSchema = new mongoose.Schema(
  {
    stationCode: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    stopOrder: {
      type: Number,
      required: true,
      min: 1,
    },
    arrivalTime: {
      type: String,
      required: true,
    },
    departureTime: {
      type: String,
      required: true,
    },
    dayOffset: {
      type: Number,
      default: 0,
      min: 0,
    },
    distanceKm: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const coachCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      enum: ['Sleeper', 'AC3Tier', 'AC2Tier', 'AC1Tier', 'General'],
    },
    seatCount: {
      type: Number,
      required: true,
      min: 1,
    },
    racLimit: {
      type: Number,
      required: true,
      min: 0,
    },
    reservationCharge: {
      type: Number,
      required: true,
      min: 0,
    },
    ratePerKm: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const trainSchema = new mongoose.Schema(
  {
    trainNumber: {
      type: String,
      required: [true, 'Train number is required'],
      unique: true,
      trim: true,
    },
    trainName: {
      type: String,
      required: [true, 'Train name is required'],
      trim: true,
    },
    stops: [stopSchema],
    coachCategories: [coachCategorySchema],
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

trainSchema.index({ trainNumber: 1 }, { unique: true });

module.exports = mongoose.model('Train', trainSchema);