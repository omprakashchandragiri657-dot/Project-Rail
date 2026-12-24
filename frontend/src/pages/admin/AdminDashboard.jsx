import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../context/AuthContext';
import { fetchTrains, createTrain, updateTrain, deleteTrain } from '../../services/api';
import { fetchSchedules, createSchedule, updateSchedule, deleteSchedule } from '../../services/api';

const parseTrainForm = (form) => {
  const trainNumber = form.trainNumber.trim();
  const trainName = form.trainName.trim();
  if (!trainNumber || !/^\d+$/.test(trainNumber)) {
    throw new Error('Enter a numeric train number.');
  }
  if (!trainName || trainName.length > 100) {
    throw new Error('Enter a train name with no more than 100 characters.');
  }

  const stopEntries = form.stops.split(';').map((entry) => entry.trim()).filter(Boolean);
  if (stopEntries.length === 0) {
    throw new Error('Add at least one stop using the format shown.');
  }
  const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
  const stops = stopEntries.map((entry, index) => {
    const [codeValue = '', orderValue = '', arrivalValue = '', departureValue = '', distanceValue = '', ...extra] =
      entry.split(',').map((part) => part.trim());
    const stationCode = codeValue;
    const stopOrder = orderValue ? Number(orderValue) : index + 1;
    const arrivalTime = arrivalValue || '08:00';
    const departureTime = departureValue || '08:05';
    const distanceKm = distanceValue ? Number(distanceValue) : 0;

    if (extra.length || !/^[a-z0-9]+$/i.test(stationCode)) {
      throw new Error(`Stop ${index + 1} needs an alphanumeric station code and the expected comma-separated fields.`);
    }
    if (!Number.isInteger(stopOrder) || stopOrder < 1) {
      throw new Error(`Stop ${index + 1} needs a positive whole-number order.`);
    }
    if (!timePattern.test(arrivalTime) || !timePattern.test(departureTime)) {
      throw new Error(`Stop ${index + 1} arrival and departure times must use HH:MM format.`);
    }
    if (!Number.isFinite(distanceKm) || distanceKm < 0) {
      throw new Error(`Stop ${index + 1} distance must be a non-negative number.`);
    }

    return { stationCode, stopOrder, arrivalTime, departureTime, distanceKm };
  });

  const categoryEntries = form.coachCategories
    .split(';')
    .map((entry) => entry.trim())
    .filter(Boolean);
  if (categoryEntries.length === 0) {
    throw new Error('Add at least one coach category using the format shown.');
  }
  const coachCategories = categoryEntries.map((entry, index) => {
    const [name = '', seatsValue = '', chargeValue = '', rateValue = '', ...extra] =
      entry.split(',').map((part) => part.trim());
    const seatCount = seatsValue ? Number(seatsValue) : 1;
    const reservationCharge = chargeValue ? Number(chargeValue) : 20;
    const ratePerKm = rateValue ? Number(rateValue) : 0.5;

    if (extra.length || !name) {
      throw new Error(`Coach category ${index + 1} needs a name and the expected comma-separated fields.`);
    }
    if (!Number.isInteger(seatCount) || seatCount < 1) {
      throw new Error(`Coach category ${index + 1} seat count must be a positive whole number.`);
    }
    if (!Number.isFinite(reservationCharge) || reservationCharge < 0) {
      throw new Error(`Coach category ${index + 1} reservation charge must be non-negative.`);
    }
    if (!Number.isFinite(ratePerKm) || ratePerKm < 0) {
      throw new Error(`Coach category ${index + 1} rate per km must be non-negative.`);
    }

    return { name, seatCount, racLimit: 0, reservationCharge, ratePerKm };
  });

  return {
    trainNumber,
    trainName,
    stops,
    coachCategories,
    isActive: true,
  };
};

const AdminDashboard = () => {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('trains');
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [editingTrainNumber, setEditingTrainNumber] = useState('');
  const [editingScheduleId, setEditingScheduleId] = useState('');

  const [trainForm, setTrainForm] = useState({
    trainNumber: '',
    trainName: '',
    stops: '',
    coachCategories: '',
  });

  const [scheduleForm, setScheduleForm] = useState({
    trainId: '',
    journeyDate: '',
    departureTime: '08:00',
    arrivalTime: '10:00',
    scheduleStatus: 'active',
  });

  const loadTrains = async () => {
    try {
      setLoading(true);
      const data = await fetchTrains({ limit: 100 });
      setTrains(data?.data?.trains || data?.trains || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load trains');
    } finally {
      setLoading(false);
    }
  };

  const loadSchedules = async () => {
    try {
      setLoading(true);
      const data = await fetchSchedules({ limit: 100 });
      setSchedules(data?.data?.schedules || data?.schedules || []);
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load schedules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, user, navigate]);

  useEffect(() => {
    if (authLoading || !user || user.role !== 'admin') return;
    if (activeTab === 'trains') loadTrains();
    if (activeTab === 'schedules') loadSchedules();
  }, [activeTab, authLoading, user]);

  const handleTrainSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const trainData = parseTrainForm(trainForm);
      if (editingTrainNumber) {
        await updateTrain(editingTrainNumber, trainData);
        setSuccess('Train updated successfully');
        setEditingTrainNumber('');
      } else {
        await createTrain(trainData);
        setSuccess('Train created successfully');
      }
      setTrainForm({ trainNumber: '', trainName: '', stops: '', coachCategories: '' });
      await loadTrains();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save train');
    } finally {
      setLoading(false);
    }
  };

  const handleScheduleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      if (!/^[a-f\d]{24}$/i.test(scheduleForm.trainId)) {
        throw new Error('Select a valid train.');
      }
      if (!/^\d{4}-\d{2}-\d{2}$/.test(scheduleForm.journeyDate)) {
        throw new Error('Enter a valid journey date.');
      }
      const journeyDate = new Date(`${scheduleForm.journeyDate}T00:00:00`);
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      if (Number.isNaN(journeyDate.getTime()) || journeyDate < today) {
        throw new Error('Journey date cannot be in the past.');
      }
      const timePattern = /^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/;
      if (!timePattern.test(scheduleForm.departureTime) || !timePattern.test(scheduleForm.arrivalTime)) {
        throw new Error('Departure and arrival times must use HH:MM format.');
      }
      if (!['active', 'cancelled', 'completed'].includes(scheduleForm.scheduleStatus)) {
        throw new Error('Select a valid schedule status.');
      }
      const scheduleData = {
        trainId: scheduleForm.trainId,
        journeyDate: scheduleForm.journeyDate,
        departureTime: scheduleForm.departureTime,
        arrivalTime: scheduleForm.arrivalTime,
        scheduleStatus: scheduleForm.scheduleStatus,
      };
      if (editingScheduleId) {
        await updateSchedule(editingScheduleId, scheduleData);
        setSuccess('Schedule updated successfully');
        setEditingScheduleId('');
      } else {
        await createSchedule(scheduleData);
        setSuccess('Schedule created successfully');
      }
      setScheduleForm({
        trainId: '',
        journeyDate: '',
        departureTime: '08:00',
        arrivalTime: '10:00',
        scheduleStatus: 'active',
      });
      await loadSchedules();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to save schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteTrain = async (trainNumber) => {
    if (loading) return;
    if (!window.confirm(`Delete train ${trainNumber}?`)) return;
    try {
      setLoading(true);
      await deleteTrain(trainNumber);
      setSuccess('Train deleted successfully');
      setError('');
      await loadTrains();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete train');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSchedule = async (scheduleId) => {
    if (loading) return;
    if (!window.confirm('Delete this schedule?')) return;
    try {
      setLoading(true);
      await deleteSchedule(scheduleId);
      setSuccess('Schedule deleted successfully');
      setError('');
      await loadSchedules();
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to delete schedule');
    } finally {
      setLoading(false);
    }
  };

  const handleEditTrain = (train) => {
    setEditingTrainNumber(train.trainNumber);
    setTrainForm({
      trainNumber: train.trainNumber || '',
      trainName: train.trainName || '',
      stops: (train.stops || [])
        .map((stop) =>
          [
            stop.stationCode,
            stop.stopOrder,
            stop.arrivalTime,
            stop.departureTime,
            stop.distanceKm,
          ].join(',')
        )
        .join(';'),
      coachCategories: (train.coachCategories || [])
        .map((category) =>
          [
            category.name,
            category.seatCount,
            category.reservationCharge,
            category.ratePerKm,
          ].join(',')
        )
        .join(';'),
    });
    setError('');
    setSuccess('');
  };

  const handleEditSchedule = (schedule) => {
    const trainId =
      typeof schedule.trainId === 'object' ? schedule.trainId?._id : schedule.trainId;
    setEditingScheduleId(schedule._id || schedule.id);
    setScheduleForm({
      trainId: trainId || '',
      journeyDate: schedule.journeyDate ? String(schedule.journeyDate).slice(0, 10) : '',
      departureTime: schedule.departureTime || '08:00',
      arrivalTime: schedule.arrivalTime || '10:00',
      scheduleStatus: schedule.scheduleStatus || 'active',
    });
    setError('');
    setSuccess('');
  };

  const cancelTrainEdit = () => {
    setEditingTrainNumber('');
    setTrainForm({ trainNumber: '', trainName: '', stops: '', coachCategories: '' });
  };

  const cancelScheduleEdit = () => {
    setEditingScheduleId('');
    setScheduleForm({
      trainId: '',
      journeyDate: '',
      departureTime: '08:00',
      arrivalTime: '10:00',
      scheduleStatus: 'active',
    });
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '--';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    });
  };

  if (authLoading) {
    return (
      <div className='max-w-7xl mx-auto py-6'>
        <Card>
          <Card.Body className='p-6 text-slate-600'>Checking admin access...</Card.Body>
        </Card>
      </div>
    );
  }

  if (!user || user.role !== 'admin') return null;

  return (
    <div className='max-w-7xl mx-auto py-6'>
      <div className='flex justify-between items-center mb-6'>
        <h1 className='text-2xl font-bold text-slate-900'>Admin Dashboard</h1>
        <div className='flex gap-3'>
          <Link to='/' className='text-sm text-blue-600 hover:text-blue-700'>
            ← Back to Home
          </Link>
        </div>
      </div>

      {error && (
        <div className='mb-4 p-4 rounded bg-red-50 text-red-700 text-sm border border-red-100'>
          {error}
        </div>
      )}
      {success && (
        <div className='mb-4 p-4 rounded bg-green-50 text-green-700 text-sm border border-green-100'>
          {success}
        </div>
      )}

      <div className='flex gap-4 mb-6'>
        <Button
          variant={activeTab === 'trains' ? 'primary' : 'outline'}
          onClick={() => setActiveTab('trains')}
        >
          Trains
        </Button>
        <Button
          variant={activeTab === 'schedules' ? 'primary' : 'outline'}
          onClick={() => setActiveTab('schedules')}
        >
          Schedules
        </Button>
      </div>

      {activeTab === 'trains' && (
        <>
          <div className='mb-6'>
            <Card>
              <Card.Body className='p-6'>
                <h3 className='text-lg font-semibold text-slate-900 mb-4'>
                  {editingTrainNumber ? 'Update Train' : 'Create Train'}
                </h3>
                <form onSubmit={handleTrainSubmit} className='space-y-4'>
                  <div className='grid grid-cols-1 md:grid-cols-2 gap-4'>
                    <div>
                      <label className='block text-sm font-medium text-slate-700 mb-1'>
                        Train Number
                      </label>
                      <Input
                        id='trainNumber'
                        type='text'
                        placeholder='e.g., 12001'
                        value={trainForm.trainNumber}
                        pattern='[0-9]+'
                        onChange={(e) =>
                          setTrainForm({ ...trainForm, trainNumber: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className='block text-sm font-medium text-slate-700 mb-1'>
                        Train Name
                      </label>
                      <Input
                        id='trainName'
                        type='text'
                        placeholder='e.g., Rajdhani Express'
                        value={trainForm.trainName}
                        maxLength={100}
                        onChange={(e) =>
                          setTrainForm({ ...trainForm, trainName: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-slate-700 mb-1'>
                      Stops (format: code,order,arr,dep,dist;code,order,arr,dep,dist)
                    </label>
                    <Input
                      id='stops'
                      type='text'
                      placeholder='A,1,08:00,08:05,0;B,2,09:00,09:10,100'
                      value={trainForm.stops}
                      onChange={(e) => setTrainForm({ ...trainForm, stops: e.target.value })}
                      required
                    />
                    <p className='text-xs text-slate-500 mt-1'>
                      Example: A,1,08:00,08:05,0;B,2,09:00,09:10,100;C,3,10:00,10:05,200
                    </p>
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-slate-700 mb-1'>
                      Coach Categories (format: name,seats,charge,rate;name,seats,charge,rate)
                    </label>
                    <Input
                      id='coachCategories'
                      type='text'
                      placeholder='SL,2,20,0.5;AC,1,50,1.0'
                      value={trainForm.coachCategories}
                      onChange={(e) =>
                        setTrainForm({ ...trainForm, coachCategories: e.target.value })}
                      required
                    />
                    <p className='text-xs text-slate-500 mt-1'>
                      Example: SL,2,20,0.5;AC,1,50,1.0
                    </p>
                  </div>
                  <div className='flex gap-3'>
                    <Button type='submit' variant='primary' className='flex-1 py-3' disabled={loading}>
                      {loading ? 'Saving...' : editingTrainNumber ? 'Update Train' : 'Create Train'}
                    </Button>
                    {editingTrainNumber && (
                      <Button type='button' variant='outline' onClick={cancelTrainEdit}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </Card.Body>
            </Card>
          </div>
          <Card>
            <Card.Body className='p-6'>
              <h3 className='text-lg font-semibold text-slate-900 mb-4'>Existing Trains</h3>
              {loading && <p className='text-sm text-slate-500'>Loading trains...</p>}
              {!loading && trains.length === 0 && (
                <p className='text-sm text-slate-500'>No trains found.</p>
              )}
              {trains.length > 0 && (
                <div className='overflow-x-auto'>
                  <table className='w-full text-left text-sm'>
                    <thead className='border-b border-slate-200 text-slate-600'>
                      <tr>
                        <th className='py-3 pr-4'>Train Number</th>
                        <th className='py-3 pr-4'>Train Name</th>
                        <th className='py-3 pr-4'>Stops</th>
                        <th className='py-3 pr-4'>Coach Categories</th>
                        <th className='py-3'>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {trains.map((train) => (
                        <tr key={train._id || train.trainNumber} className='border-b border-slate-100'>
                          <td className='py-3 pr-4 font-medium text-slate-900'>{train.trainNumber}</td>
                          <td className='py-3 pr-4'>{train.trainName}</td>
                          <td className='py-3 pr-4'>{train.stops?.length || 0}</td>
                          <td className='py-3 pr-4'>
                            {(train.coachCategories || []).map((category) => category.name).join(', ') || '--'}
                          </td>
                          <td className='py-3'>
                            <div className='flex gap-2'>
                              <Button
                                variant='outline'
                                className='px-3 py-1 text-xs'
                                disabled={loading}
                                onClick={() => handleEditTrain(train)}
                              >
                                Edit
                              </Button>
                              <Button
                                variant='danger'
                                className='px-3 py-1 text-xs'
                                disabled={loading}
                                onClick={() => handleDeleteTrain(train.trainNumber)}
                              >
                                Delete
                              </Button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card.Body>
          </Card>
        </>
      )}

      {activeTab === 'schedules' && (
        <>
          <div className='mb-6'>
            <Card>
              <Card.Body className='p-6'>
                <h3 className='text-lg font-semibold text-slate-900 mb-4'>
                  {editingScheduleId ? 'Update Schedule' : 'Create Schedule'}
                </h3>
                <form onSubmit={handleScheduleSubmit} className='space-y-4'>
                  <div>
                    <label htmlFor='scheduleTrainId' className='block text-sm font-medium text-slate-700 mb-1'>
                      Train
                    </label>
                    <select
                      id='scheduleTrainId'
                      value={scheduleForm.trainId}
                      onChange={(e) => setScheduleForm({ ...scheduleForm, trainId: e.target.value })}
                      required
                      className='block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500'
                    >
                      <option value=''>Select a train</option>
                      {trains.map((train) => (
                        <option key={train._id} value={train._id}>
                          {train.trainNumber} - {train.trainName}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className='grid grid-cols-1 md:grid-cols-3 gap-4'>
                    <div>
                      <label className='block text-sm font-medium text-slate-700 mb-1' htmlFor='journeyDate'>
                        Journey Date
                      </label>
                      <Input
                        id='journeyDate'
                        type='date'
                        value={scheduleForm.journeyDate}
                        onChange={(e) => setScheduleForm({ ...scheduleForm, journeyDate: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className='block text-sm font-medium text-slate-700 mb-1' htmlFor='departureTime'>
                        Departure Time
                      </label>
                      <Input
                        id='departureTime'
                        type='time'
                        value={scheduleForm.departureTime}
                        onChange={(e) => setScheduleForm({ ...scheduleForm, departureTime: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className='block text-sm font-medium text-slate-700 mb-1' htmlFor='arrivalTime'>
                        Arrival Time
                      </label>
                      <Input
                        id='arrivalTime'
                        type='time'
                        value={scheduleForm.arrivalTime}
                        onChange={(e) => setScheduleForm({ ...scheduleForm, arrivalTime: e.target.value })}
                        required
                      />
                    </div>
                  </div>
                  <div>
                    <label className='block text-sm font-medium text-slate-700 mb-1' htmlFor='scheduleStatus'>
                      Status
                    </label>
                    <select
                      id='scheduleStatus'
                      value={scheduleForm.scheduleStatus}
                      onChange={(e) => setScheduleForm({ ...scheduleForm, scheduleStatus: e.target.value })}
                      className='block w-full rounded-md border border-slate-300 px-3 py-2 text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500'
                    >
                      <option value='active'>Active</option>
                      <option value='cancelled'>Cancelled</option>
                      <option value='completed'>Completed</option>
                    </select>
                  </div>
                  <div className='flex gap-3'>
                    <Button type='submit' variant='primary' className='flex-1 py-3' disabled={loading}>
                      {loading ? 'Saving...' : editingScheduleId ? 'Update Schedule' : 'Create Schedule'}
                    </Button>
                    {editingScheduleId && (
                      <Button type='button' variant='outline' onClick={cancelScheduleEdit}>
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </Card.Body>
            </Card>
          </div>
          <Card>
            <Card.Body className='p-6'>
              <h3 className='text-lg font-semibold text-slate-900 mb-4'>Existing Schedules</h3>
              {loading && <p className='text-sm text-slate-500'>Loading schedules...</p>}
              {!loading && schedules.length === 0 && (
                <p className='text-sm text-slate-500'>No schedules found.</p>
              )}
              {schedules.length > 0 && (
                <div className='overflow-x-auto'>
                  <table className='w-full text-left text-sm'>
                    <thead className='border-b border-slate-200 text-slate-600'>
                      <tr>
                        <th className='py-3 pr-4'>Train</th>
                        <th className='py-3 pr-4'>Journey Date</th>
                        <th className='py-3 pr-4'>Departure</th>
                        <th className='py-3 pr-4'>Arrival</th>
                        <th className='py-3 pr-4'>Status</th>
                        <th className='py-3'>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {schedules.map((schedule) => {
                        const scheduleTrainId =
                          typeof schedule.trainId === 'object'
                            ? schedule.trainId?._id
                            : schedule.trainId;
                        const train =
                          typeof schedule.trainId === 'object'
                            ? schedule.trainId
                            : trains.find((item) => item._id === scheduleTrainId);
                        return (
                          <tr key={schedule._id || schedule.id} className='border-b border-slate-100'>
                            <td className='py-3 pr-4'>
                              {train ? `${train.trainNumber} - ${train.trainName}` : scheduleTrainId || '--'}
                            </td>
                            <td className='py-3 pr-4'>{formatDate(schedule.journeyDate)}</td>
                            <td className='py-3 pr-4'>{schedule.departureTime || '--'}</td>
                            <td className='py-3 pr-4'>{schedule.arrivalTime || '--'}</td>
                            <td className='py-3 pr-4 capitalize'>{schedule.scheduleStatus || '--'}</td>
                            <td className='py-3'>
                              <div className='flex gap-2'>
                                <Button
                                  variant='outline'
                                  className='px-3 py-1 text-xs'
                                  disabled={loading}
                                  onClick={() => handleEditSchedule(schedule)}
                                >
                                  Edit
                                </Button>
                                <Button
                                  variant='danger'
                                  className='px-3 py-1 text-xs'
                                  disabled={loading}
                                  onClick={() => handleDeleteSchedule(schedule._id || schedule.id)}
                                >
                                  Delete
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </Card.Body>
          </Card>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
