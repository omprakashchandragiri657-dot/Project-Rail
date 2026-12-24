const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const cors = require('cors');
const morgan = require('morgan');

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: { success: false, message: 'Too many requests, please try again later' }
});

// CORS: restrict origins based on environment. Default allows localhost dev only.
const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS
  ? process.env.CORS_ALLOWED_ORIGINS.split(',').map(o => o.trim())
  : ['http://localhost:5173'];

const corsOptions = {
  origin: process.env.NODE_ENV === 'production' ? allowedOrigins : true,
  credentials: true
};

const securityMiddleware = (app) => {
  app.use(helmet());
  app.use(cors(corsOptions));
  app.use(express.json());
  app.use(morgan('dev'));
  app.use('/api/v1/auth/register', authLimiter);
  app.use('/api/v1/auth/login', authLimiter);
};

module.exports = securityMiddleware;