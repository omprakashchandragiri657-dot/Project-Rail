import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LoadingSpinner } from './LoadingSpinner';

export default function ProtectedRoute({ children, allowedRoles = ['customer', 'admin'] }) {
  const { isAuthenticated, isAdmin, isCustomer, loading, user } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <LoadingSpinner size="lg" className="mx-auto mb-3" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const hasRole = allowedRoles.some((role) => (role === 'admin' ? isAdmin : role === 'customer' ? isCustomer : true));
  if (!hasRole) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}