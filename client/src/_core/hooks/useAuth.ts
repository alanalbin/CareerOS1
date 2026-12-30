import { useCallback, useEffect, useState } from "react";
import { clearGoogleSession, getStoredGoogleUser, type GoogleUser } from "@/lib/googleAuth";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export const getPersistedUser = (): GoogleUser | null => getStoredGoogleUser();

export const setPersistedUser = (_user: any, _token?: string) => {
  if (!_user) {
    clearGoogleSession();
  }
};

export function useAuth(_options?: UseAuthOptions) {
  const [user, setUser] = useState<GoogleUser | null>(() => getStoredGoogleUser());

  useEffect(() => {
    const sync = () => setUser(getStoredGoogleUser());
    sync();
    window.addEventListener("careeros:auth-change", sync);
    window.addEventListener("hashchange", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:auth-change", sync);
      window.removeEventListener("hashchange", sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  const logout = useCallback(async () => {
    clearGoogleSession();
    setUser(null);
    if (typeof window !== "undefined") {
      window.location.href = "/";
    }
  }, []);

  return {
    user,
    profile: null as any,
    loading: false,
    error: null as any,
    isAuthenticated: Boolean(user),
    refresh: async () => ({}),
    logout,
  };
}
