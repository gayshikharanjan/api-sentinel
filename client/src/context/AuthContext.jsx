import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { authService, getStoredUser, getToken, setStoredUser, setToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getStoredUser());
  const [loading, setLoading] = useState(() => !!getToken());

  useEffect(() => {
    if (!getToken()) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    authService
      .me()
      .then((res) => {
        if (cancelled) return;
        setUser(res.data.user);
        setStoredUser(res.data.user);
      })
      .catch(() => {
        if (cancelled) return;
        setToken(null);
        setStoredUser(null);
        setUser(null);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    isAuthenticated: !!user,
    async login(email, password) {
      const res = await authService.login({ email, password });
      setToken(res.data.token);
      setStoredUser(res.data.user);
      setUser(res.data.user);
      return res.data.user;
    },
    async register(name, email, password) {
      const res = await authService.register({ name, email, password });
      setToken(res.data.token);
      setStoredUser(res.data.user);
      setUser(res.data.user);
      return res.data.user;
    },
    logout() {
      setToken(null);
      setStoredUser(null);
      setUser(null);
    },
  }), [user, loading]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
