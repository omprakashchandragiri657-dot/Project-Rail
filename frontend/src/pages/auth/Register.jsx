import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { register } from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const Register = () => {
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { login: authLogin } = useAuth();

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await register({
        name: form.name,
        email: form.email,
        password: form.password,
        phone: form.phone,
      });
      const { user, token } = response.data;
      authLogin(token, user);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center bg-slate-50 px-4">
      <Card className="w-full max-w-md">
        <Card.Header className="pb-6">
          <h2 className="text-2xl font-bold text-slate-900 text-center">Create Account</h2>
          <p className="text-sm text-slate-600 text-center mt-2">
            Join RailReserve today
          </p>
        </Card.Header>
        <Card.Body>
          {error && (
            <div className="mb-4 p-3 rounded bg-red-50 text-red-700 text-sm border border-red-100">
              {error}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              id="name"
              label="Full Name"
              type="text"
              placeholder="John Doe"
              name="name"
              value={form.name}
              onChange={handleChange}
              required
            />
            <Input
              id="email"
              label="Email"
              type="email"
              placeholder="name@example.com"
              name="email"
              value={form.email}
              onChange={handleChange}
              required
            />
            <Input
              id="phone"
              label="Phone"
              type="tel"
              placeholder="+1 234 567 8900"
              name="phone"
              value={form.phone}
              onChange={handleChange}
            />
            <Input
              id="password"
              label="Password"
              type="password"
              placeholder="••••••••"
              name="password"
              value={form.password}
              onChange={handleChange}
              required
            />
            <Button
              type="submit"
              variant="primary"
              className="w-full py-3"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Register'}
            </Button>
          </form>
        </Card.Body>
        <Card.Footer className="text-center">
          <p className="text-sm text-slate-600">
            Already have an account?{' '}
            <Link to="/login" className="text-blue-600 hover:text-blue-700 font-medium">
              Sign In
            </Link>
          </p>
        </Card.Footer>
      </Card>
    </div>
  );
};

export default Register;