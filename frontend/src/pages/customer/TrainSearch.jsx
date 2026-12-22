import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { trainSearchSchema } from '../../utils/validation';
import { trainService } from '../../services/trainService';
import { Button } from '../../components/Button';
import { Input } from '../../components/Input';
import { Badge } from '../../components/Badge';
import { Card } from '../../components/Card';
import { LoadingSpinner } from '../../components/LoadingSpinner';
import {
  Search,
  Train,
  Calendar,
  Filter,
  Clock,
  Ticket,
  ChevronRight,
} from 'lucide-react';

const CLASSES = [
  { value: 'sleeper', label: 'Sleeper' },
  { value: 'ac3', label: 'AC 3-Tier' },
  { value: 'ac2', label: 'AC 2-Tier' },
  { value: 'ac1', label: 'AC 1-Tier' },
];

const STATIONS = [
  { code: 'NDLS', name: 'New Delhi' },
  { code: 'HWH', name: 'Howrah Junction' },
  { code: 'MAS', name: 'Chennai Central' },
  { code: 'BDHS', name: 'Bandra Terminus' },
  { code: 'SBC', name: 'Bangalore City' },
  { code: 'CBE', name: 'Coimbatore' },
];

export default function TrainSearch() {
  const navigate = useNavigate();
  const [searching, setSearching] = useState(false);
  const [results, setResults] = useState([]);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({ class: '', status: '' });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(trainSearchSchema),
    defaultValues: {
      fromStation: '',
      toStation: '',
      journeyDate: '',
      class: 'sleeper',
    },
  });

  const fromStation = watch('fromStation');
  const toStation = watch('toStation');
  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
        <div>
          <h1 className="text-3xl font-black text-gray-900">Train Search</h1>
          <p className="text-gray-600 mt-1">
            Find trains between any two stations
          </p>
        </div>
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          <Train className="w-4 h-4 mr-2" /> Back to Dashboard
        </Button>
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Search Form */}
      <Card>
        <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <Input
                id="fromStation"
                label="Boarding Station"
                placeholder="Select boarding station"
                {...register('fromStation')}
                error={errors.fromStation?.message}
              />
              {fromStation && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto">
                  {STATIONS.filter((s) =>
                    s.name.toLowerCase().includes(fromStation.toLowerCase())
                  ).map((s) => (
                    <div
                      key={s.code}
                      onClick={() => {
                        register('fromStation')?.onChange({ target: { value: s.name } });
                      }}
                      className="px-4 py-2 text-sm hover:bg-blue-50 cursor-pointer flex items-center justify-between"
                    >
                      <span>{s.name}</span>
                      <span className="text-xs text-gray-400">{s.code}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="relative">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <Input
                id="toStation"
                label="Destination Station"
                placeholder="Select destination station"
                {...register('toStation')}
                error={errors.toStation?.message}
              />
              {toStation && (
                <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-xl shadow-lg z-10 max-h-48 overflow-y-auto">
                  {STATIONS.filter((s) =>
                    s.name.toLowerCase().includes(toStation.toLowerCase())
                  ).map((s) => (
                    <div
                      key={s.code}
                      onClick={() => {
                        register('toStation')?.onChange({ target: { value: s.name } });
                      }}
                      className="px-4 py-2 text-sm hover:bg-blue-50 cursor-pointer flex items-center justify-between"
      {/* Results */}
      {results.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              Available Trains ({results.length})
            </h2>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={() => setFilters({ ...filters, class: '' })}>
                All Classes
              </Button>
              {CLASSES.map((c) => (
                <Button
                  key={c.value}
                  variant="outline"
                  size="sm"
                  onClick={() => setFilters({ ...filters, class: c.value })}
                  className={filters.class === c.value ? 'bg-blue-100 text-blue-600' : ''}
                >
                  {c.label}
                </Button>
              ))}
            </div>
          </div>

          <div className="divide-y divide-gray-100">
            {filteredResults.map((train) => (
              <div key={train._id || train.id} className="p-4 hover:bg-gray-50 transition-colors cursor-pointer group" onClick={() => navigate(`/train/${train._id || train.id}`)}>
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center">
                      <Train className="w-5 h-5 text-blue-600" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900">
                        {train.train_name || 'Express'} #{train.train_no || ''}
                      </h3>
                      <p className="text-sm text-gray-500">
                        {train.source || '—'} → {train.destination || '—'}
                      </p>
                    </div>
                  </div>
                  <div className="hidden md:flex flex-1 justify-between text-sm text-gray-600">
                    <div className="flex items-center gap-2">
                      <Clock className="w-4 h-4" />
                      <span>{train.departure || '—'}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Ticket className="w-4 h-4" />
                      <span>₹{train.fare || '—'}</span>
                    </div>
                    <Badge
                      variant={
                        train.status === 'On Time' ? 'confirmed' : train.status === 'Delayed' ? 'rac' : 'waitlist'
                      }
                    >
                      {train.status || 'Scheduled'}
                    </Badge>
                  </div>
                  <div className="md:hidden mt-3 text-right">
                    <Badge variant={train.status === 'On Time' ? 'confirmed' : 'rac'}>
                      {train.status || 'Scheduled'}
                    </Badge>
                  </div>
                  <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-500" />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {!searching && results.length === 0 && !error && (
        <div className="text-center py-12">
          <p className="text-gray-500">No trains found. Try different stations or date.</p>
        </div>
      )}
    </div>
  );
}
                    >
                      <span>{s.name}</span>
                      <span className="text-xs text-gray-400">{s.code}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="flex items-end">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Journey Date
              </label>
              <input
                type="date"
                {...register('journeyDate')}
                error={errors.journeyDate?.message}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none"
              />
              {errors.journeyDate && (
                <p className="mt-1 text-sm text-red-600">{errors.journeyDate.message}</p>
              )}
            </div>
            <div className="flex items-end">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Coach Category
              </label>
              <select
                {...register('class')}
                className="w-full px-4 py-3 rounded-xl border border-gray-300 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none bg-white"
              >
                {CLASSES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full md:w-auto"
            loading={searching}
          >
            {searching ? <LoadingSpinner size="sm" className="mr-2" /> : <Search className="w-4 h-4 mr-2" />}
            Search Trains
          </Button>
        </form>
      </Card>
      </div>

  const onSubmit = async (data) => {
    setError(null);
    setSearching(true);
    try {
      const res = await trainService.searchTrains({
        from: data.fromStation,
        to: data.toStation,
        date: data.journeyDate,
        class: data.class,
      });
      setResults(res.data.trains || res.data || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Search failed. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const filteredResults = results.filter((t) => {
    if (filters.class && t.class !== filters.class) return false;
    if (filters.status && t.status !== filters.status) return false;
    return true;
  });