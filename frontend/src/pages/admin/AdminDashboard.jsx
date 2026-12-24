import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('trains');
  const [trains, setTrains] = useState([]);
  const [stations, setStations] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [editing, setEditing] = useState(null);
  const [editPayload, setEditPayload] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [trainRes, stationRes, scheduleRes] = await Promise.all([
        adminService.getTrains({ page: 1, limit: 100 }),
        adminService.getStations({ page: 1, limit: 100 }),
        adminService.getSchedules({ page: 1, limit: 100 }),
      ]);
      setTrains(trainRes.data.data?.trains || trainRes.data.trains || []);
      setStations(stationRes.data.data?.stations || stationRes.data.stations || []);
      setSchedules(scheduleRes.data.data?.schedules || scheduleRes.data.schedules || []);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load admin data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const remove = async (type, id) => {
    if (!window.confirm(`Delete this ${type}?`)) return;
    try {
      if (type === 'train') await adminService.deleteTrain(id);
      if (type === 'station') await adminService.deleteStation(id);
      if (type === 'schedule') await adminService.deleteSchedule(id);
      setMessage(`${type} deleted.`);
      await load();
    } catch (err) {
      setError(err.response?.data?.message || `Unable to delete ${type}.`);
    }
  };

  const submitJson = async (event, type) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const data = JSON.parse(event.currentTarget.elements.payload.value);
      if (type === 'train') await adminService.createTrain(data);
      if (type === 'station') await adminService.createStation(data);
      if (type === 'schedule') await adminService.createSchedule(data);
      setMessage(`${type} created.`);
      event.currentTarget.reset();
      await load();
    } catch (err) {
      setError(err instanceof SyntaxError ? 'Payload must be valid JSON.' : err.response?.data?.message || `Unable to create ${type}.`);
    }
  };

  const beginEdit = (type, row) => {
    const values = type === 'train'
      ? { trainName: row.trainName, isActive: row.isActive }
      : type === 'station'
        ? { stationName: row.stationName, city: row.city, state: row.state }
        : {
            journeyDate: row.journeyDate,
            departureTime: row.departureTime,
            arrivalTime: row.arrivalTime,
            scheduleStatus: row.scheduleStatus,
            ...(row.chartPreparationAt ? { chartPreparationAt: row.chartPreparationAt } : {}),
          };
    setEditing({
      type,
      id: type === 'train' ? row.trainNumber : type === 'station' ? row.stationCode : row._id,
    });
    setEditPayload(JSON.stringify(values, null, 2));
    setError('');
    setMessage('');
  };

  const updateJson = async (event) => {
    event.preventDefault();
    setError('');
    setMessage('');
    try {
      const data = JSON.parse(editPayload);
      if (editing.type === 'train') await adminService.updateTrain(editing.id, data);
      if (editing.type === 'station') await adminService.updateStation(editing.id, data);
      if (editing.type === 'schedule') await adminService.updateSchedule(editing.id, data);
      setMessage(`${editing.type} updated.`);
      setEditing(null);
      setEditPayload('');
      await load();
    } catch (err) {
      setError(err instanceof SyntaxError ? 'Payload must be valid JSON.' : err.response?.data?.message || `Unable to update ${editing.type}.`);
    }
  };

  const tabs = ['trains', 'stations', 'schedules'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-black text-gray-900">Admin Dashboard</h1>
        <p className="mt-1 text-gray-600">Manage RailReserve data, signed in as {user?.email || 'admin'}.</p>
      </div>

      {error && <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</div>}
      {message && <div className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-700">{message}</div>}

      <div className="grid gap-4 md:grid-cols-3">
        {[['Trains', trains.length], ['Stations', stations.length], ['Schedules', schedules.length]].map(([label, count]) => (
          <div key={label} className="rounded-2xl border border-gray-200 bg-white p-5">
            <p className="text-sm text-gray-500">{label}</p>
            <p className="mt-1 text-3xl font-black text-gray-900">{loading ? '—' : count}</p>
          </div>
        ))}
      </div>

      <div className="flex gap-2">
        {tabs.map((item) => (
          <button key={item} type="button" onClick={() => setTab(item)} className={`rounded-lg px-4 py-2 text-sm font-semibold capitalize ${tab === item ? 'bg-blue-600 text-white' : 'border border-gray-200 bg-white text-gray-700'}`}>
            {item}
          </button>
        ))}
      </div>

      {tab === 'trains' && (
        <section className="grid gap-6 lg:grid-cols-2">
          <DataTable title="Trains" rows={trains} columns={[
            ['Train', (row) => `${row.trainNumber} - ${row.trainName}`],
            ['Active', (row) => row.isActive ? 'Yes' : 'No'],
          ]} onEdit={(row) => beginEdit('train', row)} onDelete={(row) => remove('train', row.trainNumber)} />
          <JsonCreate title="Create train" placeholder={'{\n  "trainNumber": "12345",\n  "trainName": "Example Express"\n}'} onSubmit={(event) => submitJson(event, 'train')} />
          {editing?.type === 'train' && <JsonEdit title={`Update train ${editing.id}`} value={editPayload} onChange={setEditPayload} onSubmit={updateJson} onCancel={() => setEditing(null)} />}
        </section>
      )}

      {tab === 'stations' && (
        <section className="grid gap-6 lg:grid-cols-2">
          <DataTable title="Stations" rows={stations} columns={[
            ['Station', (row) => `${row.stationCode} - ${row.stationName}`],
            ['Location', (row) => [row.city, row.state].filter(Boolean).join(', ') || '—'],
          ]} onEdit={(row) => beginEdit('station', row)} onDelete={(row) => remove('station', row.stationCode)} />
          <JsonCreate title="Create station" placeholder={'{\n  "stationCode": "NDLS",\n  "stationName": "New Delhi",\n  "city": "New Delhi",\n  "state": "Delhi"\n}'} onSubmit={(event) => submitJson(event, 'station')} />
          {editing?.type === 'station' && <JsonEdit title={`Update station ${editing.id}`} value={editPayload} onChange={setEditPayload} onSubmit={updateJson} onCancel={() => setEditing(null)} />}
        </section>
      )}

      {tab === 'schedules' && (
        <section className="grid gap-6 lg:grid-cols-2">
          <DataTable title="Schedules" rows={schedules} columns={[
            ['Train', (row) => row.trainId?.trainName || row.trainId?.trainNumber || row.trainId],
            ['Date', (row) => row.journeyDate ? new Date(row.journeyDate).toLocaleDateString() : '—'],
            ['Status', (row) => row.scheduleStatus],
          ]} onEdit={(row) => beginEdit('schedule', row)} onDelete={(row) => remove('schedule', row._id)} />
          <JsonCreate title="Create schedule" placeholder={'{\n  "trainId": "<MongoDB train id>",\n  "journeyDate": "2026-12-25",\n  "departureTime": "08:00",\n  "arrivalTime": "18:00",\n  "scheduleStatus": "active"\n}'} onSubmit={(event) => submitJson(event, 'schedule')} />
          {editing?.type === 'schedule' && <JsonEdit title={`Update schedule ${editing.id}`} value={editPayload} onChange={setEditPayload} onSubmit={updateJson} onCancel={() => setEditing(null)} />}
        </section>
      )}
    </div>
  );
}

function DataTable({ title, rows, columns, onEdit, onDelete }) {
  return (
    <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white">
      <h2 className="border-b border-gray-100 px-5 py-4 text-lg font-bold text-gray-900">{title}</h2>
      {rows.length === 0 ? (
        <p className="p-5 text-sm text-gray-500">No records.</p>
      ) : rows.map((row) => (
        <div key={row._id} className="flex items-center justify-between gap-4 border-b border-gray-100 px-5 py-4 last:border-b-0">
          <div className="space-y-1">
            {columns.map(([label, getValue]) => (
              <p key={label} className="text-sm text-gray-700"><span className="font-semibold">{label}: </span>{getValue(row)}</p>
            ))}
          </div>
          <div className="flex shrink-0 gap-2">
            <button type="button" onClick={() => onEdit(row)} className="rounded-lg border border-blue-200 px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50">Edit</button>
            <button type="button" onClick={() => onDelete(row)} className="rounded-lg border border-red-200 px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50">Delete</button>
          </div>
        </div>
      ))}
    </div>
  );
}

function JsonEdit({ title, value, onChange, onSubmit, onCancel }) {
  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-blue-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-bold text-gray-900">{title}</h2>
      <textarea
        value={value}
        onChange={(event) => onChange(event.target.value)}
        rows={10}
        className="w-full rounded-xl border border-gray-300 px-4 py-3 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500"
      />
      <div className="mt-4 flex gap-3">
        <button type="submit" className="rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500">Save changes</button>
        <button type="button" onClick={onCancel} className="rounded-xl border border-gray-300 px-5 py-3 font-semibold text-gray-700 hover:bg-gray-50">Cancel</button>
      </div>
    </form>
  );
}

function JsonCreate({ title, placeholder, onSubmit }) {
  return (
    <form onSubmit={onSubmit} className="rounded-2xl border border-gray-200 bg-white p-5">
      <h2 className="mb-4 text-lg font-bold text-gray-900">{title}</h2>
      <textarea name="payload" rows={12} placeholder={placeholder} className="w-full rounded-xl border border-gray-300 px-4 py-3 font-mono text-sm outline-none focus:ring-2 focus:ring-blue-500" />
      <button type="submit" className="mt-4 rounded-xl bg-blue-600 px-5 py-3 font-semibold text-white hover:bg-blue-500">Create</button>
    </form>
  );
}
