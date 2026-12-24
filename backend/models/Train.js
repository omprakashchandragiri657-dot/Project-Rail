const mongoose = require('mongoose');

const isFirstStop = function () {
  return this.parentArray().indexOf(this) === 0;
};

const isLastStop = function () {
  const stops = this.parentArray();
  return stops.indexOf(this) === stops.length - 1;
};

const stopSchema = new mongoose.Schema({
  stationCode: {
    type: String,
    required: [true, 'Station code is required for a stop'],
    trim: true,
    uppercase: true
  },
  stopOrder: {
    type: Number,
    required: [true, 'Stop order is required'],
    min: [1, 'Stop order must be at least 1']
  },
  arrivalTime: {
    type: String,
    required: [
      function () {
        return !isFirstStop.call(this) || isLastStop.call(this);
      },
      'Arrival time is required'
    ],
    trim: true,
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Arrival time must be in HH:MM format']
  },
  departureTime: {
    type: String,
    required: [
      function () {
        return !isLastStop.call(this) || isFirstStop.call(this);
      },
      'Departure time is required'
    ],
    trim: true,
    match: [/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, 'Departure time must be in HH:MM format']
  },
  dayOffset: {
    type: Number,
    default: 0,
    min: [0, 'Day offset must be non-negative']
  },
  distanceKm: {
    type: Number,
    default: 0,
    min: [0, 'Distance must be non-negative']
  }
});

const coachCategorySchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Coach category name is required'],
    trim: true
  },
  seatCount: {
    type: Number,
    required: [true, 'Seat count is required'],
    min: [1, 'Seat count must be at least 1']
  },
  racLimit: {
    type: Number,
    default: 0,
    min: [0, 'RAC limit must be non-negative']
  },
  reservationCharge: {
    type: Number,
    required: [true, 'Reservation charge is required'],
    min: [0, 'Reservation charge must be non-negative']
  },
  ratePerKm: {
    type: Number,
    required: [true, 'Rate per km is required'],
    min: [0, 'Rate per km must be non-negative']
  }
});

const trainSchema = new mongoose.Schema(
  {
    trainNumber: {
      type: String,
      required: [true, 'Train number is required'],
      unique: true,
      trim: true,
      match: [/^[0-9]+$/, 'Train number must be numeric']
    },
    trainName: {
      type: String,
      required: [true, 'Train name is required'],
      trim: true,
      maxlength: [100, 'Train name must be at most 100 characters']
    },
    stops: [stopSchema],
    coachCategories: [coachCategorySchema],
    isActive: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

// Validate that stopOrder values are unique within a train
trainSchema.pre('save', async function () {
  const stopOrders = this.stops.map(s => s.stopOrder);
  const uniqueOrders = new Set(stopOrders);
  if (uniqueOrders.size !== stopOrders.length) {
    throw new Error('Stop order values must be unique within a train');
  }
});

module.exports = mongoose.model('Train', trainSchema);