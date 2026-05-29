/**
 * Auth context — JWT stored in secure storage, hydrates user on mount.
 */
import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { storage } from "@/src/utils/storage";

const BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL!;

export type User = {
  id: string;
  name: string;
  email: string;
  role: "user" | "admin";
  onboarded?: boolean;
  createdAt: string;
};

export type Subscription = {
  userId: string;
  plan: "free" | "premium_monthly" | "premium_yearly";
  status: string;
  currentPeriodEnd: string | null;
};

export type ScanUsage = { count: number; limit: number | null; is_premium: boolean };

type AuthState = {
  loading: boolean;
  token: string | null;
  user: User | null;
  subscription: Subscription | null;
  scanUsage: ScanUsage | null;
  signup: (name: string, email: string, password: string) => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogleSession: (sessionId: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  markOnboarded: () => Promise<void>;
};

const Ctx = createContext<AuthState | null>(null);

const TOKEN_KEY = "sproutscan_token";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [scanUsage, setScanUsage] = useState<ScanUsage | null>(null);

  const fetchMe = useCallback(async (jwt: string) => {
    const r = await fetch(`${BACKEND_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${jwt}` } });
    if (!r.ok) throw new Error("auth/me failed");
    const j = await r.json();
    setUser(j.user);
    setSubscription(j.subscription);
    setScanUsage(j.scanUsage);
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await storage.secureGet(TOKEN_KEY, "");
      if (saved) {
        try {
          await fetchMe(saved);
          setToken(saved);
        } catch {
          await storage.secureRemove(TOKEN_KEY);
        }
      }
      setLoading(false);
    })();
  }, [fetchMe]);

  const persist = async (jwt: string) => {
    await storage.secureSet(TOKEN_KEY, jwt);
    setToken(jwt);
    await fetchMe(jwt);
  };

  const signup = async (name: string, email: string, password: string) => {
    const r = await fetch(`${BACKEND_URL}/api/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.detail || "Signup failed");
    await persist(j.token);
  };

  const login = async (email: string, password: string) => {
    const r = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.detail || "Login failed");
    await persist(j.token);
  };

  const loginWithGoogleSession = async (sessionId: string) => {
    const r = await fetch(`${BACKEND_URL}/api/auth/google/session`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId }),
    });
    const j = await r.json();
    if (!r.ok) throw new Error(j.detail || "Google login failed");
    await persist(j.token);
  };

  const logout = async () => {
    await storage.secureRemove(TOKEN_KEY);
    setToken(null);
    setUser(null);
    setSubscription(null);
    setScanUsage(null);
  };

  const refresh = async () => {
    if (token) await fetchMe(token);
  };

  const markOnboarded = async () => {
    if (!token) return;
    await fetch(`${BACKEND_URL}/api/auth/onboarded`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    await refresh();
  };

  return (
    <Ctx.Provider value={{ loading, token, user, subscription, scanUsage, signup, login, loginWithGoogleSession, logout, refresh, markOnboarded }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}

export async function authedFetch(token: string, path: string, init?: RequestInit) {
  const r = await fetch(`${BACKEND_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.headers || {}),
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.detail || `Request failed: ${r.status}`);
  return j;
}
