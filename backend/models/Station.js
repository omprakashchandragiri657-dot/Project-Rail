const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema(
  {
    stationCode: {
      type: String,
      required: [true, 'Station code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      maxlength: 10,
    },
    stationName: {
      type: String,
      required: [true, 'Station name is required'],
      trim: true,
      maxlength: 100,
    },
    city: {
      type: String,
      required: [true, 'City is required'],
      trim: true,
    },
    state: {
      type: String,
      required: [true, 'State is required'],
      trim: true,
    },
  },
  { timestamps: true }
);

stationSchema.index({ stationCode: 1 }, { unique: true });

module.exports = mongoose.model('Station', stationSchema);