import api from './api';

export const adminService = {
  getStats: () => api.get('/admin/stats'),
  getUsers: () => api.get('/admin/users'),
  getTrains: () => api.get('/admin/trains'),
  getSchedules: () => api.get('/admin/schedules'),
  getStations: () => api.get('/admin/stations'),
  cancelSchedule: (scheduleId) =>
    api.post(`/admin/schedules/${scheduleId}/cancel`),
  getBookingMonitoring: () => api.get('/admin/booking-monitoring'),
};
