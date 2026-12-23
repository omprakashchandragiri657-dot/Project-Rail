import { User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export default function Profile() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <h1 className="text-3xl font-black text-gray-900">Profile</h1>
        <p className="mt-1 text-gray-600">Your TRIPSTER account information.</p>
      </div>
      <div className="rounded-2xl border border-gray-200 bg-white p-8">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-blue-100">
          <User className="h-8 w-8 text-blue-600" />
        </div>
        <dl className="space-y-4">
          <div>
            <dt className="text-sm text-gray-500">Name</dt>
            <dd className="mt-1 font-semibold text-gray-900">{user?.name || 'Traveler'}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Email</dt>
            <dd className="mt-1 font-semibold text-gray-900">{user?.email || '—'}</dd>
          </div>
          <div>
            <dt className="text-sm text-gray-500">Role</dt>
            <dd className="mt-1 font-semibold capitalize text-gray-900">{user?.role || 'Customer'}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
}
