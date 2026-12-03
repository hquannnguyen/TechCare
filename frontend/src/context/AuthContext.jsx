import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi, userApi } from '../api/endpoints';

import { ErrorState } from '../components/Feedback';
import { extractErrorMessage } from '../api/axiosClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('techcare_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const [profileError, setProfileError] = useState('');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('techcare_token');
    if (!token) {
      setUser(null);
      localStorage.removeItem('techcare_user');
      setLoading(false);
      return;
    }
    userApi
      .getMe()
      .then((res) => {
        if (!active || localStorage.getItem('techcare_token') !== token) return;
        setUser(res.data);
        localStorage.setItem('techcare_user', JSON.stringify(res.data));
      })
      .catch(error => {
        if (!active) return;
        if (error.response?.status === 401) {
          setUser(null);
        } else {
          setProfileError(extractErrorMessage(error, 'Không thể tải hồ sơ tài khoản.'));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [attempt]);

  useEffect(() => {
    const syncSession = event => {
      if (event.storageArea !== localStorage || (event.key !== 'techcare_token' && event.key !== null)) return;
      const token = localStorage.getItem('techcare_token');
      if (event.key === null && token) return;
      window.location.replace(token ? '/' : '/login');
    };
    window.addEventListener('storage', syncSession);
    return () => window.removeEventListener('storage', syncSession);
  }, []);

  const retryProfile = () => {
    setLoading(true);
    setProfileError('');
    setAttempt(value => value + 1);
  };

  const login = async (credentials) => {
    const res = await authApi.login(credentials);
    const { accessToken, user: userData } = res.data;
    localStorage.setItem('techcare_token', accessToken);
    localStorage.setItem('techcare_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const register = async (payload) => {
    const res = await authApi.register(payload);
    const { accessToken, user: userData } = res.data;
    localStorage.setItem('techcare_token', accessToken);
    localStorage.setItem('techcare_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const logout = async () => {
    const token = localStorage.getItem('techcare_token');
    try {
      await authApi.logout();
    } catch (error) {
      if (error.response?.status !== 401) throw error;
    }
    if (token === localStorage.getItem('techcare_token')) {
      localStorage.removeItem('techcare_token');
      localStorage.removeItem('techcare_user');
      setUser(null);
    }
  };

  const refreshUser = (updated) => {
    setUser(updated);
    localStorage.setItem('techcare_user', JSON.stringify(updated));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, refreshUser }}>
      {profileError ? (
        <main className="min-h-screen grid place-items-center bg-canvas p-4">
          <ErrorState message={profileError} onRetry={retryProfile} />
        </main>
      ) : children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
