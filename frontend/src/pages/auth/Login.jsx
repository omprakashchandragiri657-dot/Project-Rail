import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema } from '../../utils/validation';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { Mail, Lock, ShieldAlert, User, ArrowRight } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();
  const { login, isAdmin, isCustomer, loading: authLoading } = useAuth();
  const [role, setRole] = useState('customer');
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', role: 'customer' },
  });

  const onSubmit = async (data) => {
    setError('');
    try {
      await login({ email: data.email, password: data.password, role: data.role });
      if (data.role === 'admin') {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/dashboard', { replace: true });
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Invalid email or password');
    }
  };

  const isWatchingRole = watch('role');

  return (
    <div className="bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden">
      {/* Left: Branding */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-blue-600 via-violet-600 to-orange-600 p-12 text-white flex-col justify-between">
        <div>
          <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mb-6">
            <User className="w-5 h-5" />
          </div>
          <h1 className="text-3xl font-black mb-2">TRIPSTER</h1>
          <p className="text-blue-100 text-lg">
            Rail Reservation Portal
          </p>
        </div>
        <div className="mt-12">
          <div className="flex items-center gap-4 text-blue-100">
            <ShieldAlert className="w-5 h-5" />
            <span className="text-sm">Secure &amp; trusted booking</span>
          </div>
        </div>
      </div>

      {/* Right: Form */}
      <div className="lg:w-1/2 p-12 flex flex-col justify-center">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Welcome back</h2>
          <p className="text-gray-600">
            Sign in to your {role === 'admin' ? 'admin' : 'customer'} account
          </p>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-100 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Account type
              </label>
              <div className="flex gap-4">
                {['customer', 'admin'].map((r) => (
                  <label key={r} className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="radio"
                      value={r}
                      {...register('role')}
                      checked={isWatchingRole === r}
                      onChange={() => {
                        setRole(r);
                        setValue('role', r);
                      }}
                      className="w-4 h-4 text-blue-600 focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700 capitalize">
                      {r}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          </div>

          <Input
            id="email"
            label="Email address"
            type="email"
            placeholder="name@example.com"
            {...register('email')}
            error={errors.email?.message}
          />

          <Input
            id="password"
            label="Password"
            type="password"
            placeholder="••••••••"
            {...register('password')}
            error={errors.password?.message}
          />

          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="w-full"
            loading={isSubmitting || authLoading}
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
            <ArrowRight className="w-4 h-4 ml-2" />
          </Button>
        </form>

        <div className="mt-8 flex items-center justify-between text-sm">
          <p className="text-gray-600">
            Don't have an account?{' '}
            <Link to="/register" className="text-blue-600 hover:text-blue-500 font-semibold">
              Create account
            </Link>
          </p>
          <Link
            to="/forgot-password"
            className="text-blue-600 hover:text-blue-500 font-semibold"
          >
            Forgot password?
          </Link>
        </div>
      </div>
    </div>
  );
}