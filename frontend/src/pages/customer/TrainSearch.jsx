import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, ChevronRight, Clock, Search, Ticket, Train } from 'lucide-react';
import { trainService } from '../../services/trainService';

const CLASSES = [
  { value: 'sleeper', label: 'Sleeper' },
  { value: 'ac3', label: 'AC 3-Tier' },
  { value: 'ac2', label: 'AC 2-Tier' },
  { value: 'ac1', label: 'AC 1-Tier' },
];

export default function TrainSearch() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    from: '',
    to: '',
    date: new Date().toISOString().slice(0, 10),
    class: 'sleeper',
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
      const response = await trainService.searchTrains(form);
      setResults(response.data.trains || response.data || []);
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
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-black text-gray-900">Train Search</h1>
        <p className="mt-1 text-gray-600">Find trains between stations and continue to booking.</p>
      </div>

      <form onSubmit={submitSearch} className="rounded-2xl border border-gray-200 bg-white p-6">
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">From station</label>
            <input
              value={form.from}
              onChange={(event) => updateForm('from', event.target.value)}
              placeholder="New Delhi"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">To station</label>
            <input
              value={form.to}
              onChange={(event) => updateForm('to', event.target.value)}
              placeholder="Mumbai"
              className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Journey date</label>
            <input
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={form.date}
              onChange={(event) => updateForm('date', event.target.value)}
              className="w-full rounded-xl border border-gray-300 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Coach class</label>
            <select
              value={form.class}
              onChange={(event) => updateForm('class', event.target.value)}
              className="w-full rounded-xl border border-gray-300 bg-white px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
            >
              {CLASSES.map((item) => (
                <option key={item.value} value={item.value}>{item.label}</option>
              ))}
            </select>
          </div>
        </div>

        {error && (
          <div className="mt-4 rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="mt-5 inline-flex items-center justify-center rounded-xl bg-blue-600 px-6 py-3 font-semibold text-white hover:bg-blue-500 disabled:opacity-60"
        >
          <Search className="mr-2 h-4 w-4" />
          {loading ? 'Searching...' : 'Search trains'}
        </button>
      </form>

      {searched && !loading && results.length === 0 && !error && (
        <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-gray-500">
          No trains found. Try different stations or a later date.
        </div>
      )}

      {results.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
          <div className="border-b border-gray-100 px-6 py-4">
            <h2 className="text-xl font-bold text-gray-900">Available Trains ({results.length})</h2>
          </div>
          {results.map((train) => (
            <button
              key={train._id || train.id || train.train_no}
              type="button"
              onClick={() => navigate(`/train/${train._id || train.id || train.train_no}`)}
              className="flex w-full items-center justify-between gap-4 border-b border-gray-100 p-5 text-left last:border-b-0 hover:bg-gray-50"
            >
              <div className="flex items-center gap-4">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100">
                  <Train className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="font-bold text-gray-900">
                    {train.train_name || 'Express'} #{train.train_no || ''}
                  </p>
                  <p className="mt-1 text-sm text-gray-500">
                    {train.source || '—'} → {train.destination || '—'}
                  </p>
                </div>
              </div>
              <div className="hidden items-center gap-6 text-sm text-gray-600 md:flex">
                <span className="flex items-center gap-2"><Clock className="h-4 w-4" />{train.departure || '—'}</span>
                <span className="flex items-center gap-2"><Ticket className="h-4 w-4" />₹{train.fare || '—'}</span>
              </div>
              <ChevronRight className="h-5 w-5 text-gray-400" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
