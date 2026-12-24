import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Train } from 'lucide-react';
import { bookingService } from '../../services/bookingService';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cancellingId, setCancellingId] = useState('');

  const loadBookings = async () => {
    const response = await bookingService.getMyBookings();
    setBookings(response.data.data?.bookings || response.data.bookings || response.data || []);
  };

  useEffect(() => {
    let active = true;
    bookingService
      .getMyBookings()
      .then((response) => {
        if (active) {
          setBookings(response.data.data?.bookings || response.data.bookings || response.data || []);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.response?.data?.message || 'Unable to load your bookings.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const cancelBooking = async (booking) => {
    if (!window.confirm(`Cancel booking ${booking.pnr}?`)) return;
    setCancellingId(booking._id);
    setError('');
    try {
      const response = await bookingService.cancelBooking(booking._id);
      const updated = response.data.data?.booking || response.data.booking;
      if (updated) {
        setBookings((current) =>
          current.map((item) => item._id === booking._id ? { ...item, ...updated } : item)
        );
      } else {
        await loadBookings();
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to cancel this booking.');
    } finally {
      setCancellingId('');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-gray-900">My Bookings</h1>
          <p className="mt-1 text-gray-600">View and manage your train reservations.</p>
        </div>
        <Link
          to="/search"
          className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500"
        >
          Book a train
        </Link>
      </div>

      {error && (
        <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">
          Loading bookings...
        </div>
      ) : bookings.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
          <Ticket className="mx-auto mb-3 h-10 w-10 text-gray-400" />
          <p className="font-semibold text-gray-900">No bookings yet</p>
          <p className="mt-1 text-sm text-gray-500">Search a train and confirm your first booking.</p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          {bookings.map((booking) => (
            <div
              key={booking._id || booking.id || booking.pnr}
              className="flex items-center justify-between border-b border-gray-100 p-5 last:border-b-0"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50">
                  <Train className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {booking.trainId?.trainName || 'Train'} #{booking.trainId?.trainNumber || ''}
                  </p>
                  <p className="text-sm text-gray-500">
                    {booking.fromStation || '—'} → {booking.toStation || '—'}
                  </p>
                  <p className="text-sm text-gray-500">
                    {booking.scheduleId?.journeyDate
                      ? new Date(booking.scheduleId.journeyDate).toLocaleDateString()
                      : 'Journey date unavailable'}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono font-bold text-gray-900">{booking.pnr || booking._id}</p>
                <p className="text-sm text-gray-500">{booking.bookingStatus || 'Unknown'}</p>
                {booking.bookingStatus !== 'Cancelled' && (
                  <button
                    type="button"
                    onClick={() => cancelBooking(booking)}
                    disabled={cancellingId === booking._id}
                    className="mt-2 text-sm font-semibold text-red-600 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {cancellingId === booking._id ? 'Cancelling...' : 'Cancel booking'}
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
