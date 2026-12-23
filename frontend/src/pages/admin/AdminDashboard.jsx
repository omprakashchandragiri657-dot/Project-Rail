import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { adminService } from '../../services/adminService';
import { Button } from '../../components/Button';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/Card';
import { LoadingSpinner } from '../../components/LoadingSpinner';

export default function AdminDashboard() {
  const { user, isAdmin } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [trains, setTrains] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [stations, setStations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadStats();
    loadUsers();
    loadTrains();
    loadSchedules();
    loadStations();
  }, []);

  const loadStats = async () => {
    setLoading(true);
    try {
      const res = await adminService.getStats();
      setStats(res.data);
    } catch (err) {
      console.error('Failed to load stats:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadUsers = async () => {
    try {
      const res = await adminService.getUsers();
      setUsers(res.data.users || res.data || []);
    } catch (err) {
      console.error('Failed to load users:', err);
    }
  };

  const loadTrains = async () => {
    try {
      const res = await adminService.getTrains();
      setTrains(res.data.trains || res.data || []);
    } catch (err) {
      console.error('Failed to load trains:', err);
    }
  };

  const loadSchedules = async () => {
    try {
      const res = await adminService.getSchedules();
      setSchedules(res.data.schedules || res.data || []);
    } catch (err) {
      console.error('Failed to load schedules:', err);
    }
  };

  const loadStations = async () => {
    try {
      const res = await adminService.getStations();
      setStations(res.data.stations || res.data || []);
    } catch (err) {
      console.error('Failed to load stations:', err);
    }
  };

  const handleScheduleCancel = async (scheduleId) => {
    if (!window.confirm('Are you sure you want to cancel this schedule? All associated bookings will be refunded.')) {
      return;
    }
    setRefreshing(true);
    try {
      await adminService.cancelSchedule(scheduleId);
      loadSchedules();
      loadStats();
    } catch (err) {
      console.error('Failed to cancel schedule:', err);
    } finally {
      setRefreshing(false);
    }
  };