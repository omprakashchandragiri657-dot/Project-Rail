import api from './api';

export const trainService = {
  searchTrains: (params = {}) =>
    api.get('/trains', {
      params: { page: 1, limit: 100, isActive: true, ...params },
    }),
  getTrainDetails: (trainNumber) => api.get(`/trains/${trainNumber}`),
  getStations: () => api.get('/stations'),
};
