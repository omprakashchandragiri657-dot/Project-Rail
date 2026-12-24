import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useBooking } from '../../context/BookingContext';

export default function BookTrain() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { searchResults, loading, error, searchTrains, booking, bookTrain, clearSearch, clearBooking } = useBooking();
  const [search, setSearch] = useState({ from: '', to: '', date: '', class: 'sleeper' });

  const handleSearch = (e) => {
    e.preventDefault();
    searchTrains(search);
  };

  return (
    <div className="min-h-screen bg-[#0b1021] text-white font-sans py-12 px-4">
      <Link to="/" className="mb-8 inline-flex items-center gap-2 text-amber-400 hover:text-amber-300 transition-colors">
        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
        </svg>
        <span className="font-bold text-xl tracking-tight">Back to TRIPSTER</span>
      </Link>

      <div className="max-w-2xl mx-auto">
        <div className="bg-[#141823] rounded-2xl p-8 border border-[#2d3440]/50 shadow-[0_20_50px_rgba(0,0,0,0.4)]">
          <h2 className="text-3xl font-black mb-1 text-white tracking-tight">Book Train</h2>
          <p className="text-gray-400 mb-6">Search trains and book your seat.</p>

          {!isAuthenticated && (
            <div className="mb-6 p-4 rounded-lg bg-blue-900/20 border border-blue-500/30 text-blue-300 text-sm">
              Please <Link to="/login" className="text-blue-400 hover:underline font-semibold">log in</Link> to book a train.
            </div>
          )}

          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid md:grid-cols-4 gap-4">
              <div className="relative">
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">From</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded-lg bg-[#0b1021] border border-[#374151] text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  placeholder="Source station"
                  value={search.from}
                  onChange={(e) => setSearch({ ...search, from: e.target.value })}
                />
              </div>
              <div className="relative">
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">To</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 rounded-lg bg-[#0b1021] border border-[#374151] text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  placeholder="Destination station"
                  value={search.to}
                  onChange={(e) => setSearch({ ...search, to: e.target.value })}
                />
              </div>
              <div className="relative">
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">Date</label>
                <input
                  type="date"
                  className="w-full px-4 py-3 rounded-lg bg-[#0b1021] border border-[#374151] text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                  value={search.date}
                  onChange={(e) => setSearch({ ...search, date: e.target.value })}
                />
              </div>
              <div className="relative flex items-end">
                <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">Class</label>
                <select
                  className="w-full px-4 py-3 rounded-lg bg-[#0b1021] border border-[#374151] text-white focus:outline-none focus:border-amber-500"
                  value={search.class}
                  onChange={(e) => setSearch({ ...search, class: e.target.value })}
                >
                  <option value="sleeper">Sleeper</option>
                  <option value="ac3">AC 3-Tier</option>
                  <option value="ac2">AC 2-Tier</option>
                  <option value="ac1">AC 1-Tier</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !isAuthenticated}
              className="w-full py-4 bg-blue-600 hover:bg-blue-500 text-white font-bold text-lg rounded-lg shadow-[0_0_25px_rgba(37,99,235,0.4)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {loading ? 'Searching...' : 'Search Trains'}
            </button>

            {error && (
              <div className="p-3 rounded-lg bg-red-900/20 border border-red-500/30 text-red-400 text-sm">
                {error}
              </div>
            )}
          </form>

          {searchResults.length > 0 && (
            <div className="mt-8">
              <h3 className="text-xl font-bold mb-4 text-white">Available Trains</h3>
              <div className="space-y-3">
                {searchResults.map((train, idx) => (
                  <div key={idx} className="p-4 rounded-xl border border-[#2d3440]/40 bg-[#121621] flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xl font-bold text-white">{train.train_no || '—'}</span>
                        <span className="text-sm text-gray-400 bg-[#1a1f2b] px-2 py-0.5 rounded">{train.train_name || ''}</span>
                      </div>
                      <div className="mt-2 text-sm text-gray-400">
                        {train.source || '—'} → {train.destination || '—'} &nbsp;|&nbsp; {train.departure || '—'}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-gray-300 text-sm">₹{train.fare || '—'}</div>
                      {isAuthenticated ? (
                        <button
                          onClick={() => bookTrain({ train_id: train._id || train.id, class: search.class })}
                          disabled={loading}
                          className="mt-2 md:mt-0 px-4 py-2 bg-amber-500 hover:bg-amber-400 text-black font-bold rounded-lg text-sm transition-all disabled:opacity-60"
                        >
                          Book Now
                        </button>
                      ) : (
                        <button className="mt-2 md:mt-0 px-4 py-2 bg-[#374151] hover:bg-[#4b5563] text-white font-bold rounded-lg text-sm transition-all disabled:cursor-not-allowed" disabled>
                          Log in to book
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {booking && (
            <div className="mt-8 p-6 rounded-xl border border-green-500/30 bg-green-900/20">
              <h3 className="text-xl font-bold text-green-400 mb-2">Booking Confirmed!</h3>
              <p className="text-gray-300 mb-2">PNR: <span className="text-white font-mono font-bold">{booking.pnr || booking._id}</span></p>
              <p className="text-sm text-gray-400">Your seat has been booked. You can track it in Track Train.</p>
              <button
                onClick={clearBooking}
                className="mt-4 text-sm text-amber-400 hover:text-amber-300 underline"
              >
                Book another train
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
