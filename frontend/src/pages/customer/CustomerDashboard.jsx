import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { Button } from '../../components/Button';
import { Badge } from '../../components/Badge';
import {
  Train,
  Ticket,
  User,
  Clock,
  RotateCcw,
  Search,
  Calendar,
} from 'lucide-react';

export default function CustomerDashboard() {
  const { user, isCustomer } = useAuth();
  const { myBookings, loadMyBookings, loading } = useBooking();
  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-gray-900">
            Welcome back, {user?.name || 'Traveler'}!
          </h1>
          <p className="text-gray-600 mt-1">
            Here's what's happening with your TRIPSTER journey
          </p>
        </div>
        <div className="flex gap-3">
          <Button variant="outline" onClick={() => loadMyBookings()}>
            <RotateCcw className="w-4 h-4 mr-2" /> Refresh
          </Button>
          <Button variant="primary" onClick={() => navigate('/search')}>
            <Search className="w-4 h-4 mr-2" /> Search Trains
          </Button>
        </div>
      </div>
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
      {/* Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <StatCard
          title="Upcoming Trips"
          value={upcomingCount}
          icon={<Train className="w-5 h-5" />}
          color="bg-blue-500"
        />
        <StatCard
          title="Total Bookings"
          value={bookings.length}
          icon={<Ticket className="w-5 h-5" />}
          color="bg-violet-500"
        />
        <StatCard
          title="Confirmed"
          value={bookings.filter((b) => b.status === 'Confirmed').length}
          icon={<Badge variant="confirmed">OK</Badge>}
          color="bg-green-500"
        />
        <StatCard
          title="Pending"
          value={bookings.filter((b) => b.status === 'WL' || b.status === 'RAC').length}
          icon={<Clock className="w-5 h-5" />}
          color="bg-amber-500"
        />
      </div>

      {/* Quick Search */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-8">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6 mb-8">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Quick Train Search</h2>
            <p className="text-gray-600 mt-1">Find your next journey</p>
          </div>
          <Button variant="primary" onClick={() => navigate('/search')}>
            <Calendar className="w-4 h-4 mr-2" /> Advanced Search
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="From station"
              className="w-full px-4 py-3 rounded-xl pl-10 border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <input
              type="text"
              placeholder="To station"
              className="w-full px-4 py-3 rounded-xl pl-10 border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
          <div className="relative">
            <Calendar className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <input
              type="date"
              className="w-full px-4 py-3 rounded-xl pl-10 border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
            />
          </div>
        </div>
        <div className="mt-6 text-right">
          <Button variant="outline" size="sm" onClick={() => navigate('/search')}>
            Search trains
          </Button>
        </div>
      </div>

      {/* Recent Bookings */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Ticket className="w-5 h-5" /> Recent Bookings
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading || bookings.length === 0 ? (
            <div className="p-8 text-center text-gray-500">
              <p>No bookings yet.</p>
              <Button variant="outline" onClick={() => navigate('/search')} className="mt-4">
                Book your first train
              </Button>
            </div>
          ) : (
            <div className="divide-y divide-gray-100">
              {recentBookings.map((booking) => (
                <div key={booking._id || booking.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                      <Train className="w-6 h-6 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-gray-900">
                        {booking.train_name || 'Train'} #{booking.train_no || ''}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {booking.source} → {booking.destination}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-semibold text-gray-900">
                      {booking.pnr || booking._id}
                    </div>
                    <Badge
                      variant={
                        booking.status === 'Confirmed'
                          ? 'confirmed'
                          : booking.status === 'RAC'
                          ? 'rac'
                          : booking.status === 'WL'
                          ? 'waitlist'
                          : 'cancelled'
                      }
                    >
                      {booking.status}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon, color }) {
  return (
    <Card>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-2xl font-bold text-gray-900 mt-1">{value}</p>
        </div>
        <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${color} text-white`}>
          {icon}
        </div>
      </div>
    </Card>
  );
}

  useEffect(() => {
    loadMyBookings().then((data) => setBookings(data.bookings || data || []));
  }, [loadMyBookings]);

  const recentBookings = bookings.slice(0, 3);
  const upcomingCount = bookings.filter(
    (b) => b.status === 'Confirmed' || b.status === 'RAC' || b.status === 'WL'
  ).length;