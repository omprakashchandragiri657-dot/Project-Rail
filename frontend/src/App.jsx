import React from 'react';
import { BrowserRouter as Router, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { BookingProvider } from './context/BookingContext';
import AuthLayout from './layouts/AuthLayout';
import MainLayout from './layouts/MainLayout';
import ProtectedRoute from './components/ProtectedRoute';
import Home from './pages/customer/Home';
import TrackTrain from './pages/customer/TrackTrain';
import TrainSearch from './pages/customer/TrainSearch';
import CustomerDashboard from './pages/customer/CustomerDashboard';
import BookingInterface from './pages/customer/BookingInterface';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';
import MyBookings from './pages/customer/MyBookings';
import Profile from './pages/customer/Profile';
import AdminDashboard from './pages/admin/AdminDashboard';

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
              <Route path="/book-train" element={<Navigate to="/search" replace />} />
              <Route path="/book" element={<Navigate to="/search" replace />} />
              <Route path="/train/:trainId" element={<ProtectedRoute><BookingInterface /></ProtectedRoute>} />
              <Route path="/booking/:trainId?" element={<ProtectedRoute><BookingInterface /></ProtectedRoute>} />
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
                element={<Navigate to="/search" replace />}
              />
              <Route
                path="/journey-planning"
                element={<ProtectedRoute allowedRoles={['customer']}><TrainSearch /></ProtectedRoute>}
              />
              <Route
                path="/admin/dashboard"
                element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboard /></ProtectedRoute>}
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