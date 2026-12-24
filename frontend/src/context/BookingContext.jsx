import React, { createContext, useContext, useState } from 'react';
import { bookingService } from '../services/bookingService';
import { trainService } from '../services/trainService';

const BookingContext = createContext(null);

export const BookingProvider = ({ children }) => {
  const [searchResults, setSearchResults] = useState([]);
  const [booking, setBooking] = useState(null);
  const [myBookings, setMyBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const searchTrains = async (params) => {
    setLoading(true);
    setError(null);
    try {
      const res = await trainService.searchTrains(params);
      setSearchResults(res.data.data?.trains || res.data.trains || res.data || []);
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
      const res = await bookingService.createBooking(bookingData);
      setBooking(res.data.data?.booking || res.data.booking || res.data);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const loadMyBookings = async () => {
    setLoading(true);
    try {
      const res = await bookingService.getMyBookings();
      setMyBookings(res.data.data?.bookings || res.data.bookings || res.data || []);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bookings');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const getBookingByPnr = async (pnr) => {
    setLoading(true);
    try {
      const res = await bookingService.getBookingByPnr(pnr);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'PNR not found');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const cancelBooking = async (bookingId) => {
    setLoading(true);
    try {
      const res = await bookingService.cancelBooking(bookingId);
      return res.data;
    } catch (err) {
      setError(err.response?.data?.message || 'Cancellation failed');
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const clearBooking = () => setBooking(null);
  const clearSearch = () => setSearchResults([]);
  const clearError = () => setError(null);

  const value = {
    searchResults,
    booking,
    myBookings,
    loading,
    error,
    searchTrains,
    bookTrain,
    loadMyBookings,
    getBookingByPnr,
    cancelBooking,
    clearBooking,
    clearSearch,
    clearError,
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
