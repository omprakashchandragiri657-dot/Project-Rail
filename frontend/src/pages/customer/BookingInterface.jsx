import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, CheckCircle2, ChevronRight, Ticket, Train, User } from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { trainService } from '../../services/trainService';

const emptyPassenger = () => ({
  fullName: '',
  age: 30,
  gender: 'male',
});

export default function BookingInterface() {
  const { trainId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [stage, setStage] = useState('selection');
  const [train, setTrain] = useState(null);
  const [selectedClass, setSelectedClass] = useState('');
  const [journeyDate, setJourneyDate] = useState(location.state?.journeyDate || '');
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
        const loadedTrain = response.data.data?.train || response.data.train || response.data;
        if (active) {
          setTrain(loadedTrain);
          const firstCategory = loadedTrain.coachCategories?.[0]?.name;
          if (firstCategory) setSelectedClass(firstCategory);
        }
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

  const coachCategories = train?.coachCategories || [];
  const selectedCategory =
    coachCategories.find((category) => category.name === selectedClass) ||
    coachCategories[0];
  const canContinue = Boolean(location.state?.scheduleId && selectedCategory);
  const fromStop = train?.stops?.find(
    (stop) => stop.stationCode === location.state?.fromStation
  );
  const toStop = train?.stops?.find(
    (stop) => stop.stationCode === location.state?.toStation
  );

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
      if (!location.state?.scheduleId) {
        setError('This train has no active schedule. Search again and select an available train.');
        setLoading(false);
        return;
      }
      const idempotencyKey = crypto.randomUUID();
      const response = await bookingService.createBooking({
        scheduleId: location.state.scheduleId,
        fromStation: location.state.fromStation,
        toStation: location.state.toStation,
        coachCategory: selectedClass,
        passengers: passengers.map((passenger) => ({
          passengerName: passenger.fullName,
          age: Number(passenger.age),
          gender: passenger.gender === 'female' ? 'F' : passenger.gender === 'other' ? 'O' : 'M',
        })),
      }, idempotencyKey);
      const booking = response.data.data?.booking || response.data.booking || response.data;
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
                    {train?.trainName || 'Select a train'} {train?.trainNumber ? `#${train.trainNumber}` : ''}
                  </h2>
                  <p className="mt-2 text-sm text-gray-600">
                    {fromStop?.stationCode || 'From'} → {toStop?.stationCode || 'To'}
                  </p>
                  {!location.state?.scheduleId && (
                    <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                      Route Only — No Schedule Yet. Booking is unavailable for this train and date.
                    </p>
                  )}
                  {location.state?.scheduleId && coachCategories.length === 0 && (
                    <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
                      Verified coach, fare, and seat inventory data is not configured. Booking is unavailable.
                    </p>
                  )}

                  {coachCategories.length > 0 && <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {coachCategories.map((category) => (
                      <button
                        key={category.name}
                        type="button"
                        onClick={() => setSelectedClass(category.name)}
                        className={`flex items-center gap-3 p-4 rounded-xl border-2 text-left ${
                          selectedClass === category.name
                            ? 'bg-blue-50 border-blue-500'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <Ticket className="w-6 h-6 text-blue-600" />
                        <span>
                          <span className="block font-semibold text-gray-900">{category.name}</span>
                          <span className="block text-sm text-gray-500">{category.seatCount} configured seats</span>
                        </span>
                      </button>
                    ))}
                  </div>}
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
                  <p className="text-sm text-gray-600">
                    {selectedCategory
                      ? 'Fare is calculated by the server using stored coach rates and route distance.'
                      : 'Fare is unavailable until verified coach data is configured.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setStage('passengers')}
                    disabled={!canContinue}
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
                    {loading ? 'Booking...' : 'Confirm booking'}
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
