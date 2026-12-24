import React from 'react';
import { createBrowserRouter } from 'react-router-dom';
import Layout from '../components/layout/Layout';
import Home from '../pages/Home';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';
import TrainSearch from '../pages/customer/TrainSearch';
import TrainSearchResults from '../pages/customer/TrainSearchResults';
import Booking from '../pages/customer/Booking';
import MyBookings from '../pages/customer/MyBookings';
import AdminDashboard from '../pages/admin/AdminDashboard';

const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: 'login', element: <Login /> },
      { path: 'register', element: <Register /> },
      { path: 'train-search', element: <TrainSearch /> },
      { path: 'train-search-results', element: <TrainSearchResults /> },
      { path: 'bookings', element: <Booking /> },
      { path: 'my-bookings', element: <MyBookings /> },
      { path: 'admin-dashboard', element: <AdminDashboard /> },
    ],
  },
]);

export default router;