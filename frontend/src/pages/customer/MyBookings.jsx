import React from 'react';
import { Link } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';

const MyBookings = () => {
  return (
    <div className="max-w-4xl mx-auto py-6">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Customer Dashboard</h1>
        <Link to="/" className="text-sm text-blue-600 hover:text-blue-700">
          ← Back to Home
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <Card className="p-6 text-center">
          <div className="w-10 h-10 rounded bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Search Trains</h3>
          <p className="text-sm text-slate-600">Find trains by station, date, and coach category.</p>
          <Link to="/train-search" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">
            Start Search
          </Link>
        </Card>
        <Card className="p-6 text-center">
          <div className="w-10 h-10 rounded bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6V4m0 2a2 2 0 100 4m0-4a2 2 0 110 4m-6 8a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4m6 6v10m6-2a2 2 0 100-4m0 4a2 2 0 110-4m0 4v2m0-6V4" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Book a Ticket</h3>
          <p className="text-sm text-slate-600">Secure booking with seat allocation across journey segments.</p>
          <Link to="/train-search" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">
            Book Now
          </Link>
        </Card>
        <Card className="p-6 text-center">
          <div className="w-10 h-10 rounded bg-blue-100 flex items-center justify-center mx-auto mb-4 text-blue-600">
            <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.335-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-6c0-.71.097-1.409.261-2.028M12 12a2 2 0 11-4 0 2 2 0 014 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">Account</h3>
          <p className="text-sm text-slate-600">Manage your account and view your profile.</p>
          <Link to="/" className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-700">
            Home
          </Link>
        </Card>
      </div>

      <Card>
        <Card.Body className="p-8">
          <h2 className="text-lg font-semibold text-slate-900 mb-4">Welcome</h2>
          <p className="text-slate-600 mb-4">
            Thank you for using RailReserve. Use the quick actions above to search for trains,
            book tickets, and manage your journeys. Booking history and PNR lookup features
            require corresponding backend endpoints which are planned for future releases.
          </p>
        </Card.Body>
      </Card>
    </div>
  );
};

export default MyBookings;