import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(localStorage.getItem('tripster_token'));
  const [role, setRole] = useState(localStorage.getItem('tripster_role'));
  const [loading, setLoading] = useState(true);

  /* Restore session on app mount */
  useEffect(() => {
    const initAuth = async () => {
      const storedToken = localStorage.getItem('tripster_token');
      const storedRole = localStorage.getItem('tripster_role');
      if (storedToken) {
        try {
          const res = await authService.me();
          setUser(res.data.user || res.data);
          setToken(storedToken);
          setRole(storedRole);
        } catch (err) {
          localStorage.removeItem('tripster_token');
          localStorage.removeItem('tripster_role');
          setToken(null);
          setRole(null);
        }
      }
      setLoading(false);
    };
    initAuth();
  }, []);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    const data = res.data;
    setToken(data.token);
    setRole(data.role);
    setUser(data.user || data);
    localStorage.setItem('tripster_token', data.token);
    localStorage.setItem('tripster_role', data.role);
    return data;
  }, []);

  const register = useCallback(async (userData) => {
    const res = await authService.register(userData);
    return res.data;
  }, []);

  const logout = useCallback(() => {
    setToken(null);
    setRole(null);
    setUser(null);
    localStorage.removeItem('tripster_token');
    localStorage.removeItem('tripster_role');
  }, []);

  const value = {
    user,
    token,
    role,
    loading,
    isAuthenticated: !!token,
    isAdmin: role === 'admin',
    isCustomer: role === 'customer',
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
