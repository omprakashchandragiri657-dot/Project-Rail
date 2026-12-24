import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { registerSchema } from '../../utils/validation';
import { useAuth } from '../../context/AuthContext';
import Button from '../../components/Button';
import Input from '../../components/Input';
import { UserPlus, ArrowRight } from 'lucide-react';

export default function Register() {
  const navigate = useNavigate();
  const { register: authRegister, loading: authLoading } = useAuth();
  const [error, setError] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (data) => {
    setError('');
    try {
      await authRegister({
        name: data.fullName,
        email: data.email,
        phone: data.phone,
        password: data.password,
        role: 'customer',
      });
      navigate('/login', { state: { email: data.email } });
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please try again.');
    }
  };

  return (
    <div className="mx-auto w-full max-w-2xl overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-xl">
      <div className="bg-gradient-to-br from-blue-600 via-violet-600 to-orange-600 p-6 text-white sm:p-10">
        <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center mb-4">
          <UserPlus className="w-5 h-5" />
        </div>
        <h2 className="text-2xl font-bold mb-2">Create your account</h2>
        <p className="text-blue-100">Join TRIPSTER and start booking trains</p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 p-6 sm:p-10">
        {error && (
          <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="grid gap-1 sm:grid-cols-2 sm:gap-5">
          <Input
            id="fullName"
            label="Full name"
            placeholder="John Doe"
            {...register('fullName')}
            error={errors.fullName?.message}
          />
          <Input
            id="email"
            label="Email address"
            type="email"
            placeholder="name@example.com"
            {...register('email')}
            error={errors.email?.message}
          />
        </div>

        <Input
          id="phone"
          label="Phone number"
          type="tel"
          placeholder="+91 98765 43210"
          {...register('phone')}
          error={errors.phone?.message}
        />

        <Input
          id="password"
          label="Password"
          type="password"
          placeholder="••••••••"
          {...register('password')}
          error={errors.password?.message}
        />

        <Input
          id="confirmPassword"
          label="Confirm password"
          type="password"
          placeholder="••••••••"
          {...register('confirmPassword')}
          error={errors.confirmPassword?.message}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          loading={isSubmitting || authLoading}
        >
          {isSubmitting ? 'Creating account...' : 'Create account'}
          <ArrowRight className="w-4 h-4 ml-2" />
        </Button>
      </form>

      <div className="p-6 border-t border-gray-100 text-center">
        <p className="text-sm text-gray-600">
          Already have an account?{' '}
          <Link to="/login" className="text-blue-600 hover:text-blue-500 font-semibold">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}