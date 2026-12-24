const express = require('express');
const securityMiddleware = require('./middleware/securityMiddleware');
const errorMiddleware = require('./middleware/errorMiddleware');
const authRoutes = require('./routes/authRoutes');
const stationRoutes = require('./routes/stationRoutes');
const trainRoutes = require('./routes/trainRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const bookingRoutes = require('./routes/bookingRoutes');

const app = express();

// Security middleware (helmet, CORS, JSON parsing, request logging, rate limiting)
securityMiddleware(app);

// Health check route
app.get('/api/v1/health', (req, res) => {
  res.json({ success: true, message: 'RailReserve backend is running' });
});

// Auth routes
app.use('/api/v1/auth', authRoutes);

// Station routes
app.use('/api/v1/stations', stationRoutes);

// Train routes
app.use('/api/v1/trains', trainRoutes);

// Schedule routes
app.use('/api/v1/schedules', scheduleRoutes);

// Booking routes
app.use('/api/v1/bookings', bookingRoutes);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// Centralized error handler
app.use(errorMiddleware);

module.exports = app;