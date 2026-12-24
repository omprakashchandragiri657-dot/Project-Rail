const mongoose = require('mongoose');

const stationSchema = new mongoose.Schema(
  {
    stationCode: {
      type: String,
      required: [true, 'Station code is required'],
      unique: true,
      uppercase: true,
      trim: true,
      minlength: [2, 'Station code must be at least 2 characters'],
      maxlength: [10, 'Station code must be at most 10 characters']
    },
    stationName: {
      type: String,
      required: [true, 'Station name is required'],
      trim: true,
      maxlength: [100, 'Station name must be at most 100 characters']
    },
    city: {
      type: String,
      trim: true,
      maxlength: [50, 'City must be at most 50 characters']
    },
    state: {
      type: String,
      trim: true,
      maxlength: [50, 'State must be at most 50 characters']
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model('Station', stationSchema);