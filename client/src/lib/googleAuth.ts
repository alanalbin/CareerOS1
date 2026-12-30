import { upsertRegisteredStudent } from "@/lib/studentRegistry";

export interface GoogleUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  fullName: string;
  avatarUrl?: string;
  emailVerified?: boolean;
  provider: "google";
  role: "STUDENT" | "COLLEGE_ADMIN" | "RECRUITER";
}

const GOOGLE_USER_KEY = "careeros_google_user";
const GOOGLE_TOKEN_KEY = "careeros_google_credential";
const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

export const GOOGLE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || "";

export function isGoogleConfigured(): boolean {
  return Boolean(GOOGLE_CLIENT_ID);
}

declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            auto_select?: boolean;
            cancel_on_tap_outside?: boolean;
          }) => void;
          renderButton: (
            parent: HTMLElement,
            options: Record<string, string | number | boolean>
          ) => void;
          prompt: (momentListener?: (notification: any) => void) => void;
          disableAutoSelect: () => void;
        };
      };
    };
  }
}

let gisLoadPromise: Promise<void> | null = null;

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.id) return Promise.resolve();
  if (gisLoadPromise) return gisLoadPromise;

  gisLoadPromise = new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${GIS_SCRIPT_SRC}"]`) as HTMLScriptElement | null;
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Sign-In script.")));
      return;
    }
    const script = document.createElement("script");
    script.src = GIS_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => {
      gisLoadPromise = null;
      reject(new Error("Failed to load Google Sign-In script."));
    };
    document.head.appendChild(script);
  });

  return gisLoadPromise;
}

function decodeJwtPayload(jwt: string): Record<string, any> {
  const clean = jwt.trim();
  const parts = clean.split(".");
  if (parts.length !== 3) {
    throw new Error("Invalid Google credential token.");
  }
  const base64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
  const json = new TextDecoder().decode(bytes);
  return JSON.parse(json);
}

function safeDecodeToken(raw: string): string {
  let token = raw.trim();
  // Strip any extra hash/query params if present
  const ampIdx = token.indexOf("&");
  if (ampIdx > 0 && !token.includes(".")) {
    token = token.slice(0, ampIdx);
  } else if (ampIdx > 0) {
    token = token.slice(0, ampIdx);
  }
  for (let i = 0; i < 2; i++) {
    if (token.includes("%")) {
      try {
        token = decodeURIComponent(token);
      } catch {
        break;
      }
    }
  }
  return token;
}

export function consumeGoogleCredentialFromUrl(): GoogleUser | null {
  if (typeof window === "undefined") return null;
  const hash = window.location.hash || "";
  const search = window.location.search || "";

  let rawToken: string | null = null;
  let fromHash = false;

  if (hash.includes("google_credential=")) {
    const start = hash.indexOf("google_credential=") + "google_credential=".length;
    rawToken = hash.slice(start);
    fromHash = true;
  } else if (search.includes("google_credential=")) {
    const params = new URLSearchParams(search);
    rawToken = params.get("google_credential");
  }

  if (!rawToken) return null;

  try {
    const token = safeDecodeToken(rawToken);
    const user = parseGoogleCredential(token);
    storeGoogleSession(user, token);
    if (fromHash) {
      window.history.replaceState(null, "", "/student");
    } else {
      const next = new URLSearchParams(search);
      next.delete("google_credential");
      const qs = next.toString();
      window.history.replaceState(null, "", `/student${qs ? `?${qs}` : ""}`);
    }
    return user;
  } catch {
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch {}
    return null;
  }
}

export function parseGoogleCredential(credential: string): GoogleUser {
  const payload = decodeJwtPayload(credential);
  if (!payload?.sub || !payload?.email) {
    throw new Error("Google profile is missing required account fields.");
  }
  const fullName = (payload.name || payload.email.split("@")[0] || "").trim();
  const given = (payload.given_name || fullName.split(/\s+/)[0] || "User").trim();
  const family = (payload.family_name || fullName.split(/\s+/).slice(1).join(" ") || "").trim();

  return {
    id: String(payload.sub),
    email: String(payload.email),
    firstName: given,
    lastName: family,
    fullName: fullName || given,
    avatarUrl: typeof payload.picture === "string" ? payload.picture : undefined,
    emailVerified: Boolean(payload.email_verified),
    provider: "google",
    role: "STUDENT",
  };
}

export function getStoredGoogleUser(): GoogleUser | null {
  if (typeof window === "undefined") return null;
  // Synchronously ingest any #google_credential= or ?google_credential= before first React paint
  const fromUrl = consumeGoogleCredentialFromUrl();
  if (fromUrl) return fromUrl;

  try {
    const raw = localStorage.getItem(GOOGLE_USER_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.provider !== "google" || !parsed?.email) return null;
    return parsed as GoogleUser;
  } catch {
    return null;
  }
}

export function storeGoogleSession(user: GoogleUser, credential: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(GOOGLE_USER_KEY, JSON.stringify(user));
    localStorage.setItem(GOOGLE_TOKEN_KEY, credential);
  } catch {}
  try {
    // Register student in the shared College/Recruiter registry (starts as PENDING college approval)
    upsertRegisteredStudent({
      id: user.id,
      name: user.fullName,
      email: user.email,
      avatarUrl: user.avatarUrl,
      department: "General",
      role: "Software Engineer",
      institution: "Career OS Partner Institution",
      readinessScore: 0,
      placementReadiness: 0,
      skills: [],
      githubRepos: 0,
      linkedinConnected: false,
      verifiedEvidence: 0,
      totalEvidence: 0,
      recruiterVisibility: "CONSENTED",
    });
  } catch {}
  try {
    window.dispatchEvent(new Event("careeros:auth-change"));
  } catch {}
}

export function clearGoogleSession(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(GOOGLE_USER_KEY);
    localStorage.removeItem(GOOGLE_TOKEN_KEY);
    localStorage.removeItem("careeros_user");
    localStorage.removeItem("careeros_token");
    localStorage.removeItem("careeros_github");
    localStorage.removeItem("careeros_linkedin");
    localStorage.removeItem("careeros_accounts");
    window.google?.accounts?.id?.disableAutoSelect();
    window.dispatchEvent(new Event("careeros:auth-change"));
  } catch {}
}
