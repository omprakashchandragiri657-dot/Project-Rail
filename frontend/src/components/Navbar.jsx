import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBooking } from '../context/BookingContext';
import {
  User,
  LogOut,
  Train,
  Search,
  Ticket,
  ChevronDown,
  ShieldAlert,
  UserPlus,
} from 'lucide-react';
import { Button } from './Button';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, isCustomer, logout } = useAuth();
  const [profileOpen, setProfileOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setProfileOpen(false);
    navigate('/');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-gray-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 via-violet-500 to-orange-500 rounded-lg flex items-center justify-center text-white font-bold shadow-lg">
              T
            </div>
            <Link to="/" className="font-black text-xl tracking-tighter text-gray-900">
              TRIPSTER
            </Link>
          </div>

          <div className="hidden md:flex items-center gap-6">
            <NavLink to="/" exact>
              Home
            </NavLink>
            <NavLink to="/search">Train Search</NavLink>
            <NavLink to="/book">Booking</NavLink>
            <NavLink to="/seat-availability">Seat Availability</NavLink>
            <NavLink to="/my-bookings">My Bookings</NavLink>
            {isCustomer && <NavLink to="/journey-planning">Journey Planning</NavLink>}
            {isAdmin && <NavLink to="/admin/dashboard">Admin Dashboard</NavLink>}
          </div>

          <div className="flex items-center gap-4">
            {isAuthenticated ? (
              <div className="relative group" onClick={() => setProfileOpen(!profileOpen)}>
                <div className="flex items-center gap-3 cursor-pointer">
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 via-violet-500 to-orange-500 flex items-center justify-center text-white font-medium shadow-md overflow-hidden relative">
                    {user?.name?.[0] || user?.email?.[0] || 'U'}
                  </div>
                  <div className="text-right hidden md:block">
                    <p className="text-sm font-semibold text-gray-900 leading-tight">
                      {user?.name || user?.email || 'User'}
                    </p>
                    <p className="text-xs text-gray-500 capitalize">
                      {isAdmin ? 'Admin' : 'Customer'}
                    </p>
                  </div>
                  <ChevronDown className="w-4 h-4 text-gray-500" />
                </div>

                {profileOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-xl shadow-xl border border-gray-100 z-50">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="text-xs font-semibold text-gray-400 uppercase">Account</p>
                    </div>
                    <button
                      onClick={() => navigate('/profile')}
                      className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                    >
                      <User className="w-4 h-4" /> Profile
                    </button>
                    {isCustomer && (
                      <button
                        onClick={() => navigate('/my-bookings')}
                        className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                      >
                        <Ticket className="w-4 h-4" /> My Bookings
                      </button>
                    )}
                    {isAdmin && (
                      <button
                        onClick={() => navigate('/admin/dashboard')}
                        className="w-full text-left px-4 py-3 text-sm text-gray-700 hover:bg-gray-50 flex items-center gap-3"
                      >
                        <ShieldAlert className="w-4 h-4" /> Admin Dashboard
                      </button>
                    )}
                    <div className="border-t border-gray-100" />
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-3 text-sm text-red-600 hover:bg-red-50 flex items-center gap-3"
                    >
                      <LogOut className="w-4 h-4" /> Sign out
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center gap-3">
                <Button variant="outline" size="sm" onClick={() => navigate('/login')}>
                  <User className="w-4 h-4 mr-2" /> Sign in
                </Button>
                <Button size="sm" onClick={() => navigate('/register')}>
                  <UserPlus className="w-4 h-4 mr-2" /> Sign up
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function NavLink({ to, children }) {
  return (
    <Link
      to={to}
      className={({ isActive }) =>
        `px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
          isActive
            ? 'bg-blue-50 text-blue-600'
            : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
        }`
      }
    >
      {children}
    </Link>
  );
}