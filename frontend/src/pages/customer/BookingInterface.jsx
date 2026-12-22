import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { bookingSchema } from '../../utils/validation';
import { bookingService } from '../../services/bookingService';
import { trainService } from '../../services/trainService';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { Badge } from '../../components/Badge';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import {
  Train,
  Ticket,
  UserPlus,
  User,
  RupeeIcon,
  Clock,
  AlertCircle,
  CheckCircle2,
  ChevronRight,
} from 'lucide-react';

const COACH_CATEGORIES = [
  { value: 'sleeper', label: 'Sleeper Class', baseFare: 300 },
  { value: 'ac3', label: 'AC 3-Tier', baseFare: 800 },
  { value: 'ac2', label: 'AC 2-Tier', baseFare: 1200 },
  { value: 'ac1', label: 'AC 1-Tier', baseFare: 2000 },
];

export default function BookingInterface() {
  const { trainId } = useParams();
  const navigate = useNavigate();
  const [stage, setStage] = useState('selection');
  const [train, setTrain] = useState(null);
  const [selectedClass, setSelectedClass] = useState('sleeper');
  const [passengerCount, setPassengerCount] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(bookingSchema),
    defaultValues: {
      trainId: trainId || '',
      class: 'sleeper',
      journeyDate: '',
      passengers: [{ fullName: '', age: 30, gender: 'male', berthPreference: '' }],
    },
  });

  const passengers = watch('passengers');
  const selectedCategory = COACH_CATEGORIES.find((c) => c.value === selectedClass);
  const totalFare = selectedCategory ? selectedCategory.baseFare * passengerCount : 0;

  useEffect(() => {
    if (trainId) {
      fetchTrain(trainId);
    }
  if (stage === 'success') {
    return (
      <div className="max-w-md mx-auto py-12">
        <Card>
          <div className="text-center p-8">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8 text-green-600" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Booking Confirmed!</h2>
            <p className="text-gray-600 mb-6">
              Your seat has been booked successfully.
            </p>
            <div className="bg-blue-50 p-4 rounded-xl border border-blue-100 mb-6">
              <p className="text-sm text-blue-700 font-medium mb-1">PNR Number</p>
              <p className="text-xl font-mono font-bold text-blue-900">{train?.pnr || 'PNR-1234567890'}</p>
            </div>
            <Button variant="primary" onClick={() => navigate('/my-bookings')} className="w-full">
              View My Bookings
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center gap-2 text-sm text-gray-500 uppercase tracking-widest mb-2">
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm">
          {error}
        </div>
      )}

      {stage === 'selection' && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Train className="w-5 h-5" /> Select Train &amp; Coach
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-gray-50 rounded-xl p-6 border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-2">
                {train?.train_name || 'Selected Train'} #{train?.train_no || ''}
              </h3>
              <p className="text-gray-600 text-sm mb-4">
                {train?.source || '—'} → {train?.destination || '—'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {COACH_CATEGORIES.map((cat) => (
                  <button
                    key={cat.value}
                    onClick={() => setSelectedClass(cat.value)}
                    className={`flex flex-col items-center p-4 rounded-xl border-2 transition-all ${
                      selectedClass === cat.value
                        ? 'bg-blue-50 border-blue-500 text-blue-600'
                        : 'border-gray-200 hover:border-gray-300 text-gray-600'
                    }`}
                  >
                    <Ticket className="w-6 h-6 mb-2" />
                    <span className="font-semibold">{cat.label}</span>
                    <span className="text-sm text-gray-500 mt-1">₹{cat.baseFare}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Number of Passengers
                </label>
                <div className="flex items-center gap-4">
                  <button
                    onClick={() => setPassengerCount((c) => Math.max(1, c - 1))}
                    disabled={passengerCount <= 1}
                    className="px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    −
                  </button>
                  <span className="font-semibold text-gray-900">{passengerCount}</span>
                  <button
                    onClick={() => setPassengerCount((c) => c + 1)}
                    className="px-3 py-2 rounded-lg border border-gray-300 hover:bg-gray-50"
                  >
                    +
                  </button>
                </div>
              </div>
              <p className="text-lg font-bold text-gray-900">
                Total: ₹{totalFare}
              </p>
            </div>

            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => setStage('passengers')}
              disabled={!train}
            >
              Continue to Passenger Details
              <ChevronRight className="w-4 h-4 ml-2" />
            </Button>
          </CardContent>
        </Card>
      )}
        <span className="w-2 h-2 rounded-full bg-blue-500 mr-2" />
        {stage === 'selection' && <span>Step 1: Train &amp; Coach Selection</span>}
        {stage === 'passengers' && <span>Step 2: Passenger Details</span>}
        {stage === 'confirmation' && <span>Step 3: Booking Confirmation</span>}
      </div>
  }, [trainId]);

  const fetchTrain = async (id) => {
    try {
      const res = await trainService.getTrainDetails(id);
      setTrain(res.data.train || res.data);
    } catch (err) {
      setError('Failed to load train details');
    }
  };

  const addPassenger = () => {
    setPassengerCount((c) => c + 1);
  };

  const removePassenger = (idx) => {
    if (passengerCount > 1) {
      setPassengerCount(passengerCount - 1);
    }
  };

  const onSubmit = async (data) => {
    setError(null);
    setIsLoading(true);
    try {
      const res = await bookingService.createBooking(data);
      setStage('confirmation');
    } catch (err) {
      setError(err.response?.data?.message || 'Booking failed');
    } finally {
      setIsLoading(false);
    }
  };