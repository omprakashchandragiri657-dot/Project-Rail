import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

/* Request interceptor: attach JWT auth token from localStorage */
api.interceptors.request.use(
  (config) => {
    const token =
      localStorage.getItem('railreserve_token') ||
      localStorage.getItem('tripster_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

/* Response interceptor: handle 401 unauthorized globally */
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      localStorage.removeItem('railreserve_token');
      localStorage.removeItem('railreserve_role');
      localStorage.removeItem('tripster_token');
      localStorage.removeItem('tripster_role');
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

export default api;
