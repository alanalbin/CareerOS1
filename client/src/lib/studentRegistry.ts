export type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";

export interface RegisteredStudent {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  department: string;
  role: string;
  institution: string;
  graduationYear?: number;
  readinessScore: number;
  placementReadiness: number;
  skills: string[];
  githubUsername?: string;
  githubRepos: number;
  linkedinConnected: boolean;
  verifiedEvidence: number;
  totalEvidence: number;
  recruiterVisibility: "CONSENTED" | "PRIVATE";
  approvalStatus: ApprovalStatus;
  registeredAt: string;
  updatedAt: string;
  approvedAt?: string;
}

export interface RecruiterJob {
  id: number;
  title: string;
  description: string;
  location: string;
  requiredSkills: string[];
  minReadiness: number;
  employmentType: string;
  experienceLevel: string;
  status: string;
  createdAt: string;
}

export const REGISTRY_KEY = "careeros_students_registry";
export const JOBS_KEY = "careeros_jobs";

function readArray<T>(key: string): T[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeArray<T>(key: string, items: T[], eventName: string): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(key, JSON.stringify(items));
    window.dispatchEvent(new Event(eventName));
  } catch {}
}

export function getRegisteredStudents(): RegisteredStudent[] {
  return readArray<RegisteredStudent>(REGISTRY_KEY);
}

export function getStudentApprovalRecord(email?: string | null): RegisteredStudent | null {
  if (!email) return null;
  const target = email.trim().toLowerCase();
  return getRegisteredStudents().find((s) => s.email.toLowerCase() === target) || null;
}

export function upsertRegisteredStudent(input: {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  department?: string;
  role?: string;
  institution?: string;
  graduationYear?: number;
  readinessScore: number;
  placementReadiness: number;
  skills: string[];
  githubUsername?: string;
  githubRepos: number;
  linkedinConnected: boolean;
  verifiedEvidence: number;
  totalEvidence: number;
  recruiterVisibility?: "CONSENTED" | "PRIVATE";
}): RegisteredStudent {
  const list = getRegisteredStudents();
  const normalizedEmail = input.email.trim().toLowerCase();
  const now = new Date().toISOString();
  const existingIdx = list.findIndex((s) => s.email.toLowerCase() === normalizedEmail);

  if (existingIdx >= 0) {
    const existing = list[existingIdx];
    const updated: RegisteredStudent = {
      ...existing,
      id: existing.id || input.id,
      name: input.name || existing.name,
      email: input.email.trim(),
      avatarUrl: input.avatarUrl ?? existing.avatarUrl,
      department: input.department || existing.department || "General",
      role: input.role || existing.role || "Software Engineer",
      institution: input.institution || existing.institution || "Partner Institution",
      graduationYear: input.graduationYear ?? existing.graduationYear,
      readinessScore: input.readinessScore,
      placementReadiness: input.placementReadiness,
      skills: input.skills,
      githubUsername: input.githubUsername,
      githubRepos: input.githubRepos,
      linkedinConnected: input.linkedinConnected,
      verifiedEvidence: input.verifiedEvidence,
      totalEvidence: input.totalEvidence,
      recruiterVisibility: input.recruiterVisibility ?? existing.recruiterVisibility,
      updatedAt: now,
    };
    list[existingIdx] = updated;
    writeArray(REGISTRY_KEY, list, "careeros:registry-change");
    return updated;
  }

  const created: RegisteredStudent = {
    id: input.id || `stu-${Date.now()}`,
    name: input.name || input.email.split("@")[0],
    email: input.email.trim(),
    avatarUrl: input.avatarUrl,
    department: input.department || "General",
    role: input.role || "Software Engineer",
    institution: input.institution || "Partner Institution",
    graduationYear: input.graduationYear,
    readinessScore: input.readinessScore,
    placementReadiness: input.placementReadiness,
    skills: input.skills,
    githubUsername: input.githubUsername,
    githubRepos: input.githubRepos,
    linkedinConnected: input.linkedinConnected,
    verifiedEvidence: input.verifiedEvidence,
    totalEvidence: input.totalEvidence,
    recruiterVisibility: input.recruiterVisibility ?? "CONSENTED",
    approvalStatus: "PENDING",
    registeredAt: now,
    updatedAt: now,
  };
  list.unshift(created);
  writeArray(REGISTRY_KEY, list, "careeros:registry-change");
  return created;
}

export function setStudentApprovalStatus(
  studentIdOrEmail: string,
  status: ApprovalStatus
): RegisteredStudent | null {
  const list = getRegisteredStudents();
  const key = String(studentIdOrEmail).trim().toLowerCase();
  const idx = list.findIndex(
    (s) => String(s.id).toLowerCase() === key || s.email.toLowerCase() === key
  );
  if (idx < 0) return null;

  const now = new Date().toISOString();
  const updated: RegisteredStudent = {
    ...list[idx],
    approvalStatus: status,
    updatedAt: now,
    approvedAt: status === "APPROVED" ? now : list[idx].approvedAt,
  };
  list[idx] = updated;
  writeArray(REGISTRY_KEY, list, "careeros:registry-change");
  return updated;
}

export function getApprovedRecruiterCandidates(): RegisteredStudent[] {
  return getRegisteredStudents().filter((s) => s.approvalStatus === "APPROVED");
}

export function getRecruiterJobs(): RecruiterJob[] {
  return readArray<RecruiterJob>(JOBS_KEY);
}

export function addRecruiterJob(input: {
  title: string;
  description: string;
  location: string;
  requiredSkills: string[];
  minReadiness: number;
}): RecruiterJob {
  const list = getRecruiterJobs();
  const created: RecruiterJob = {
    id: Date.now(),
    title: input.title,
    description: input.description,
    location: input.location,
    requiredSkills: input.requiredSkills,
    minReadiness: Number(input.minReadiness) || 0,
    employmentType: "FULL_TIME",
    experienceLevel: "ENTRY_LEVEL",
    status: "ACTIVE",
    createdAt: new Date().toISOString(),
  };
  list.unshift(created);
  writeArray(JOBS_KEY, list, "careeros:jobs-change");
  return created;
}
