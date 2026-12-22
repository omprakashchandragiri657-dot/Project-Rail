import api from './api';

export const bookingService = {
  createBooking: (data) => api.post('/bookings', data),
  getMyBookings: () => api.get('/bookings/my-bookings'),
  getBookingByPnr: (pnr) => api.get(`/bookings/pnr/${pnr}`),
  getBookingDetails: (bookingId) => api.get(`/bookings/${bookingId}`),
  cancelBooking: (bookingId) => api.post(`/bookings/${bookingId}/cancel`),
};
