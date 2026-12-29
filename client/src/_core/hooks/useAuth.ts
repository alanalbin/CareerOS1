import { startLogin } from "@/const";
import { trpc } from "@/lib/trpc";
import { useCallback, useEffect, useMemo, useState } from "react";

type UseAuthOptions = {
  redirectOnUnauthenticated?: boolean;
  redirectPath?: string;
};

export const normalizeUser = (raw: any) => {
  if (!raw || typeof raw !== "object") return null;
  const email = typeof raw.email === "string" && raw.email.trim() ? raw.email.trim() : "user@careeros.app";
  const fallbackName = email.split("@")[0].split(/[._-]+/)[0] || "User";
  const firstName =
    typeof raw.firstName === "string" && raw.firstName.trim()
      ? raw.firstName.trim()
      : fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1);
  const lastName = typeof raw.lastName === "string" ? raw.lastName.trim() : "";
  const rawRole = typeof raw.role === "string" ? raw.role.toUpperCase() : "STUDENT";
  const role =
    rawRole === "COLLEGE_ADMIN" || rawRole === "COLLEGE"
      ? "COLLEGE_ADMIN"
      : rawRole === "RECRUITER"
      ? "RECRUITER"
      : "STUDENT";

  return {
    ...raw,
    email,
    firstName,
    lastName,
    role,
  };
};

export const getPersistedUser = () => {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem("careeros_user");
    return raw ? normalizeUser(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

export const setPersistedUser = (_user: any, _token?: string) => {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("careeros_user");
    localStorage.removeItem("careeros_token");
    localStorage.removeItem("careeros_accounts");
    window.dispatchEvent(new Event("careeros:auth-change"));
  } catch {}
};

export function useAuth(_options?: UseAuthOptions) {
  // Auth & static users are intentionally cleared while a new login flow is designed
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      localStorage.removeItem("careeros_user");
      localStorage.removeItem("careeros_token");
      localStorage.removeItem("careeros_accounts");
    } catch {}
  }, []);

  const logout = useCallback(async () => {
    if (typeof window !== "undefined") {
      try {
        localStorage.removeItem("careeros_user");
        localStorage.removeItem("careeros_token");
        localStorage.removeItem("careeros_github");
        localStorage.removeItem("careeros_linkedin");
        localStorage.removeItem("careeros_accounts");
      } catch {}
      window.location.href = "/";
    }
  }, []);

  return {
    user: null as any,
    profile: null as any,
    loading: false,
    error: null as any,
    isAuthenticated: false,
    refresh: async () => ({}),
    logout,
  };
}
