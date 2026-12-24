const mongoose = require('mongoose');

const connectDB = async (mongodbUri) => {
  if (typeof mongodbUri !== 'string' || mongodbUri.trim().length === 0) {
    throw new Error('MONGODB_URI is required');
  }

  return mongoose.connect(mongodbUri, {
    serverSelectionTimeoutMS: 5000,
    socketTimeoutMS: 45000,
    family: 4,
    maxPoolSize: 10,
    minPoolSize: 2,
    retryWrites: true,
    w: 'majority'
  });
};

module.exports = connectDB;