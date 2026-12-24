const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    pnr: {
      type: String,
      required: [true, 'PNR is required'],
      trim: true,
      maxlength: [10, 'PNR must be at most 10 characters'],
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User reference is required'],
    },
    trainId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Train',
    },
    scheduleId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Schedule',
      required: [true, 'Schedule reference is required'],
    },
    journeyDate: {
      type: Date,
    },
    coachCategory: {
      type: String,
      required: [true, 'Coach category is required'],
      trim: true,
    },
    fromStation: {
      type: String,
      required: [true, 'From station is required'],
      trim: true,
      uppercase: true,
    },
    toStation: {
      type: String,
      required: [true, 'To station is required'],
      trim: true,
      uppercase: true,
    },
    totalFare: {
      type: Number,
      required: [true, 'Total fare is required'],
      min: [0, 'Total fare must be non-negative'],
    },
    refundAmount: {
      type: Number,
      default: 0,
      min: [0, 'Refund amount must be non-negative'],
    },
    cancelledAt: {
      type: Date,
    },
    bookingStatus: {
      type: String,
      enum: ['Confirmed', 'RAC', 'WL', 'Cancelled'],
      default: 'Confirmed',
    },
    bookingType: {
      type: String,
      enum: ['Confirmed', 'RAC', 'WL'],
      default: 'Confirmed',
    },
    idempotencyKey: {
      type: String,
      required: [true, 'Idempotency key is required'],
      trim: true,
    },
    requestHash: {
      type: String,
      required: [true, 'Request hash is required'],
      trim: true,
    },
  },
  { timestamps: true }
);

// Unique PNR
bookingSchema.index({ pnr: 1 }, { unique: true });

// Idempotency: one booking per user per idempotency key
bookingSchema.index({ userId: 1, idempotencyKey: 1 }, { unique: true });

// User bookings lookup
bookingSchema.index({ userId: 1, createdAt: -1 });

module.exports = mongoose.model('Booking', bookingSchema);
