import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi, userApi } from '../api/endpoints';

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

  useEffect(() => {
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
        setUser(res.data);
        localStorage.setItem('techcare_user', JSON.stringify(res.data));
      })
      .catch(() => {
        localStorage.removeItem('techcare_token');
        localStorage.removeItem('techcare_user');
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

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
    try {
      await authApi.logout();
    } catch (error) {
      if (error.response?.status !== 401) throw error;
    }
    {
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
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
