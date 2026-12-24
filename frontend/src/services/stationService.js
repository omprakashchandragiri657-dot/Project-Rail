import api from './api';

export const stationService = {
  getStations: (params) => api.get('/stations', { params }),
  getStation: (stationCode) => api.get(`/stations/${stationCode}`),
  createStation: (data) => api.post('/stations', data),
  updateStation: (stationCode, data) => api.put(`/stations/${stationCode}`, data),
  deleteStation: (stationCode) => api.delete(`/stations/${stationCode}`),
};
