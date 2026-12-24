import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token from localStorage to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('railreserve_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 Unauthorized responses globally
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('railreserve_token');
      localStorage.removeItem('railreserve_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth
export const login = async (credentials) => {
  const { data } = await api.post('/auth/login', credentials);
  return data;
};

export const register = async (userData) => {
  const { data } = await api.post('/auth/register', userData);
  return data;
};

// Trains
export const fetchTrains = async (params = {}) => {
  const { data } = await api.get('/trains', { params });
  return data;
};

export const createTrain = async (trainData) => {
  const { data } = await api.post('/trains', trainData);
  return data;
};

export const updateTrain = async (trainNumber, updateData) => {
  const { data } = await api.put(`/trains/${trainNumber}`, updateData);
  return data;
};

export const deleteTrain = async (trainNumber) => {
  const { data } = await api.delete(`/trains/${trainNumber}`);
  return data;
};

// Schedules
export const fetchSchedules = async (params = {}) => {
  const { data } = await api.get('/schedules', { params });
  return data;
};

export const createSchedule = async (scheduleData) => {
  const { data } = await api.post('/schedules', scheduleData);
  return data;
};

export const updateSchedule = async (scheduleId, updateData) => {
  const { data } = await api.put(`/schedules/${scheduleId}`, updateData);
  return data;
};

export const deleteSchedule = async (scheduleId) => {
  const { data } = await api.delete(`/schedules/${scheduleId}`);
  return data;
};

// Bookings
export const createBooking = async (bookingData, idempotencyKey) => {
  const { data } = await api.post('/bookings', bookingData, {
    headers: {
      'idempotency-key': idempotencyKey,
    },
  });
  return data;
};

export default api;
