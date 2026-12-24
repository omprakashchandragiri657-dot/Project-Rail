import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search, TrainFront } from 'lucide-react';
import { bookingService } from '../../services/bookingService';
import { trainService } from '../../services/trainService';

export default function TrackTrain() {
  const [pnr, setPnr] = useState('');
  const [trainNo, setTrainNo] = useState('');
  const [result, setResult] = useState(null);
  const [resultType, setResultType] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [validationError, setValidationError] = useState('');

  const handleSearch = async (event) => {
    event.preventDefault();
    const trimmedPnr = pnr.trim();
    const trimmedTrainNo = trainNo.trim();

    if (Boolean(trimmedPnr) === Boolean(trimmedTrainNo)) {
      setValidationError('Enter either a PNR number or a train number.');
      return;
    }
    if (trimmedTrainNo && !/^\d+$/.test(trimmedTrainNo)) {
      setValidationError('Train number must contain digits only.');
      return;
    }

    setValidationError('');
    setError('');
    setResult(null);
    setResultType('');
    setLoading(true);

    try {
      if (trimmedPnr) {
        const response = await bookingService.getBookingByPnr(encodeURIComponent(trimmedPnr));
        setResult(response.data.data?.booking || response.data.booking || response.data);
        setResultType('booking');
      } else {
        const response = await trainService.getTrainDetails(trimmedTrainNo);
        setResult(response.data.data?.train || response.data.train || response.data);
        setResultType('train');
      }
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Unable to retrieve this record. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const clearResults = () => {
    setResult(null);
    setResultType('');
    setError('');
    setValidationError('');
  };

  const train = resultType === 'train' ? result : result?.trainId;
  const stops = train?.stops
    ? [...train.stops].sort((a, b) => a.stopOrder - b.stopOrder)
    : [];

  return (
    <div className="relative -mx-4 -my-8 min-h-[calc(100vh-4rem)] overflow-hidden sm:-mx-6 lg:-mx-8 font-sans">
      <img
        src="/vande-bharat.png"
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
      />
      <div className="absolute inset-0 bg-sky-50/55 backdrop-blur-[1px]" />
      <div className="relative z-10 px-4 py-10 sm:px-6 lg:px-10">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-gray-600 transition-colors hover:text-blue-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to TRIPSTER
        </Link>

        <div className="mx-auto max-w-3xl overflow-hidden rounded-[28px] border border-white/90 bg-white/95 shadow-[0_24px_70px_rgba(30,64,175,0.18)] backdrop-blur-md">
          <div className="p-6 sm:p-9 lg:p-11">
            <div className="mb-6">
              <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-blue-100 bg-blue-50 px-3 py-1.5 text-xs font-bold uppercase tracking-[0.16em] text-blue-700">
                <TrainFront className="h-4 w-4" />
                Train information
              </div>
              <h1 className="text-3xl font-black tracking-tight text-gray-950 sm:text-4xl">
                Look up a train or booking
              </h1>
              <p className="mt-2 text-gray-600">
                Search stored train details by train number or your booking by PNR.
              </p>
            </div>

            <div role="note" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Live tracking is not configured. This page cannot provide live location, GPS, delays, or running status. Train-number results show stored train information only; PNR results show saved booking information only.
            </div>

            <form onSubmit={handleSearch} className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div>
                  <label htmlFor="track-pnr" className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    PNR Number
                  </label>
                  <input
                    id="track-pnr"
                    type="text"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-gray-900 placeholder:text-gray-400 transition-all focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    placeholder="Enter PNR"
                    value={pnr}
                    onChange={(event) => {
                      setPnr(event.target.value);
                      if (event.target.value) setTrainNo('');
                      clearResults();
                    }}
                  />
                  <p className="mt-1 text-xs text-gray-500">Requires sign-in; looks up your saved booking.</p>
                </div>
                <div>
                  <label htmlFor="track-train-number" className="mb-2 block text-xs font-bold uppercase tracking-wide text-gray-500">
                    Train Number
                  </label>
                  <input
                    id="track-train-number"
                    type="text"
                    inputMode="numeric"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3.5 text-gray-900 placeholder:text-gray-400 transition-all focus:border-blue-500 focus:outline-none focus:ring-4 focus:ring-blue-100"
                    placeholder="Enter train number"
                    value={trainNo}
                    onChange={(event) => {
                      setTrainNo(event.target.value);
                      if (event.target.value) setPnr('');
                      clearResults();
                    }}
                  />
                  <p className="mt-1 text-xs text-gray-500">Looks up the stored train record.</p>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 py-4 text-lg font-bold text-white shadow-[0_12px_30px_rgba(37,99,235,0.24)] transition-all hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                <Search className="h-5 w-5" />
                {loading ? 'Searching...' : 'Look up'}
              </button>

              {error && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
              {validationError && <div role="alert" className="rounded-xl border border-red-100 bg-red-50 p-3 text-sm text-red-700">{validationError}</div>}
            </form>

            {resultType === 'train' && result && (
              <section aria-label="Stored train information" className="mt-8 rounded-2xl border border-gray-200 bg-white p-5">
                <h2 className="text-xl font-bold text-gray-900">
                  {result.trainName} <span className="font-normal text-gray-600">#{result.trainNumber}</span>
                </h2>
                <p className="mt-1 text-sm text-gray-600">
                  Stored catalog record · {result.isActive ? 'Active' : 'Inactive'}
                </p>
                {result.coachCategories?.length > 0 && (
                  <div className="mt-4">
                    <h3 className="text-sm font-bold text-gray-800">Stored coach categories</h3>
                    <ul className="mt-2 flex flex-wrap gap-2">
                      {result.coachCategories.map((category, index) => (
                        <li key={`${category.name}-${index}`} className="rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-800">
                          {category.name}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                <div className="mt-5">
                  <h3 className="text-sm font-bold text-gray-800">Stored route stops</h3>
                  {stops.length === 0 ? (
                    <p className="mt-2 text-sm text-gray-500">No route stops are stored for this train.</p>
                  ) : (
                    <ol className="mt-2 divide-y divide-gray-100">
                      {stops.map((stop, index) => (
                        <li key={`${stop.stationCode}-${stop.stopOrder}-${index}`} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
                          <span className="font-semibold text-gray-900">{stop.stopOrder}. {stop.stationCode}</span>
                          <span className="text-gray-600">
                            {stop.arrivalTime ? `Arrival ${stop.arrivalTime}` : ''}
                            {stop.arrivalTime && stop.departureTime ? ' · ' : ''}
                            {stop.departureTime ? `Departure ${stop.departureTime}` : ''}
                          </span>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
              </section>
            )}

            {resultType === 'booking' && result && (
              <section aria-label="Saved booking information" className="mt-8 rounded-2xl border border-gray-200 bg-white p-5">
                <h2 className="text-xl font-bold text-gray-900">Saved booking</h2>
                <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                  <Info label="PNR" value={result.pnr} />
                  <Info label="Booking status" value={result.bookingStatus} />
                  <Info label="Train" value={train ? `${train.trainName} #${train.trainNumber}` : 'Train details not stored'} />
                  <Info
                    label="Journey date"
                    value={result.scheduleId?.journeyDate
                      ? new Date(result.scheduleId.journeyDate).toLocaleDateString()
                      : result.journeyDate
                        ? new Date(result.journeyDate).toLocaleDateString()
                        : 'Not stored'}
                  />
                </dl>
                <p className="mt-4 text-sm text-gray-600">This is booking information, not live train running status.</p>
              </section>
            )}

            {result && (
              <button type="button" onClick={clearResults} className="mt-4 text-sm font-semibold text-blue-600 hover:text-blue-800">
                Clear result
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function Info({ label, value }) {
  return (
    <div>
      <dt className="text-xs font-bold uppercase tracking-wide text-gray-500">{label}</dt>
      <dd className="mt-1 font-semibold text-gray-900">{value || 'Not stored'}</dd>
    </div>
  );
}
