'use client';
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const router = useRouter();
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState(null);

  const fetchUser = useCallback(async (t) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        return data.user;
      } else {
        logout();
      }
    } catch {
      logout();
    }
    return null;
  }, []);

  useEffect(() => {
    const stored = localStorage.getItem('token');
    if (stored) {
      setToken(stored);
      fetchUser(stored).finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [fetchUser]);

  const login = useCallback((newToken, userData) => {
    localStorage.setItem('token', newToken);
    document.cookie = `rd_token=${newToken}; path=/; max-age=${30 * 24 * 60 * 60}; SameSite=Lax`;
    setToken(newToken);
    setUser(userData);
  }, []);

  const logout = useCallback(() => {
    // clear auth storage and session items used during signup/verify
    localStorage.removeItem('token');
    sessionStorage.removeItem('verify_email');
    sessionStorage.removeItem('dev_otp');
    document.cookie = 'rd_token=; path=/; max-age=0';
    setToken(null);
    setUser(null);
    // redirect to login so user doesn't stay on protected pages
    try { router.push('/login'); } catch (e) { window.location.href = '/login'; }
  }, [router]);

  const updateUser = useCallback((updates) => {
    setUser(prev => prev ? { ...prev, ...updates } : prev);
  }, []);

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, updateUser, fetchUser: () => token && fetchUser(token) }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
