import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { createBooking } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const GENDER_OPTIONS = [
  { value: 'M', label: 'Male' },
  { value: 'F', label: 'Female' },
  { value: 'O', label: 'Other' },
];

const COACH_CATEGORIES = ['SL', 'AC', '3A', '2A', '1A'];

const Booking = () => {
  const [searchParams] = useSearchParams();
  const [passengers, setPassengers] = useState([
    { passengerName: '', age: '', gender: 'M' },
  ]);
  const [coachCategory, setCoachCategory] = useState(
    searchParams.get('coachCategory') || 'SL'
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [bookingResult, setBookingResult] = useState(null);
  const navigate = useNavigate();
  const { user, token } = useAuth();

  const scheduleId = searchParams.get('scheduleId') || '';
  const trainNumber = searchParams.get('trainNumber') || '';
  const trainName = searchParams.get('trainName') || '';
  const fromStation = searchParams.get('fromStation') || '';
  const toStation = searchParams.get('toStation') || '';
  const journeyDate = searchParams.get('journeyDate') || '';
  const departureTime = searchParams.get('departureTime') || '';
  const arrivalTime = searchParams.get('arrivalTime') || '';
  const distanceKm = parseFloat(searchParams.get('distanceKm') || '0');
  const reservationCharge = parseFloat(
    searchParams.get('reservationCharge') || '0'
  );
  const ratePerKm = parseFloat(searchParams.get('ratePerKm') || '0');

  const farePerPassenger =
    reservationCharge + ratePerKm * distanceKm;
  const totalFare = farePerPassenger * passengers.length;

  const generateIdempotencyKey = () =>
    `booking-${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;

  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  useEffect(() => {
    setCoachCategory(searchParams.get('coachCategory') || 'SL');
  }, [searchParams]);

  useEffect(() => {
    idempotencyKeyRef.current = generateIdempotencyKey();
  }, [scheduleId, fromStation, toStation, coachCategory]);

  const addPassenger = () => {
    setPassengers((prev) => [...prev, { passengerName: '', age: '', gender: 'M' }]);
  };

  const removePassenger = (index) => {
    setPassengers((prev) => prev.filter((_, i) => i !== index));
  };

  const updatePassenger = (index, field, value) => {
    setPassengers((prev) =>
      prev.map((p, i) => (i === index ? { ...p, [field]: value } : p))
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!user || !token) {
      setError('Authentication required. Please log in.');
      navigate('/login');
      return;
    }

    for (const p of passengers) {
      if (!p.passengerName || !p.age || !p.gender) {
        setError('Please fill in all passenger details');
        return;
      }
      if (parseInt(p.age, 10) < 0 || parseInt(p.age, 10) > 120) {
        setError('Age must be between 0 and 120');
        return;
      }
    }

    setLoading(true);
    try {
      const response = await createBooking(
        {
          scheduleId,
          fromStation,
          toStation,
          coachCategory,
          passengers: passengers.map((p) => ({
            passengerName: p.passengerName,
            age: parseInt(p.age, 10),
            gender: p.gender,
          })),
        },
        idempotencyKeyRef.current
      );
      setBookingResult(response.data);
      idempotencyKeyRef.current = generateIdempotencyKey();
    } catch (err) {
      setError(
        err.response?.data?.message ||
        err.message ||
        'Booking failed. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  if (!scheduleId) {
    return (
      <div className="max-w-4xl mx-auto py-10 text-center">
        <Card>
          <Card.Body className="p-12">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              Invalid Booking Request
            </h2>
            <p className="text-slate-600 mb-6">
              No journey details provided. Please search for a train first.
            </p>
            <Link to="/" className="Button-primary">
              <Button variant="primary">Return to Home</Button>
            </Link>
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (bookingResult) {
    const { booking, passengers: bookedPassengers, replayed } = bookingResult;
    return (
      <div className="max-w-4xl mx-auto py-10">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900">
            {replayed ? 'Booking Confirmed (Replayed)' : 'Booking Confirmed'}
          </h1>
          <Link to="/" className="text-sm text-blue-600 hover:text-blue-700">
            ← Return to Home
          </Link>
        </div>

        <Card className="border-green-200 bg-green-50">
          <Card.Body className="p-6">
            <div className="flex items-center gap-4 mb-6">
              <div className="w-12 h-12 rounded-full bg-green-600 flex items-center justify-center text-white">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  Booking Successful
                </h3>
                <p className="text-sm text-green-700">
                  Your booking has been confirmed.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
              <div>
                <h4 className="text-sm font-medium text-slate-500 uppercase mb-2">
                  PNR Number
                </h4>
                <p className="text-2xl font-bold text-slate-900">
                  {booking.pnr}
                </p>
              </div>
              <div>
                <h4 className="text-sm font-medium text-slate-500 uppercase mb-2">
                  Booking Status
                </h4>
                <p className="text-lg font-semibold text-green-700">
                  {booking.bookingStatus}
                </p>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <h4 className="text-sm font-medium text-slate-500 uppercase mb-2">
                Journey Details
              </h4>
              <div className="bg-white p-4 rounded border border-slate-200">
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Train</span>
                  <span className="text-sm font-medium text-slate-900">
                    {trainNumber} - {trainName}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">From</span>
                  <span className="text-sm font-medium text-slate-900">
                    {fromStation}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">To</span>
                  <span className="text-sm font-medium text-slate-900">
                    {toStation}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Departure</span>
                  <span className="text-sm font-medium text-slate-900">
                    {departureTime}
                  </span>
                </div>
                <div className="flex justify-between py-2 border-b border-slate-100">
                  <span className="text-sm text-slate-600">Arrival</span>
                  <span className="text-sm font-medium text-slate-900">
                    {arrivalTime}
                  </span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-sm text-slate-600">Journey Date</span>
                  <span className="text-sm font-medium text-slate-900">
                    {journeyDate}
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4 mb-6">
              <h4 className="text-sm font-medium text-slate-500 uppercase mb-2">
                Passengers
              </h4>
              <div className="space-y-3">
                {bookedPassengers.map((p, idx) => (
                  <div key={idx} className="bg-white p-3 rounded border border-slate-200">
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-slate-900">
                        {p.passengerName}
                      </span>
                      <span className="text-xs font-medium bg-green-100 text-green-700 px-2 py-0.5 rounded">
                        {p.reservationStatus}
                      </span>
                    </div>
                    <div className="flex gap-4 mt-1 text-sm text-slate-600">
                      <span>Age: {p.age}</span>
                      <span>Gender: {p.gender}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-blue-50 p-4 rounded border border-blue-200">
              <h4 className="text-sm font-medium text-slate-500 uppercase mb-2">
                Total Fare
              </h4>
              <p className="text-xl font-bold text-slate-900">
                ₹{booking.totalFare?.toFixed(2) || totalFare.toFixed(2)}
              </p>
            </div>

            <div className="mt-6 flex gap-3">
              <Link to="/" className="Button-primary">
                <Button variant="primary" className="px-6 py-2.5">
                  Book Another Ticket
                </Button>
              </Link>
            </div>
          </Card.Body>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Book Ticket</h1>
        <Link to="/" className="text-sm text-blue-600 hover:text-blue-700">
          ← Back to Home
        </Link>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded bg-red-50 text-red-700 text-sm border border-red-100">
          {error}
        </div>
      )}

      {!user && (
        <div className="mb-6 p-4 rounded bg-blue-50 text-blue-700 text-sm border border-blue-200">
          <p className="font-medium">Authentication required to book.</p>
          <p className="text-sm mt-2">
            Please{' '}
            <Link to="/login" className="font-medium underline">log in</Link>{' '}
            or{' '}
            <Link to="/register" className="font-medium underline">register</Link>{' '}
            to continue.
          </p>
        </div>
      )}

      <Card>
        <Card.Header className="bg-blue-50">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Journey Details
              </h2>
              <p className="text-sm text-slate-600">
                {fromStation} → {toStation} • {trainNumber} - {trainName}
              </p>
            </div>
            <div className="text-right">
              <span className="text-xs font-medium bg-green-100 text-green-700 px-2 py-0.5 rounded">
                Scheduled
              </span>
            </div>
          </div>
        </Card.Header>
        <Card.Body className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-sm font-medium text-slate-500 uppercase mb-3">
                Train &amp; Schedule
              </h3>
              <div className="bg-slate-50 p-4 rounded border border-slate-200 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Train Number</span>
                  <span className="text-sm font-medium text-slate-900">
                    {trainNumber}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Train Name</span>
                  <span className="text-sm font-medium text-slate-900">
                    {trainName}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">From</span>
                  <span className="text-sm font-medium text-slate-900">
                    {fromStation}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">To</span>
                  <span className="text-sm font-medium text-slate-900">
                    {toStation}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Departure</span>
                  <span className="text-sm font-medium text-slate-900">
                    {departureTime}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Arrival</span>
                  <span className="text-sm font-medium text-slate-900">
                    {arrivalTime}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-slate-600">Journey Date</span>
                  <span className="text-sm font-medium text-slate-900">
                    {journeyDate}
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-medium text-slate-500 uppercase mb-3">
                Coach Category
              </h3>
              <div className="space-y-3">
                <div className="flex items-center gap-3 p-3 rounded border border-slate-200 bg-white">
                  <span className="text-sm font-medium text-slate-700">Category</span>
                  <select
                    value={coachCategory}
                    onChange={(e) => setCoachCategory(e.target.value)}
                    className="text-sm rounded-md border border-slate-300 px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                  >
                    {COACH_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                  <span className="ml-auto text-sm font-semibold text-slate-900">
                    ₹{farePerPassenger.toFixed(2)} / passenger
                  </span>
                </div>
              </div>
            </div>
          </div>
          <div>
            <h3 className="text-sm font-medium text-slate-500 uppercase mb-3">
              Passenger Details
            </h3>
            <div className="space-y-4">
              {passengers.map((p, index) => (
                <Card key={index} className="border-slate-200">
                  <Card.Body className="p-4">
                    <div className="flex justify-between items-start mb-3">
                      <span className="text-sm font-medium text-slate-500">
                        Passenger {index + 1}
                      </span>
                      {passengers.length > 1 && (
                        <Button
                          variant="danger"
                          size="sm"
                          onClick={() => removePassenger(index)}
                          className="px-2 py-1"
                        >
                          Remove
                        </Button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Input
                          id={`passengerName-${index}`}
                          label="Full Name"
                          type="text"
                          placeholder="John Doe"
                          value={p.passengerName}
                          onChange={(e) =>
                            updatePassenger(index, 'passengerName', e.target.value)
                          }
                          required
                        />
                      </div>
                      <div>
                        <Input
                          id={`age-${index}`}
                          label="Age"
                          type="number"
                          placeholder="30"
                          value={p.age}
                          onChange={(e) =>
                            updatePassenger(index, 'age', e.target.value)
                          }
                          required
                          min="0"
                          max="120"
                        />
                      </div>
                      <div className="flex items-end">
                        <label className="text-sm font-medium text-slate-700 mb-1 block">
                          Gender
                        </label>
                        <select
                          value={p.gender}
                          onChange={(e) =>
                            updatePassenger(index, 'gender', e.target.value)
                          }
                          className="block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        >
                          {GENDER_OPTIONS.map((g) => (
                            <option key={g.value} value={g.value}>
                              {g.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                  </Card.Body>
                </Card>
              ))}
              <Button
                variant="outline"
                onClick={addPassenger}
                className="w-full md:w-auto"
              >
                + Add Another Passenger
              </Button>
            </div>
          </div>
          <div className="bg-slate-50 p-4 rounded border border-slate-200">
            <h3 className="text-sm font-medium text-slate-500 uppercase mb-3">
              Fare Summary
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Fare per Passenger</span>
                <span className="font-medium text-slate-900">
                  ₹{farePerPassenger.toFixed(2)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-slate-600">Number of Passengers</span>
                <span className="font-medium text-slate-900">
                  {passengers.length}
                </span>
              </div>
              <div className="flex justify-between text-sm font-semibold border-t border-slate-200 pt-2">
                <span className="text-slate-900">Total Fare</span>
                <span className="text-slate-900">₹{totalFare.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            onClick={handleSubmit}
            className="w-full py-3 text-lg"
            disabled={loading || !user}
          >
            {loading ? 'Processing Booking...' : 'Confirm Booking'}
          </Button>

          {!user && (
            <p className="text-sm text-center text-slate-500 mt-4">
              Please log in to complete your booking.
            </p>
          )}
        </Card.Body>
      </Card>
    </div>
  );
};

export default Booking;