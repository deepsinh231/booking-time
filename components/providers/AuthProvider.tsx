"use client";

import {
  createContext,
  useCallback,
  useContext,
  type ReactNode,
} from "react";
import useSWR from "swr";
import { swrFetcher } from "@/lib/apiClient";
import { apiService, type StaffSession } from "@/lib/services/apiService";

interface AuthMeResponse {
  authenticated: boolean;
  user: StaffSession | null;
}

interface AuthContextValue {
  user: StaffSession | null;
  isLoading: boolean;
  refreshAuth: () => Promise<AuthMeResponse | undefined>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/**
 * Single centralized session store for the entire application.
 * Fetches /api/auth/me once and shares state across Navbar, Admin, and Gate pages.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const { data, isLoading, mutate } = useSWR<AuthMeResponse>(
    "/api/auth/me",
    swrFetcher,
    {
      revalidateOnFocus: false,
      dedupingInterval: 30_000,
      shouldRetryOnError: false,
    }
  );

  const refreshAuth = useCallback(() => mutate(), [mutate]);

  const logout = useCallback(async () => {
    await apiService.auth.logout();
    await mutate({ authenticated: false, user: null }, false);
  }, [mutate]);

  return (
    <AuthContext.Provider
      value={{
        user: data?.user ?? null,
        isLoading,
        refreshAuth,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
}
