import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChevronRight, Clock, Search, Train } from 'lucide-react';
import { trainService } from '../../services/trainService';
import { stationService } from '../../services/stationService';
import { scheduleService } from '../../services/scheduleService';

export default function TrainSearch() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    from: '',
    to: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [searched, setSearched] = useState(false);

  const submitSearch = async (event) => {
    event.preventDefault();
    if (!form.from.trim() || !form.to.trim() || !form.date) {
      setError('Enter a source, destination, and journey date.');
      return;
    }

    setLoading(true);
    setError('');
    setSearched(true);
    try {
      const [trainResponse, stationResponse, scheduleResponse] = await Promise.all([
        trainService.searchTrains(form),
        stationService.getStations({ page: 1, limit: 100 }),
        scheduleService.getSchedules({
          page: 1,
          limit: 100,
          scheduleStatus: 'active',
        }),
      ]);

      const trains = trainResponse.data.data?.trains || trainResponse.data.trains || [];
      const stations = stationResponse.data.data?.stations || stationResponse.data.stations || [];
      const schedules = scheduleResponse.data.data?.schedules || scheduleResponse.data.schedules || [];

      const normalize = (value) => String(value || '').trim().toUpperCase();
      const fromText = normalize(form.from);
      const toText = normalize(form.to);
      const findCode = (text) =>
        stations.find((station) =>
          normalize(station.stationCode) === text ||
          normalize(station.stationName) === text ||
          normalize(station.city) === text
        )?.stationCode;
      const fromCode = findCode(fromText) || fromText;
      const toCode = findCode(toText) || toText;
      const matching = trains.flatMap((train) => {
        const stops = [...(train.stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
        const fromIndex = stops.findIndex((stop) => normalize(stop.stationCode) === normalize(fromCode));
        const toIndex = stops.findIndex((stop) => normalize(stop.stationCode) === normalize(toCode));
        if (fromIndex < 0 || toIndex <= fromIndex) return [];
        const schedule = schedules.find((item) => {
          const scheduleTrainId = item.trainId?._id || item.trainId;
          return (
            String(scheduleTrainId) === String(train._id) &&
            String(item.journeyDate || '').slice(0, 10) === form.date
          );
        });
        return [{
          ...train,
          _searchSchedule: schedule,
          _fromCode: normalize(fromCode),
          _toCode: normalize(toCode),
          _routeOnly: !schedule,
          _fromStop: stops[fromIndex],
          _toStop: stops[toIndex],
        }];
      });
      setResults(matching);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to search trains. Please try again.');
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  const updateForm = (field, value) => {
    setForm((current) => ({ ...current, [field]: value }));
  };

  return (
    <div className="relative -mx-4 -my-8 min-h-[calc(100vh-4rem)] overflow-hidden sm:-mx-6 lg:-mx-8 font-sans">
      <img
        src="/train-search-background.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-sky-100/35 via-white/20 to-blue-100/40" />
      <div className="relative z-10 space-y-8 px-4 py-10 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-5xl rounded-3xl border border-white/75 bg-white/55 p-6 shadow-[0_24px_70px_rgba(30,64,175,0.2)] ring-1 ring-white/40 backdrop-blur-2xl">
          <h1 className="text-3xl font-black text-gray-900">Train Search</h1>
          <p className="mt-1 text-gray-600">Find stored routes and see whether a bookable schedule exists.</p>
        </div>

      <form onSubmit={submitSearch} className="mx-auto max-w-5xl rounded-3xl border border-white/75 bg-white/55 p-6 shadow-[0_24px_70px_rgba(30,64,175,0.2)] ring-1 ring-white/40 backdrop-blur-2xl">
        <div className="grid gap-4 md:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">From station</label>
            <input
              value={form.from}
              onChange={(event) => updateForm('from', event.target.value)}
              placeholder="New Delhi"
              className="w-full rounded-xl border border-white/80 bg-white/65 px-4 py-3 text-gray-900 shadow-inner shadow-white/40 outline-none transition focus:border-blue-300 focus:bg-white/80 focus:ring-4 focus:ring-blue-200/60"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">To station</label>
            <input
              value={form.to}
              onChange={(event) => updateForm('to', event.target.value)}
              placeholder="Mumbai"
              className="w-full rounded-xl border border-white/80 bg-white/65 px-4 py-3 text-gray-900 shadow-inner shadow-white/40 outline-none transition focus:border-blue-300 focus:bg-white/80 focus:ring-4 focus:ring-blue-200/60"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Journey date</label>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={form.date}
              onChange={(event) => updateForm('date', event.target.value)}
              className="w-full rounded-xl border border-white/80 bg-white/65 px-4 py-3 text-gray-900 shadow-inner shadow-white/40 outline-none transition focus:border-blue-300 focus:bg-white/80 focus:ring-4 focus:ring-blue-200/60"
            />
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-200/80 bg-red-50/85 p-3 text-sm text-red-700 backdrop-blur-md">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 inline-flex items-center justify-center rounded-xl border border-blue-400/40 bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-3 font-semibold text-white shadow-[0_10px_28px_rgba(37,99,235,0.32)] transition hover:-translate-y-0.5 hover:from-blue-500 hover:to-indigo-500 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Search className="mr-2 h-4 w-4" />
          {loading ? 'Searching...' : 'Search trains'}
        </button>
      </form>

      {searched && !loading && results.length === 0 && !error && (
        <div className="mx-auto max-w-5xl rounded-3xl border border-white/75 bg-white/55 p-10 text-center text-gray-600 shadow-[0_24px_70px_rgba(30,64,175,0.2)] ring-1 ring-white/40 backdrop-blur-2xl">
          No trains found. Try different stations or a later date.
        </div>
      )}

      {results.length > 0 && (
        <div className="mx-auto max-w-5xl overflow-hidden rounded-3xl border border-white/75 bg-white/55 shadow-[0_24px_70px_rgba(30,64,175,0.2)] ring-1 ring-white/40 backdrop-blur-2xl">
          <div className="border-b border-white/60 bg-white/35 px-6 py-4">
            <h2 className="text-xl font-bold text-gray-900">Matching Routes ({results.length})</h2>
          </div>
          {results.map((train) => {
            const canBook = Boolean(train._searchSchedule && train.coachCategories?.length);
            return (
            <div
              key={train._id || train.trainNumber}
              className="flex flex-col justify-between gap-4 border-b border-white/50 p-5 last:border-b-0 sm:flex-row sm:items-center"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/70 bg-blue-100/70 shadow-sm backdrop-blur-sm">
                  <Train className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {train.trainName} #{train.trainNumber}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {train._fromCode || '—'} → {train._toCode || '—'}
                  </p>
                  <p className={`mt-2 text-sm font-semibold ${train._routeOnly ? 'text-amber-700' : canBook ? 'text-green-700' : 'text-amber-700'}`}>
                    {train._routeOnly
                      ? 'Route Only — No Schedule Yet'
                      : canBook
                        ? 'Active schedule found'
                        : 'Schedule found — coach and fare data unavailable'}
                  </p>
                </div>
              </div>
              <div className="hidden items-center gap-6 text-sm text-gray-600 md:flex">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4" />{train._searchSchedule?.departureTime || train._fromStop?.departureTime || '—'}</span>
              </div>
              <button
                type="button"
                disabled={!canBook}
                onClick={() => navigate(`/train/${train.trainNumber}`, {
                  state: {
                    scheduleId: train._searchSchedule?._id,
                    fromStation: train._fromCode,
                    toStation: train._toCode,
                    journeyDate: form.date,
                  },
                })}
                className="inline-flex items-center justify-center gap-2 self-start rounded-xl border border-blue-200 px-4 py-2 text-sm font-semibold text-blue-700 hover:bg-blue-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400 disabled:hover:bg-transparent sm:self-auto"
              >
                {canBook ? 'Continue to booking' : 'Booking unavailable'}
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          );})}
        </div>
      )}
      </div>
    </div>
  );
}
