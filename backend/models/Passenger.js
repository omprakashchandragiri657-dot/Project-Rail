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
    },
    age: {
      type: Number,
      required: [true, 'Age is required'],
      min: [0, 'Age cannot be negative'],
      max: [120, 'Invalid age'],
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other'],
      required: true,
    },
    reservationStatus: {
      type: String,
      enum: ['Confirmed', 'RAC', 'WL', 'Cancelled'],
      default: 'Confirmed',
    },
    queuePosition: {
      type: Number,
      min: 1,
      validate: {
        validator: function (v) {
          // queuePosition only applicable for RAC or WL
          if (this.reservationStatus === 'Confirmed' || this.reservationStatus === 'Cancelled') {
            return v == null;
          }
          return true;
        },
        message: 'Queue position is only applicable for RAC or Waitlisted passengers',
      },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Passenger', passengerSchema);