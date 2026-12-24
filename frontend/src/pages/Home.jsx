import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../components/ui/Card';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

const Home = () => {
  const navigate = useNavigate();
  const [search, setSearch] = useState({
    fromStation: '',
    toStation: '',
    journeyDate: '',
    coachCategory: 'SL',
  });

  const COACH_CATEGORIES = ['SL', 'AC', '3A', '2A', '1A'];

  const handleSearch = (e) => {
    e.preventDefault();
    if (!search.fromStation || !search.toStation || !search.journeyDate) {
      alert('Please fill in all required fields');
      return;
    }
    const params = new URLSearchParams({
      from: search.fromStation,
      to: search.toStation,
      date: search.journeyDate,
      coach: search.coachCategory,
    });
    navigate(`/train-search-results?${params.toString()}`);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">Welcome to RailReserve</h1>
          <p className="mt-2 text-slate-600">
            Plan your train journey with confidence. Search trains, check seat availability, and book tickets in minutes.
          </p>
        </div>
        <div className="flex gap-3">
          <Link to="/train-search" className="Button-primary">
            <Button variant="primary" className="px-6 py-2.5 text-base">
              Search Trains
            </Button>
          </Link>
        </div>
      </div>

      <Card className="max-w-2xl mx-auto">
        <Card.Header className="bg-blue-50">
          <h2 className="text-lg font-semibold text-slate-900">Train Search</h2>
        </Card.Header>
        <Card.Body>
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  From Station
                </label>
                <Input
                  id="fromStation"
                  type="text"
                  placeholder="e.g., A"
                  value={search.fromStation}
                  onChange={(e) => setSearch({ ...search, fromStation: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  To Station
                </label>
                <Input
                  id="toStation"
                  type="text"
                  placeholder="e.g., C"
                  value={search.toStation}
                  onChange={(e) => setSearch({ ...search, toStation: e.target.value })}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Journey Date
                </label>
                <Input
                  id="journeyDate"
                  type="date"
                  value={search.journeyDate}
                  onChange={(e) => setSearch({ ...search, journeyDate: e.target.value })}
                  required
                />
              </div>
              <div className="flex items-end">
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  Coach Category
                </label>
                <select
                  className="block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={search.coachCategory}
                  onChange={(e) => setSearch({ ...search, coachCategory: e.target.value })}
                >
                  {COACH_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <Button
              type="submit"
              variant="primary"
              className="w-full md:w-auto px-6 py-2.5"
            >
              Search Trains
            </Button>
          </form>
        </Card.Body>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="p-6 text-center">
          <div className="w-10 h-10 rounded bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h14M5 12a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2M5 12a2 2 0 00-2 2v4a2 2 0 002 2h14a2 2 0 002-2v-4a2 2 0 00-2-2M2 12a2 2 0 012-2h1a2 2 0 002 2v3a2 2 0 01-2 2H4a2 2 0 01-2-2v-3a2 2 0 002-2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Search Trains</h3>
          <p className="text-sm text-slate-600">Find trains by station, date, and coach category.</p>
        </Card>
        <Card className="p-6 text-center">
          <div className="w-10 h-10 rounded bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Book Tickets</h3>
          <p className="text-sm text-slate-600">Secure booking with seat allocation across journey segments.</p>
          <Link to="/login" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">
            Login to book
          </Link>
        </Card>
        <Card className="p-6 text-center">
          <div className="w-10 h-10 rounded bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">My Bookings</h3>
          <p className="text-sm text-slate-600">View and manage your reservations.</p>
          <Link to="/login" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">
            Login to view
          </Link>
        </Card>
      </div>
    </div>
  );
};

export default Home;