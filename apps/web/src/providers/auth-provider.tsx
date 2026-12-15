'use client';

import { AuthUser, LoginInput, PublicRegisterInput } from '@stylehub/shared';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { apiClient, setAccessToken } from '@/lib/api-client';
import { getDashboardPathForRole } from '@/lib/utils';

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  login: (input: LoginInput) => Promise<AuthUser>;
  register: (input: PublicRegisterInput) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const router = useRouter();
  const queryClient = useQueryClient();

  const restoreSession = useCallback(async () => {
    try {
      const refreshRes = await apiClient.auth.refresh();
      setAccessToken(refreshRes.data.accessToken);
      const meRes = await apiClient.auth.me();
      setUser(meRes.data);
    } catch {
      setAccessToken(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void restoreSession();
  }, [restoreSession]);

  const login = useCallback(
    async (input: LoginInput) => {
      const res = await apiClient.auth.login(input);
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      queryClient.clear();
      router.push(getDashboardPathForRole(res.data.user.role));
      return res.data.user;
    },
    [queryClient, router],
  );

  const register = useCallback(
    async (input: PublicRegisterInput) => {
      const res = await apiClient.auth.register(input);
      setAccessToken(res.data.accessToken);
      setUser(res.data.user);
      queryClient.clear();
      router.push(getDashboardPathForRole(res.data.user.role));
      return res.data.user;
    },
    [queryClient, router],
  );

  const logout = useCallback(async () => {
    try {
      await apiClient.auth.logout();
    } finally {
      setAccessToken(null);
      setUser(null);
      queryClient.clear();
      router.push('/login');
    }
  }, [queryClient, router]);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiClient.auth.me();
      setUser(me.data);
    } catch {
      // Keep current state if refresh fails transiently
    }
  }, []);

  return (
    <AuthContext.Provider
      value={{ user, isLoading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
