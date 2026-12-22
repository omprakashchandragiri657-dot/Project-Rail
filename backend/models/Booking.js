const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: [true, 'PNR is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
      required: [true, 'Train reference is required'],
    },
    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: [true, 'Schedule reference is required'],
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
    fromStation: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    toStation: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
    },
    totalFare: {
      type: Number,
      required: [true, 'Total fare is required'],
      min: [0, 'Fare cannot be negative'],
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: [0, 'Refund amount cannot be negative'],
    },
    cancelledAt: {
      type: Date,
    },
    bookingStatus: {
      type: String,
      enum: ['Booked', 'Cancelled', 'Completed', 'Waitlisted'],
      default: 'Booked',
    },
    bookingType: {
      type: String,
      enum: ['Confirmed', 'RAC', 'Waitlisted'],
      default: 'Confirmed',
    },
  },
  { timestamps: true }
);

bookingSchema.index({ pnr: 1 }, { unique: true });
bookingSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);