export type OrgRole = "COLLEGE_ADMIN" | "RECRUITER";

export interface OrgAccount {
  id: string;
  role: OrgRole;
  name: string;
  organization: string;
  email: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

export interface OrgSession {
  id: string;
  role: OrgRole;
  name: string;
  organization: string;
  email: string;
  loggedInAt: string;
}

const ORG_ACCOUNTS_KEY = "careeros_org_accounts";
const SESSION_KEY_BY_ROLE: Record<OrgRole, string> = {
  COLLEGE_ADMIN: "careeros_college_session",
  RECRUITER: "careeros_recruiter_session",
};

function readAccounts(): OrgAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(ORG_ACCOUNTS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAccounts(accounts: OrgAccount[]): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ORG_ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {}
}

function generateSalt(): string {
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const input = `${salt}:${password}`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
  }
  return input;
}

function saveSession(session: OrgSession): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(SESSION_KEY_BY_ROLE[session.role], JSON.stringify(session));
    window.dispatchEvent(new Event("careeros:org-auth-change"));
  } catch {}
}

export function getOrgSession(role: OrgRole): OrgSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(SESSION_KEY_BY_ROLE[role]);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OrgSession;
    return parsed?.role === role && parsed?.email ? parsed : null;
  } catch {
    return null;
  }
}

export function clearOrgSession(role: OrgRole): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(SESSION_KEY_BY_ROLE[role]);
    window.dispatchEvent(new Event("careeros:org-auth-change"));
  } catch {}
}

export async function registerOrgAccount(input: {
  role: OrgRole;
  name: string;
  organization: string;
  email: string;
  password: string;
}): Promise<OrgSession> {
  const email = input.email.trim().toLowerCase();
  const name = input.name.trim();
  const organization = input.organization.trim();
  const password = input.password;

  if (!name) throw new Error("Please enter your full name.");
  if (!organization) {
    throw new Error(
      input.role === "COLLEGE_ADMIN"
        ? "Please enter your college or institution name."
        : "Please enter your company or organization name."
    );
  }
  if (!email || !email.includes("@")) {
    throw new Error("Please enter a valid official email address.");
  }
  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters long.");
  }

  const accounts = readAccounts();
  const duplicate = accounts.find(
    (a) => a.email.toLowerCase() === email && a.role === input.role
  );
  if (duplicate) {
    throw new Error("An account with this email already exists for this portal. Please sign in.");
  }

  const salt = generateSalt();
  const passwordHash = await hashPassword(password, salt);
  const account: OrgAccount = {
    id: `${input.role === "COLLEGE_ADMIN" ? "col" : "rec"}-${Date.now()}`,
    role: input.role,
    name,
    organization,
    email,
    passwordHash,
    salt,
    createdAt: new Date().toISOString(),
  };

  accounts.push(account);
  writeAccounts(accounts);

  const session: OrgSession = {
    id: account.id,
    role: account.role,
    name: account.name,
    organization: account.organization,
    email: account.email,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return session;
}

export async function loginOrgAccount(input: {
  role: OrgRole;
  email: string;
  password: string;
}): Promise<OrgSession> {
  const email = input.email.trim().toLowerCase();
  const password = input.password;

  if (!email || !email.includes("@")) {
    throw new Error("Please enter your registered email address.");
  }
  if (!password) {
    throw new Error("Please enter your password.");
  }

  const accounts = readAccounts();
  const match = accounts.find(
    (a) => a.email.toLowerCase() === email && a.role === input.role
  );
  if (!match) {
    throw new Error("No account found with this email for this portal. Please create an account first.");
  }

  const computedHash = await hashPassword(password, match.salt);
  if (computedHash !== match.passwordHash) {
    throw new Error("Incorrect password. Please try again.");
  }

  const session: OrgSession = {
    id: match.id,
    role: match.role,
    name: match.name,
    organization: match.organization,
    email: match.email,
    loggedInAt: new Date().toISOString(),
  };
  saveSession(session);
  return session;
}
