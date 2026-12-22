import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('tripster_token'));
  const [loading, setLoading] = useState(true);

  /* Restore session on app mount */
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('tripster_token');
      if (storedToken) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data.user || res.data);
        } catch (err) {
          localStorage.removeItem('tripster_token');
          setToken(null);
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await api.post('/auth/login', credentials);
    const data = res.data;
    setToken(data.token);
    setUser(data.user || data);
    localStorage.setItem('tripster_token', data.token);
    return data;
  }, []);

  const register = useCallback(async (userData) => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('tripster_token');
  }, []);

  const value = {
    user,
    token,
    loading,
    isAuthenticated: !!token,
    login,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
