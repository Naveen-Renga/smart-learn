import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('smartlearn_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistAuth = (nextUser, token) => {
    if (token) localStorage.setItem('smartlearn_token', token);
    if (nextUser) localStorage.setItem('smartlearn_user', JSON.stringify(nextUser));
    setUser(nextUser);
  };

  const clearAuth = useCallback(() => {
    localStorage.removeItem('smartlearn_token');
    localStorage.removeItem('smartlearn_user');
    setUser(null);
  }, []);

  useEffect(() => {
    const token = localStorage.getItem('smartlearn_token');
    if (!token) {
      setLoading(false);
      return;
    }
    authService
      .me()
      .then((freshUser) => {
        localStorage.setItem('smartlearn_user', JSON.stringify(freshUser));
        setUser(freshUser);
      })
      .catch(() => {
        clearAuth();
      })
      .finally(() => setLoading(false));
  }, [clearAuth]);

  useEffect(() => {
    const onUnauthorized = () => clearAuth();
    window.addEventListener('smartlearn:unauthorized', onUnauthorized);
    return () => window.removeEventListener('smartlearn:unauthorized', onUnauthorized);
  }, [clearAuth]);

  const login = async (email, password) => {
    const data = await authService.login({ email, password });
    persistAuth(data.user, data.token);
    return data.user;
  };

  const register = async (payload) => {
    const data = await authService.register(payload);
    persistAuth(data.user, data.token);
    return data.user;
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch {
      // Clear local session regardless of network response
    }
    clearAuth();
  };

  const updateUserLocal = (updatedUser) => {
    if (updatedUser) {
      localStorage.setItem('smartlearn_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUserLocal }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
