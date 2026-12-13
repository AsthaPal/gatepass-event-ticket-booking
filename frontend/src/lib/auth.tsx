import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { api, tokenStore } from "./api";
import type { User } from "./types";

interface AuthState {
  user: User | null;
  /** True while we check a saved token on first load. */
  checking: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(() => Boolean(tokenStore.get()));

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    if (!tokenStore.get()) return;
    api
      .me()
      .then(({ user }) => setUser(user))
      .catch(() => tokenStore.clear())
      .finally(() => setChecking(false));
  }, []);

  // Any 401 on an authenticated request signs the user out.
  useEffect(() => {
    window.addEventListener("gatepass:signed-out", logout);
    return () => window.removeEventListener("gatepass:signed-out", logout);
  }, [logout]);

  const value = useMemo<AuthState>(
    () => ({
      user,
      checking,
      logout,
      login: async (email, password) => {
        const res = await api.login({ email, password });
        tokenStore.set(res.token);
        setUser(res.user);
      },
      register: async (name, email, password) => {
        const res = await api.register({ name, email, password });
        tokenStore.set(res.token);
        setUser(res.user);
      },
    }),
    [user, checking, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
