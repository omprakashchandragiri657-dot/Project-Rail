import api from './api';

export const scheduleService = {
  getSchedules: (params) => api.get('/schedules', { params }),
  getSchedule: (scheduleId) => api.get(`/schedules/${scheduleId}`),
  createSchedule: (data) => api.post('/schedules', data),
  updateSchedule: (scheduleId, data) => api.put(`/schedules/${scheduleId}`, data),
  deleteSchedule: (scheduleId) => api.delete(`/schedules/${scheduleId}`),
};
