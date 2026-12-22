import React, { createContext, useContext, useState } from 'react';
import api from '../services/api';

const BookingContext = createContext(null);

export const BookingProvider = ({ children }) => {
  const [searchResults, setSearchResults] = useState([]);
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchTrains = async (params) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get('/trains/search', { params });
      setSearchResults(res.data.trains || res.data || []);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Train search failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const bookTrain = async (bookingData) => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.post('/bookings', bookingData);
      setBooking(res.data.booking || res.data);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearBooking = () => setBooking(null);
  const clearSearch = () => setSearchResults([]);

  const value = {
    searchResults,
    booking,
    loading,
    error,
    searchTrains,
    bookTrain,
    clearBooking,
    clearSearch,
  };

  return <BookingContext.Provider value={value}>{children}</BookingContext.Provider>;
};

export const useBooking = () => {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error('useBooking must be used within a BookingProvider');
  }
  return ctx;
};
