import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { fetchTrains, fetchSchedules } from '../../services/api';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

const COACH_CATEGORIES = ['SL', 'AC', '3A', '2A', '1A'];

const TrainSearchResults = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);

  const fromStation = searchParams.get('from') || '';
  const toStation = searchParams.get('to') || '';
  const journeyDate = searchParams.get('date') || '';
  const coachCategory = searchParams.get('coach') || 'SL';

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return String(dateStr);
    return d.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const formatTime = (timeStr) => {
    if (!timeStr) return '--:--';
    return timeStr;
  };

  const searchTrains = async () => {
    if (!fromStation || !toStation || !journeyDate) {
      setError('Please fill in all search fields');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const allTrains = [];
      let page = 1;
      let hasMore = true;

      while (hasMore) {
        const data = await fetchTrains({ page, limit: 100, isActive: 'true' });
        const payload = data?.data || data;
        const trains = payload?.trains || [];
        allTrains.push(...trains);

        hasMore = trains.length === 100 && page < (payload?.totalPages || 1);
        page += 1;

        if (page > 10) break;
      }

      const matchingTrains = allTrains.filter((train) => {
        const stops = [...(train.stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
        const fromIdx = stops.findIndex(
          (s) => s.stationCode && s.stationCode.toUpperCase() === fromStation.toUpperCase()
        );
        const toIdx = stops.findIndex(
          (s) => s.stationCode && s.stationCode.toUpperCase() === toStation.toUpperCase()
        );
        return fromIdx >= 0 && toIdx > fromIdx;
      });

      const matchingResults = [];
      for (const train of matchingTrains) {
        const stops = [...(train.stops || [])].sort((a, b) => a.stopOrder - b.stopOrder);
        const fromIdx = stops.findIndex(
          (s) => s.stationCode && s.stationCode.toUpperCase() === fromStation.toUpperCase()
        );
        const toIdx = stops.findIndex(
          (s) => s.stationCode && s.stationCode.toUpperCase() === toStation.toUpperCase()
        );
        if (fromIdx < 0 || toIdx <= fromIdx) continue;

        const fromStop = stops[fromIdx];
        const toStop = stops[toIdx];
        const distanceKm = toStop.distanceKm - fromStop.distanceKm;
        const category = (train.coachCategories || []).find(
          (c) => c.name === coachCategory
        );

        const scheduleData = await fetchSchedules({
          trainId: train._id,
          scheduleStatus: 'active',
          limit: 100,
        });
        const schedulePayload = scheduleData?.data || scheduleData;
        const schedules = schedulePayload?.schedules || [];

        const matchedSchedules = schedules.filter((schedule) => {
          const scheduleDate = new Date(schedule.journeyDate);
          const selectedDate = new Date(journeyDate);
          return (
            scheduleDate.getFullYear() === selectedDate.getFullYear() &&
            scheduleDate.getMonth() === selectedDate.getMonth() &&
            scheduleDate.getDate() === selectedDate.getDate()
          );
        });

        if (matchedSchedules.length > 0) {
          for (const schedule of matchedSchedules) {
            matchingResults.push({
              train,
              schedule,
              hasSchedule: true,
              fromStation,
              toStation,
              fromStop,
              toStop,
              distanceKm,
              category,
              segmentCount: toIdx - fromIdx,
            });
          }
        } else {
          matchingResults.push({
            train,
            schedule: null,
            hasSchedule: false,
            fromStation,
            toStation,
            fromStop,
            toStop,
            distanceKm,
            category,
            segmentCount: toIdx - fromIdx,
          });
        }
      }

      setResults(matchingResults);
      setSearched(true);
    } catch (err) {
      setError(err.message || 'Failed to search trains. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (fromStation && toStation && journeyDate) {
      searchTrains();
    } else {
      setSearched(true);
    }
  }, [fromStation, toStation, journeyDate, coachCategory]);

  if (!searched) {
    return (
      <div className="max-w-4xl mx-auto py-10 text-center">
        <Card>
          <Card.Body className="p-12">
            <h2 className="text-xl font-semibold text-slate-900 mb-4">
              Search for Trains
            </h2>
            <p className="text-slate-600 mb-6">
              Please enter your journey details on the home page to search for trains.
            </p>
            <Button variant="primary" asChild>
              <Link to="/">Return to Home</Link>
            </Button>
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto py-10 flex flex-col items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-8 h-8 rounded-full border-2 border-blue-600 border-t-transparent animate-spin" />
          <p className="text-slate-600">Searching for trains...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-4xl mx-auto py-10 text-center">
        <Card>
          <Card.Body className="p-8">
            <div className="p-4 rounded bg-red-50 text-red-700 text-sm border border-red-100 mb-6">
              {error}
            </div>
            <Button variant="outline" asChild>
              <Link to="/">Try Again</Link>
            </Button>
          </Card.Body>
        </Card>
      </div>
    );
  }

  if (results.length === 0) {
    return (
      <div className="max-w-4xl mx-auto py-10">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-slate-900">Search Results</h1>
          <Link to="/" className="text-sm text-blue-600 hover:text-blue-700">
            ← New Search
          </Link>
        </div>
        <Card>
          <Card.Body className="p-12 text-center">
            <div className="w-16 h-16 rounded-full bg-slate-100 flex items-center justify-center mx-auto mb-4 text-slate-400">
              <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <h2 className="text-xl font-semibold text-slate-900 mb-2">
              No trains found
            </h2>
            <p className="text-slate-600 mb-6">
              No trains match your search for{' '}
              <span className="font-medium uppercase">{fromStation}</span> to{' '}
              <span className="font-medium uppercase">{toStation}</span> on{' '}
              <span className="font-medium">{formatDate(journeyDate)}</span>.
            </p>
            <Button variant="outline" asChild>
              <Link to="/">Adjust Search</Link>
            </Button>
          </Card.Body>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto py-4">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-bold text-slate-900">Search Results</h1>
        <div className="text-sm text-slate-500">
          {results.length} train{results.length !== 1 ? 's' : ''} found
        </div>
      </div>

      <div className="space-y-4">
        {results.map((result, index) => {
          const { train, schedule, hasSchedule, fromStop, toStop, distanceKm, category, segmentCount } = result;
          const farePerPassenger = category
            ? category.reservationCharge + category.ratePerKm * distanceKm
            : null;
          const canBook = hasSchedule && Boolean(category);

          return (
            <Card key={index} className="hover:shadow-md transition-shadow">
              <Card.Body className="p-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-lg font-bold text-slate-900">
                        {train.trainNumber}
                      </span>
                      <span
                        className={`text-xs font-medium px-2 py-0.5 rounded ${
                          hasSchedule
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {hasSchedule ? 'Scheduled' : 'Route Only — No Schedule Yet'}
                      </span>
                    </div>
                    <h3 className="text-xl font-semibold text-slate-800">{train.trainName}</h3>
                    <p className="text-sm text-slate-500 mt-1">
                      {fromStop.stationCode} → {toStop.stationCode} • {distanceKm} km • {segmentCount} segment{segmentCount !== 1 ? 's' : ''}
                    </p>
                  </div>

                  <div className="hidden md:flex flex-col items-end gap-2">
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-medium text-slate-400">Departs</span>
                      <span className="text-lg font-semibold text-slate-900">
                        {formatTime(fromStop.departureTime)}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-medium text-slate-400">Arrives</span>
                      <span className="text-lg font-semibold text-slate-900">
                        {formatTime(toStop.arrivalTime)}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1">
                      <span className="text-sm font-medium text-slate-400">Date</span>
                      <span className="text-lg font-semibold text-slate-900">
                        {formatDate(hasSchedule ? schedule.journeyDate : journeyDate)}
                      </span>
                    </div>
                  </div>

                  <div className="flex-1 md:flex-none md:w-48">
                    <div className="space-y-2">
                      <div>
                        <span className="text-xs font-medium text-slate-400 uppercase block">Coach Category</span>
                        <span className="text-sm font-medium text-slate-700">
                          {category ? category.name : 'Pending coach data'}
                        </span>
                      </div>
                      {farePerPassenger !== null ? (
                        <div>
                          <span className="text-xs font-medium text-slate-400 uppercase block">Fare per Passenger</span>
                          <span className="text-sm font-semibold text-slate-900">
                            ₹{farePerPassenger.toFixed(2)}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-xs font-medium text-slate-400 uppercase block">Fare</span>
                          <span className="text-sm text-slate-500">Not available</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {canBook ? (
                  <Button
                    variant="outline"
                    asChild
                    className="w-full md:w-auto mt-4 md:mt-0"
                  >
                    <Link
                      to={{
                        pathname: '/bookings',
                        search: new URLSearchParams({
                          scheduleId: schedule._id,
                          trainId: train._id,
                          trainNumber: train.trainNumber,
                          trainName: train.trainName,
                          fromStation: fromStop.stationCode,
                          toStation: toStop.stationCode,
                          journeyDate: schedule.journeyDate,
                          departureTime: fromStop.departureTime,
                          arrivalTime: toStop.arrivalTime,
                          coachCategory: category.name,
                          distanceKm: String(distanceKm),
                          reservationCharge: String(category.reservationCharge),
                          ratePerKm: String(category.ratePerKm),
                        }).toString(),
                      }}
                    >
                      Select & Continue
                    </Link>
                  </Button>
                ) : (
                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center gap-2">
                    <Button variant="outline" disabled className="w-full md:w-auto px-4 py-2">
                      Booking Unavailable
                    </Button>
                    <span className="text-xs text-slate-500">
                      {!hasSchedule && !category
                        ? 'Schedule, seat inventory, and coach/fare data are not configured yet.'
                        : !hasSchedule
                          ? 'No active schedule exists for this date yet.'
                          : 'Coach/fare data is not configured for this class yet.'}
                    </span>
                  </div>
                )}
              </Card.Body>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default TrainSearchResults;