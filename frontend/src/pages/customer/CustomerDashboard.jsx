import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Search, Ticket, Train } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';

export default function CustomerDashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { myBookings, loadMyBookings, loading } = useBooking();
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    loadMyBookings().catch((err) => {
      setLoadError(err.response?.data?.message || 'Unable to load recent bookings.');
    });
  }, []);

  const confirmedCount = myBookings.filter((booking) => booking.status === 'Confirmed').length;
  const pendingCount = myBookings.filter((booking) => booking.status === 'RAC' || booking.status === 'WL').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <h1 className="text-3xl font-black text-gray-900">
            Welcome back, {user?.name || 'Traveler'}!
          </h1>
          <p className="mt-1 text-gray-600">Plan and manage your TRIPSTER journey.</p>
        </div>
        <button
          type="button"
          onClick={() => navigate('/search')}
          className="inline-flex items-center justify-center rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500"
        >
          <Search className="mr-2 h-4 w-4" /> Search trains
        </button>
      </div>

      {loadError && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {loadError}
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        {[
          { label: 'Total bookings', value: myBookings.length, icon: Ticket, color: 'bg-violet-100 text-violet-600' },
          { label: 'Confirmed', value: confirmedCount, icon: Train, color: 'bg-green-100 text-green-600' },
          { label: 'Pending', value: pendingCount, icon: Calendar, color: 'bg-amber-100 text-amber-600' },
        ].map((item) => (
          <div key={item.label} className="rounded-2xl border border-gray-200 bg-white p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{item.label}</p>
                <p className="mt-1 text-3xl font-black text-gray-900">{loading ? '—' : item.value}</p>
              </div>
              <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${item.color}`}>
                <item.icon className="h-5 w-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6">
        <h2 className="text-xl font-bold text-gray-900">Quick actions</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-3">
          <button type="button" onClick={() => navigate('/search')} className="rounded-xl border border-gray-200 p-5 text-left hover:border-blue-300 hover:bg-blue-50">
            <Search className="mb-3 h-5 w-5 text-blue-600" />
            <p className="font-bold text-gray-900">Search trains</p>
            <p className="mt-1 text-sm text-gray-500">Find trains and fares.</p>
          </button>
          <button type="button" onClick={() => navigate('/track-train')} className="rounded-xl border border-gray-200 p-5 text-left hover:border-blue-300 hover:bg-blue-50">
            <Train className="mb-3 h-5 w-5 text-blue-600" />
            <p className="font-bold text-gray-900">Track a train</p>
            <p className="mt-1 text-sm text-gray-500">Check PNR or train status.</p>
          </button>
          <button type="button" onClick={() => navigate('/my-bookings')} className="rounded-xl border border-gray-200 p-5 text-left hover:border-blue-300 hover:bg-blue-50">
            <Ticket className="mb-3 h-5 w-5 text-blue-600" />
            <p className="font-bold text-gray-900">View bookings</p>
            <p className="mt-1 text-sm text-gray-500">Review recent reservations.</p>
          </button>
        </div>
      </div>
    </div>
  );
}
