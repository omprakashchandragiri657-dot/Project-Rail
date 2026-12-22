import api from './api';

export const trainService = {
  searchTrains: (params) => api.get('/trains/search', { params }),
  getTrainDetails: (trainId) => api.get(`/trains/${trainId}`),
  getSeatAvailability: (trainId, date, coachClass) =>
    api.get('/trains/seat-availability', {
      params: { trainId, date, coachClass },
    }),
  getStations: () => api.get('/stations'),
};
