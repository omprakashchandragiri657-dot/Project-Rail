import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useBooking } from '../../context/BookingContext';

export default function TrackTrain() {
  const { searchResults, loading, error, searchTrains, clearSearch } = useBooking();
  const [pnr, setPnr] = useState('');
  const [trainNo, setTrainNo] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleSearch = async (e) => {
    e.preventDefault();
    const trimmedPnr = pnr.trim();
    const trimmedTrainNo = trainNo.trim();

    if (!trimmedPnr && !trimmedTrainNo) {
      setValidationError('Enter a PNR number or train number.');
      return;
    }

    setValidationError('');
    try {
      if (trimmedPnr) {
        await searchTrains({ pnr: trimmedPnr });
      } else {
        await searchTrains({ train_no: trimmedTrainNo });
      }
    } catch {
      // The BookingContext exposes the API error message in `error`.
    }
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
      <div className="bg-[#141823] rounded-2xl p-8 border border-[#2d3440]/50 shadow-[0_20px_50px_rgba(0,0,0,0.4)]">
        <h2 className="text-3xl font-black mb-1 text-white tracking-tight">Track Train</h2>
        <p className="text-gray-400 mb-6">Check live train status by PNR or train number.</p>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="grid md:grid-cols-2 gap-4">
            <div className="relative">
              <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">
                PNR Number
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 rounded-lg bg-[#0b1021] border border-[#374151] text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                placeholder="Enter PNR"
                value={pnr}
                onChange={(e) => {
                  setPnr(e.target.value);
                  if (e.target.value) setTrainNo('');
                  setValidationError('');
                }}
              />
            </div>
            <div className="relative">
              <label className="block text-xs font-semibold text-gray-400 uppercase mb-1.5">
                Train Number
              </label>
              <input
                type="text"
                className="w-full px-4 py-3 rounded-lg bg-[#0b1021] border border-[#374151] text-white focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500 transition-all"
                placeholder="Enter train no."
                value={trainNo}
                onChange={(e) => {
                  setTrainNo(e.target.value);
                  if (e.target.value) setPnr('');
                  setValidationError('');
                }}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black font-bold text-lg rounded-lg shadow-[0_0_25px_rgba(245,158,11,0.4)] transition-all disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {loading ? 'Searching...' : 'Track Train'}
          </button>

          {error && (
            <div className="p-3 rounded-lg bg-red-900/20 border border-red-500/30 text-red-400 text-sm">
              {error}
            </div>
          )}
          {validationError && (
            <div className="p-3 rounded-lg bg-red-900/20 border border-red-500/30 text-red-400 text-sm">
              {validationError}
            </div>
          )}
        </form>

        {searchResults.length > 0 && (
          <div className="mt-8">
            <h3 className="text-xl font-bold mb-4 text-white">Train Status</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#374151]">
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase">Train No.</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase">Train Name</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase">Source</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase">Destination</th>
                    <th className="pb-3 text-xs font-semibold text-gray-400 uppercase">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {searchResults.map((train, idx) => (
                    <tr key={train._id || train.id || `${train.train_no || 'train'}-${idx}`} className="border-b border-[#2d3440]/40 hover:bg-[#161b26] transition-colors">
                      <td className="py-3 text-gray-300">{train.train_no || '—'}</td>
                      <td className="py-3 text-white">{train.train_name || '—'}</td>
                      <td className="py-3 text-gray-300">{train.source || '—'}</td>
                      <td className="py-3 text-gray-300">{train.destination || '—'}</td>
                      <td className="py-3">
                        <span className={`px-2 py-1 rounded-full text-xs font-bold ${
                          train.status === 'On Time'
                            ? 'bg-green-900/30 text-green-400 border border-green-500/30'
                            : train.status === 'Delayed'
                            ? 'bg-amber-900/30 text-amber-400 border border-amber-500/30'
                            : 'bg-red-900/30 text-red-400 border border-red-500/30'
                        }`}>
                          {train.status || 'Scheduled'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <button
              onClick={clearSearch}
              className="mt-4 text-sm text-amber-400 hover:text-amber-300 underline"
            >
              Clear results
            </button>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
