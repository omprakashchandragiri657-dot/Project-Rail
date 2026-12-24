const mongoose = require('mongoose');

const passengerSchema = new mongoose.Schema(
  {
    bookingId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: [true, 'Booking reference is required'],
    },
    passengerName: {
      type: String,
      required: [true, 'Passenger name is required'],
      trim: true,
      maxlength: [100, 'Passenger name must be at most 100 characters'],
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age must be non-negative'],
      max: [120, 'Age must be at most 120'],
    },
    gender: {
      type: String,
      enum: ['M', 'F', 'O'],
      required: [true, 'Gender is required'],
    },
    reservationStatus: {
      type: String,
      enum: ['Confirmed', 'RAC', 'WL', 'Cancelled'],
      default: 'Confirmed',
    },
    queuePosition: {
      type: Number,
      min: [1, 'Queue position must be at least 1'],
    },
  },
  { timestamps: true }
);

// Booking lookup
passengerSchema.index({ bookingId: 1 });

module.exports = mongoose.model('Passenger', passengerSchema);
