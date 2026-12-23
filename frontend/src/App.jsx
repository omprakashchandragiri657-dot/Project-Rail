import React from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider } from './context/BookingContext';
import AuthLayout from './layouts/AuthLayout';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/customer/Home';
import TrackTrain from './pages/customer/TrackTrain';
import BookTrain from './pages/customer/BookTrain';
import TrainSearch from './pages/customer/TrainSearch';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BookingInterface from './pages/customer/BookingInterface';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import MyBookings from './pages/customer/MyBookings';
import Profile from './pages/customer/Profile';

function App() {
  return (
    <Router>
      <AuthProvider>
        <BookingProvider>
          <Routes>
            <Route path="/" element={<Home />} />

            <Route element={<AuthLayout />}>
              <Route path="/login" element={<Login />} />
              <Route path="/register" element={<Register />} />
            </Route>

            <Route element={<MainLayout />}>
              <Route path="/track-train" element={<TrackTrain />} />
              <Route path="/search" element={<TrainSearch />} />
              <Route path="/book-train" element={<BookTrain />} />
              <Route path="/book" element={<ProtectedRoute><BookTrain /></ProtectedRoute>} />
              <Route path="/train/:trainId" element={<BookingInterface />} />
              <Route path="/booking/:trainId?" element={<BookingInterface />} />
              <Route
                path="/dashboard"
                element={<ProtectedRoute><CustomerDashboard /></ProtectedRoute>}
              />
              <Route
                path="/my-bookings"
                element={<ProtectedRoute><MyBookings /></ProtectedRoute>}
              />
              <Route
                path="/profile"
                element={<ProtectedRoute><Profile /></ProtectedRoute>}
              />
              <Route
                path="/seat-availability"
                element={<ProtectedRoute><TrainSearch /></ProtectedRoute>}
              />
              <Route
                path="/journey-planning"
                element={<ProtectedRoute allowedRoles={['customer']}><TrainSearch /></ProtectedRoute>}
              />
              <Route
                path="/admin/dashboard"
                element={<ProtectedRoute allowedRoles={['admin']}><CustomerDashboard /></ProtectedRoute>}
              />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BookingProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;