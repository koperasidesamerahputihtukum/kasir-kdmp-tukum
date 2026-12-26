import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  AuthStatusResponse,
  ChangePasswordPayload,
  LoginPayload,
  SafeUser,
  SetupAdminPayload,
} from '../../../shared/types/index.ts';
import { apiFetch } from '../services/api';

interface AuthContextValue {
  user: SafeUser | null;
  needsAdminSetup: boolean;
  loading: boolean;
  error: string | null;
  refreshAuth: () => Promise<void>;
  setupAdmin: (payload: SetupAdminPayload) => Promise<SafeUser>;
  login: (payload: LoginPayload) => Promise<SafeUser>;
  logout: () => Promise<void>;
  changePassword: (payload: ChangePasswordPayload) => Promise<SafeUser>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<SafeUser | null>(null);
  const [needsAdminSetup, setNeedsAdminSetup] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshAuth = useCallback(async () => {
    setError(null);
    try {
      const status = await apiFetch<AuthStatusResponse>('/api/auth/status');
      setNeedsAdminSetup(status.needsAdminSetup);
      setUser(status.user);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memeriksa status server lokal.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshAuth();
  }, [refreshAuth]);

  const setupAdmin = useCallback(async (payload: SetupAdminPayload) => {
    const res = await apiFetch<{ user: SafeUser }>('/api/auth/setup-admin', {
      method: 'POST',
      body: payload,
    });
    setNeedsAdminSetup(false);
    setUser(res.user);
    return res.user;
  }, []);

  const login = useCallback(async (payload: LoginPayload) => {
    const res = await apiFetch<{ user: SafeUser }>('/api/auth/login', {
      method: 'POST',
      body: payload,
    });
    setUser(res.user);
    return res.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } finally {
      setUser(null);
    }
  }, []);

  const changePassword = useCallback(async (payload: ChangePasswordPayload) => {
    const res = await apiFetch<{ user: SafeUser }>('/api/auth/change-password', {
      method: 'POST',
      body: payload,
    });
    setUser(res.user);
    return res.user;
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        needsAdminSetup,
        loading,
        error,
        refreshAuth,
        setupAdmin,
        login,
        logout,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return ctx;
}
