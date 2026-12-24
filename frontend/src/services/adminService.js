import api from './api';

export const adminService = {
  getTrains: (params) => api.get('/trains', { params }),
  createTrain: (data) => api.post('/trains', data),
  updateTrain: (trainNumber, data) => api.put(`/trains/${trainNumber}`, data),
  deleteTrain: (trainNumber) => api.delete(`/trains/${trainNumber}`),
  getSchedules: (params) => api.get('/schedules', { params }),
  createSchedule: (data) => api.post('/schedules', data),
  updateSchedule: (scheduleId, data) => api.put(`/schedules/${scheduleId}`, data),
  deleteSchedule: (scheduleId) => api.delete(`/schedules/${scheduleId}`),
  getStations: (params) => api.get('/stations', { params }),
  createStation: (data) => api.post('/stations', data),
  updateStation: (stationCode, data) => api.put(`/stations/${stationCode}`, data),
  deleteStation: (stationCode) => api.delete(`/stations/${stationCode}`),
};
