import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronRight, Ticket, Train, User } from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { trainService } from '../../services/trainService';

const COACH_CATEGORIES = [
  { value: 'sleeper', label: 'Sleeper Class', baseFare: 300 },
  { value: 'ac3', label: 'AC 3-Tier', baseFare: 800 },
  { value: 'ac2', label: 'AC 2-Tier', baseFare: 1200 },
  { value: 'ac1', label: 'AC 1-Tier', baseFare: 2000 },
];

const emptyPassenger = () => ({
  fullName: '',
  age: 30,
  gender: 'male',
  berthPreference: '',
});

export default function BookingInterface() {
  const { trainId } = useParams();
  const navigate = useNavigate();
  const [stage, setStage] = useState('selection');
  const [train, setTrain] = useState(null);
  const [selectedClass, setSelectedClass] = useState('sleeper');
  const [journeyDate, setJourneyDate] = useState('');
  const [passengers, setPassengers] = useState([emptyPassenger()]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [pnr, setPnr] = useState('');

  useEffect(() => {
    if (!trainId) return;

    let active = true;
    const fetchTrain = async () => {
      setLoading(true);
      setError('');
      try {
        const response = await trainService.getTrainDetails(trainId);
        if (active) setTrain(response.data.train || response.data);
      } catch (err) {
        if (active) {
          setError(err.response?.data?.message || 'Failed to load train details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchTrain();
    return () => {
      active = false;
    };
  }, [trainId]);

  const selectedCategory =
    COACH_CATEGORIES.find((category) => category.value === selectedClass) ||
    COACH_CATEGORIES[0];
  const totalFare = selectedCategory.baseFare * passengers.length;

  const setPassengerCount = (count) => {
    setPassengers((current) => {
      if (count > current.length) {
        return [
          ...current,
          ...Array.from({ length: count - current.length }, emptyPassenger),
        ];
      }
      return current.slice(0, count);
    });
  };

  const updatePassenger = (index, field, value) => {
    setPassengers((current) =>
      current.map((passenger, passengerIndex) =>
        passengerIndex === index ? { ...passenger, [field]: value } : passenger
      )
    );
  };

  const validatePassengers = () =>
    passengers.every(
      (passenger) =>
        passenger.fullName.trim().length >= 2 &&
        Number(passenger.age) >= 1 &&
        Number(passenger.age) <= 120
    );

  const submitBooking = async () => {
    if (!trainId) {
      setError('Please select a train before booking.');
      return;
    }
    if (!journeyDate) {
      setError('Please select a journey date.');
      return;
    }
    if (!validatePassengers()) {
      setError('Enter a valid name and age for every passenger.');
      return;
    }

    setLoading(true);
    setError('');
    try {
      const response = await bookingService.createBooking({
        trainId,
        class: selectedClass,
        journeyDate,
        passengers,
      });
      const booking = response.data.booking || response.data;
      setPnr(booking?.pnr || booking?._id || 'Confirmed');
      setStage('confirmation');
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  if (stage === 'confirmation') {
    return (
      <div className="min-h-screen bg-gray-50 px-4 py-12">
        <div className="max-w-md mx-auto bg-white rounded-2xl border border-gray-200 shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle2 className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h1>
          <p className="text-gray-600 mb-6">Your seat has been booked successfully.</p>
          <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
            <p className="text-sm text-blue-700 font-medium mb-1">PNR Number</p>
            <p className="text-xl font-mono font-bold text-blue-900">{pnr}</p>
          </div>
          <button
            type="button"
            onClick={() => navigate('/my-bookings')}
            className="w-full px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold"
          >
            View My Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-10">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold tracking-widest text-blue-600 uppercase">
              TRIPSTER Booking
            </p>
            <h1 className="mt-1 text-3xl font-black text-gray-900">Complete your booking</h1>
          </div>
          <Link to="/" className="text-sm font-semibold text-blue-600 hover:text-blue-500">
            Back to home
          </Link>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {loading && stage === 'selection' ? (
          <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500">
            Loading train details...
          </div>
        ) : (
          <>
            {stage === 'selection' && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 space-y-6">
                <div className="rounded-xl border border-gray-100 bg-gray-50 p-5">
                  <h2 className="flex items-center gap-2 font-bold text-gray-900">
                    <Train className="w-5 h-5 text-blue-600" />
                    {train?.train_name || 'Select a train'} {train?.train_no ? `#${train.train_no}` : ''}
                  </h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {train?.source || 'Source'} → {train?.destination || 'Destination'}
                  </p>

                  <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {COACH_CATEGORIES.map((category) => (
                      <button
                        key={category.value}
                        type="button"
                        onClick={() => setSelectedClass(category.value)}
                        className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left ${
                          selectedClass === category.value
                            ? 'bg-blue-50 border-blue-500'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Ticket className="w-6 h-6 text-blue-600" />
                        <span>
                          <span className="block font-semibold text-gray-900">{category.label}</span>
                          <span className="block text-sm text-gray-500">₹{category.baseFare} per passenger</span>
                        </span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Journey date</label>
                    <input
                      type="date"
                      value={journeyDate}
                      min={new Date().toISOString().slice(0, 10)}
                      onChange={(event) => setJourneyDate(event.target.value)}
                      className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Passengers</label>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        disabled={passengers.length <= 1}
                        onClick={() => setPassengerCount(passengers.length - 1)}
                        className="px-4 py-3 rounded-xl border border-gray-300 disabled:opacity-50"
                      >
                        −
                      </button>
                      <span className="min-w-8 text-center font-bold">{passengers.length}</span>
                      <button
                        type="button"
                        disabled={passengers.length >= 6}
                        onClick={() => setPassengerCount(passengers.length + 1)}
                        className="px-4 py-3 rounded-xl border border-gray-300 disabled:opacity-50"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-lg font-bold text-gray-900">Total: ₹{totalFare}</p>
                  <button
                    type="button"
                    onClick={() => setStage('passengers')}
                    disabled={!trainId}
                    className="inline-flex items-center px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold disabled:opacity-60"
                  >
                    Continue <ChevronRight className="w-4 h-4 ml-1" />
                  </button>
                </div>
              </section>
            )}

            {stage === 'passengers' && (
              <section className="rounded-2xl border border-gray-200 bg-white p-6 space-y-5">
                <h2 className="flex items-center gap-2 text-xl font-bold text-gray-900">
                  <User className="w-5 h-5 text-blue-600" /> Passenger details
                </h2>

                {passengers.map((passenger, index) => (
                  <div key={index} className="rounded-xl border border-gray-200 p-4 space-y-4">
                    <p className="font-semibold text-gray-900">Passenger {index + 1}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Full name</label>
                        <input
                          value={passenger.fullName}
                          onChange={(event) => updatePassenger(index, 'fullName', event.target.value)}
                          placeholder="Enter full name"
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Age</label>
                        <input
                          type="number"
                          min="1"
                          max="120"
                          value={passenger.age}
                          onChange={(event) =>
                            updatePassenger(index, 'age', Number(event.target.value))
                          }
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Gender</label>
                        <select
                          value={passenger.gender}
                          onChange={(event) => updatePassenger(index, 'gender', event.target.value)}
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 bg-white outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="male">Male</option>
                          <option value="female">Female</option>
                          <option value="other">Other</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-1">Berth preference</label>
                        <select
                          value={passenger.berthPreference}
                          onChange={(event) =>
                            updatePassenger(index, 'berthPreference', event.target.value)
                          }
                          className="w-full px-4 py-3 rounded-xl border border-gray-300 bg-white outline-none focus:ring-2 focus:ring-blue-500"
                        >
                          <option value="">No preference</option>
                          <option value="lower">Lower</option>
                          <option value="middle">Middle</option>
                          <option value="upper">Upper</option>
                          <option value="side_lower">Side lower</option>
                          <option value="side_upper">Side upper</option>
                        </select>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="flex items-center justify-between border-t border-gray-100 pt-5">
                  <button
                    type="button"
                    onClick={() => setStage('selection')}
                    className="px-5 py-3 rounded-xl border border-gray-300 text-gray-700 font-semibold"
                  >
                    Back
                  </button>
                  <button
                    type="button"
                    onClick={submitBooking}
                    disabled={loading}
                    className="px-6 py-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-black font-bold disabled:opacity-60"
                  >
                    {loading ? 'Booking...' : `Confirm booking · ₹${totalFare}`}
                  </button>
                </div>
              </section>
            )}
          </>
        )}
      </div>
    </div>
  );
}
