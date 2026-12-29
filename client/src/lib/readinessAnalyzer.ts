import { getStoredGoogleUser } from "@/lib/googleAuth";
import { upsertRegisteredStudent } from "@/lib/studentRegistry";

export const ANALYSIS_STORAGE_KEY = "careeros_analysis";
export const CUSTOM_EVIDENCE_KEY = "careeros_custom_evidence";
export const CONSENT_STORAGE_KEY = "careeros_consent";

export type CheckStatus = "analyzed" | "pending" | "missing";

export interface AnalysisCheck {
  id: "google" | "github" | "linkedin" | "evidence";
  label: string;
  status: CheckStatus;
  detail: string;
  targetTab: string;
  actionLabel?: string;
}

export interface RoadmapAction {
  title: string;
  skill: string;
  time: string;
  reason: string;
}

export interface AnalysisResult {
  analyzedAt: string;
  engine: string;
  aiEnhanced: boolean;
  overallStatus: "complete" | "partial" | "not_started";
  analyzedCount: number;
  totalChecks: number;
  checks: AnalysisCheck[];
  scores: {
    overallScore: number;
    placementReadiness: number;
    technicalScore: number;
    evidenceStrengthScore: number;
    problemSolvingScore: number;
    profileVerificationScore: number;
    profileCompletion: number;
  };
  detectedRole: string;
  detectedSkills: string[];
  summary: string;
  technicalStrengths: string[];
  areasForImprovement: string[];
  recommendedRoles: string[];
  missingSkills: string[];
  recommendedActions: RoadmapAction[];
  learningPriorities: string[];
  evidenceItems: any[];
  recentActivities: { action: string; timestamp: string; icon: string }[];
}

function readJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function getConnectedSources() {
  const google = getStoredGoogleUser();
  const github = readJson<any>("careeros_github");
  const linkedin = readJson<any>("careeros_linkedin");
  const customEvidence = readJson<any[]>(CUSTOM_EVIDENCE_KEY) || [];
  const consent = readJson<string>(CONSENT_STORAGE_KEY) || "PRIVATE";
  return { google, github, linkedin, customEvidence, consent };
}

export function getSavedAnalysis(): AnalysisResult | null {
  return readJson<AnalysisResult>(ANALYSIS_STORAGE_KEY);
}

export function saveAnalysis(result: AnalysisResult): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(ANALYSIS_STORAGE_KEY, JSON.stringify(result));
    const { google, github, linkedin, consent } = getConnectedSources();
    if (google?.email) {
      const ghRepos: any[] = Array.isArray(github?.data?.repos) ? github.data.repos : [];
      const ghRepoCount = Number(github?.data?.public_repos ?? ghRepos.length ?? 0);
      upsertRegisteredStudent({
        id: google.id,
        name: google.fullName || linkedin?.data?.name || github?.data?.name || google.email,
        email: google.email,
        avatarUrl: google.avatarUrl || linkedin?.data?.avatar_url || github?.data?.avatar_url,
        department: github ? `GitHub · @${github.username}` : "General",
        role: result.detectedRole || "Software Engineer",
        institution: "Career OS Partner Institution",
        readinessScore: result.scores.overallScore,
        placementReadiness: result.scores.placementReadiness,
        skills: result.detectedSkills,
        githubUsername: github?.username,
        githubRepos: ghRepoCount,
        linkedinConnected: Boolean(linkedin),
        verifiedEvidence: result.evidenceItems.filter((e) => e.verificationStatus === "VERIFIED").length,
        totalEvidence: result.evidenceItems.length,
        recruiterVisibility: consent === "PRIVATE" ? "PRIVATE" : "CONSENTED",
      });
    }
    window.dispatchEvent(new Event("careeros:analysis-change"));
  } catch {}
}

export function addCustomEvidence(item: {
  title: string;
  type: string;
  source: string;
  sourceUrl?: string;
  description?: string;
  skills?: string[];
}) {
  const existing = readJson<any[]>(CUSTOM_EVIDENCE_KEY) || [];
  const created = {
    id: Date.now(),
    title: item.title,
    type: item.type || "PROJECT",
    source: item.source || "Manual upload",
    sourceUrl: item.sourceUrl || "",
    url: item.sourceUrl || "",
    description: item.description || "",
    skills: item.skills || [],
    verificationStatus: "PENDING",
    verifiedAt: new Date().toISOString(),
  };
  const next = [created, ...existing];
  try {
    localStorage.setItem(CUSTOM_EVIDENCE_KEY, JSON.stringify(next));
  } catch {}
  return created;
}

export function computeReadinessAnalysis(
  overrides?: {
    summary?: string;
    technicalStrengths?: string[];
    areasForImprovement?: string[];
    recommendedRoles?: string[];
    missingSkills?: string[];
    recommendedActions?: RoadmapAction[];
    learningPriorities?: string[];
    engine?: string;
    aiEnhanced?: boolean;
  }
): AnalysisResult {
  const { google, github, linkedin, customEvidence } = getConnectedSources();

  const ghRepos: any[] = Array.isArray(github?.data?.repos) ? github.data.repos : [];
  const ghLangs: string[] = Array.isArray(github?.data?.topLanguages) ? github.data.topLanguages : [];
  const ghRepoCount = Number(github?.data?.public_repos ?? ghRepos.length ?? 0);
  const ghStars = ghRepos.reduce((sum, r) => sum + Number(r.stargazers_count ?? r.stars ?? 0), 0);
  const ghForks = ghRepos.reduce((sum, r) => sum + Number(r.forks_count ?? r.forks ?? 0), 0);
  const ghDescribedRepos = ghRepos.filter(
    (r) => typeof r.description === "string" && r.description.trim().length > 8
  ).length;
  const ghFollowers = Number(github?.data?.followers ?? 0);

  const liSkills: string[] = Array.isArray(linkedin?.data?.skills) ? linkedin.data.skills : [];

  // Build unique skills strictly from real connected sources
  const skillSet = new Set<string>();
  ghLangs.forEach((l) => l && skillSet.add(l));
  liSkills.forEach((s) => s && skillSet.add(s));
  customEvidence.forEach((e) => {
    if (Array.isArray(e?.skills)) {
      e.skills.forEach((s: string) => s && skillSet.add(s));
    }
  });
  const detectedSkills = Array.from(skillSet);
  const lowerSkills = detectedSkills.map((s) => s.toLowerCase());

  // Build real evidence items
  const evidenceItems: any[] = [];
  if (github) {
    evidenceItems.push({
      id: "gh-portfolio",
      title: `GitHub Account (@${github.username})`,
      type: "PROJECT",
      source: "GitHub OAuth",
      sourceUrl: github.profileUrl || `https://github.com/${github.username}`,
      url: github.profileUrl || `https://github.com/${github.username}`,
      skills: ghLangs.slice(0, 6),
      verificationStatus: "VERIFIED",
      verifiedAt: github.connectedAt || new Date().toISOString(),
    });
    ghRepos.slice(0, 6).forEach((repo, idx) => {
      evidenceItems.push({
        id: `gh-repo-${repo.name || idx}`,
        title: repo.name,
        type: "PROJECT",
        source: "GitHub",
        sourceUrl: repo.html_url || `https://github.com/${github.username}/${repo.name}`,
        url: repo.html_url || `https://github.com/${github.username}/${repo.name}`,
        skills: repo.language && repo.language !== "Other" ? [repo.language] : [],
        verificationStatus: "VERIFIED",
        verifiedAt: github.connectedAt || new Date().toISOString(),
      });
    });
  }
  if (linkedin) {
    evidenceItems.push({
      id: "li-identity",
      title: `LinkedIn Verified Profile (${linkedin.data?.name || linkedin.username})`,
      type: "CERTIFICATE",
      source: "LinkedIn OAuth",
      sourceUrl: linkedin.profileUrl || "",
      url: linkedin.profileUrl || "",
      skills: liSkills,
      verificationStatus: "VERIFIED",
      verifiedAt: linkedin.connectedAt || new Date().toISOString(),
    });
  }
  customEvidence.forEach((ev) => evidenceItems.push(ev));

  // Real deterministic pillar scores (0 when nothing is connected)
  const technicalScore = github
    ? Math.min(
        100,
        Math.round(
          Math.min(ghRepoCount, 15) * 3.2 +
            Math.min(ghLangs.length, 6) * 6.5 +
            Math.min(ghDescribedRepos, 8) * 1.6
        )
      )
    : 0;

  const evidenceStrengthScore = Math.min(
    100,
    Math.round(
      (github ? 35 : 0) +
        (linkedin ? 30 : 0) +
        (google ? 15 : 0) +
        Math.min(customEvidence.length, 4) * 5
    )
  );

  const problemSolvingScore = github
    ? Math.min(
        100,
        Math.round(
          Math.min(ghRepoCount, 12) * 3.5 +
            Math.min(ghStars, 25) * 1.2 +
            Math.min(ghForks, 15) * 1.2 +
            Math.min(ghFollowers, 20) * 0.5 +
            (ghRepos.length > 0 ? Math.round((ghDescribedRepos / ghRepos.length) * 15) : 0)
        )
      )
    : 0;

  // Identity / profile verification pillar (honest: no fake academic GPA)
  let nameMatch = false;
  if (google && linkedin) {
    const gName = (google.fullName || "").toLowerCase().trim();
    const lName = (linkedin.data?.name || "").toLowerCase().trim();
    const gEmail = (google.email || "").toLowerCase().trim();
    const lEmail = (linkedin.data?.email || "").toLowerCase().trim();
    nameMatch =
      (Boolean(gEmail) && gEmail === lEmail) ||
      (Boolean(gName) && Boolean(lName) && (gName.includes(lName) || lName.includes(gName)));
  }

  const profileVerificationScore = Math.min(
    100,
    (google ? 35 : 0) +
      (linkedin ? 35 : 0) +
      (github ? 20 : 0) +
      (nameMatch ? 10 : 0)
  );

  const overallScore = Math.round(
    technicalScore * 0.35 +
      evidenceStrengthScore * 0.25 +
      problemSolvingScore * 0.2 +
      profileVerificationScore * 0.2
  );

  const placementReadiness = Math.min(
    100,
    Math.round(
      overallScore * 0.8 +
        (github && ghRepoCount >= 3 ? 10 : 0) +
        (linkedin ? 10 : 0)
    )
  );

  const profileCompletion = Math.min(
    100,
    (google ? 25 : 0) +
      (github ? 30 : 0) +
      (linkedin ? 25 : 0) +
      (customEvidence.length > 0 ? 20 : 0)
  );

  // Analysis completeness checklist
  const checks: AnalysisCheck[] = [
    {
      id: "google",
      label: "Google Identity",
      status: google ? "analyzed" : "missing",
      detail: google
        ? `Verified as ${google.fullName} (${google.email})`
        : "Sign in with Google to verify identity",
      targetTab: "overview",
    },
    {
      id: "github",
      label: "GitHub Repositories",
      status: github ? "analyzed" : "missing",
      detail: github
        ? `@${github.username} · ${ghRepoCount} public repos · ${ghLangs.length} languages · ${ghStars} stars`
        : "Login with GitHub to analyze code & repositories",
      targetTab: "profiles",
      actionLabel: github ? undefined : "Connect",
    },
    {
      id: "linkedin",
      label: "LinkedIn Profile",
      status: linkedin ? "analyzed" : "missing",
      detail: linkedin
        ? `Verified: ${linkedin.data?.name || linkedin.username}${linkedin.data?.email ? ` (${linkedin.data.email})` : ""}`
        : "Login with LinkedIn to verify professional identity",
      targetTab: "profiles",
      actionLabel: linkedin ? undefined : "Connect",
    },
    {
      id: "evidence",
      label: "Certificates & Evidence",
      status: customEvidence.length > 0 ? "analyzed" : "missing",
      detail:
        customEvidence.length > 0
          ? `${customEvidence.length} additional artifact${customEvidence.length === 1 ? "" : "s"} submitted`
          : "Add projects, certificates, or internships in Evidence Library",
      targetTab: "evidence",
      actionLabel: customEvidence.length > 0 ? undefined : "Add",
    },
  ];

  const analyzedCount = checks.filter((c) => c.status === "analyzed").length;
  const overallStatus: "complete" | "partial" | "not_started" =
    analyzedCount === checks.length
      ? "complete"
      : analyzedCount > 0
      ? "partial"
      : "not_started";

  // Infer realistic role fit from actual detected languages
  const hasAny = (keys: string[]) => keys.some((k) => lowerSkills.includes(k));
  const recommendedRoles: string[] = [];
  if (hasAny(["typescript", "javascript", "html", "css", "vue", "svelte"])) {
    recommendedRoles.push("Full-Stack Software Engineer", "Frontend Engineer");
  }
  if (hasAny(["python", "jupyter notebook"])) {
    recommendedRoles.push("Backend / Python Engineer", "AI / ML Engineer");
  }
  if (hasAny(["java", "kotlin", "c#", "go", "rust", "c++", "c"])) {
    recommendedRoles.push("Systems / Software Engineer");
  }
  if (hasAny(["dart", "swift", "kotlin"])) {
    recommendedRoles.push("Mobile App Developer");
  }
  if (recommendedRoles.length === 0 && github) {
    recommendedRoles.push("Software Engineer");
  }
  const uniqueRoles = Array.from(new Set(recommendedRoles)).slice(0, 4);
  const detectedRole = uniqueRoles[0] || "";

  // Real strengths strictly derived from observed data
  const technicalStrengths: string[] = [];
  if (github) {
    technicalStrengths.push(
      `GitHub OAuth verified @${github.username} with ${ghRepoCount} public repositor${ghRepoCount === 1 ? "y" : "ies"}.`
    );
    if (ghLangs.length > 0) {
      technicalStrengths.push(`Active code footprint across ${ghLangs.join(", ")}.`);
    }
    if (ghStars > 0 || ghForks > 0) {
      technicalStrengths.push(`Community traction: ${ghStars} stars and ${ghForks} forks across audited repos.`);
    }
    if (ghDescribedRepos > 0) {
      technicalStrengths.push(`${ghDescribedRepos} of ${ghRepos.length} audited repositories include project descriptions.`);
    }
  }
  if (linkedin) {
    technicalStrengths.push(
      `LinkedIn OpenID Connect identity verified (${linkedin.data?.name || linkedin.username}).`
    );
  }
  if (google && linkedin && nameMatch) {
    technicalStrengths.push("Cross-source identity consistency confirmed between Google and LinkedIn.");
  }
  if (customEvidence.length > 0) {
    technicalStrengths.push(`${customEvidence.length} additional evidence artifact${customEvidence.length === 1 ? "" : "s"} recorded.`);
  }

  // Real gaps & actionable recommendations
  const missingSkills: string[] = [];
  const areasForImprovement: string[] = [];
  const recommendedActions: RoadmapAction[] = [];

  if (!github) {
    areasForImprovement.push("GitHub account is not connected yet — repository evidence cannot be scored.");
    recommendedActions.push({
      title: "Connect your GitHub account",
      skill: "Verification",
      time: "1 min",
      reason: "Authorize GitHub OAuth in Professional Profiles to audit real repositories and languages.",
    });
  } else {
    if (ghRepos.length > 0 && ghDescribedRepos < Math.ceil(ghRepos.length * 0.6)) {
      areasForImprovement.push("Several repositories are missing clear descriptions and README context.");
      recommendedActions.push({
        title: "Document top repositories",
        skill: "Technical Writing",
        time: "1.5 hrs",
        reason: `Only ${ghDescribedRepos} of ${ghRepos.length} audited repos have descriptions — add architecture notes and live links.`,
      });
    }
    if (!hasAny(["dockerfile", "shell", "hcl"])) {
      missingSkills.push("Docker & CI/CD");
      recommendedActions.push({
        title: "Add GitHub Actions CI & containerization",
        skill: "DevOps",
        time: "2 hrs",
        reason: "Automated builds, tests, and Dockerfiles significantly strengthen engineering credibility.",
      });
    }
    if (!hasAny(["typescript"]) && hasAny(["javascript"])) {
      missingSkills.push("TypeScript");
    }
    if (!hasAny(["sql", "plpgsql"]) && ghLangs.length > 0) {
      missingSkills.push("SQL / Database Design");
    }
    if (ghRepoCount < 5) {
      areasForImprovement.push("Expand public repository portfolio with complete, deployed projects.");
      recommendedActions.push({
        title: "Publish a production-ready capstone project",
        skill: ghLangs[0] || "Engineering",
        time: "1 week",
        reason: `Currently ${ghRepoCount} public repos — shipping 3–5 well-documented projects boosts placement readiness.`,
      });
    }
  }

  if (!linkedin) {
    areasForImprovement.push("LinkedIn identity is not connected yet for cross-source verification.");
    recommendedActions.push({
      title: "Connect your LinkedIn account",
      skill: "Identity",
      time: "1 min",
      reason: "Complete OpenID Connect verification in Professional Profiles to verify your professional identity.",
    });
  }

  if (customEvidence.length === 0) {
    areasForImprovement.push("No certificates, internships, or manual artifacts uploaded yet.");
    recommendedActions.push({
      title: "Upload a certificate or project artifact",
      skill: "Evidence",
      time: "5 min",
      reason: "Add verified certificates, internships, or competition wins in Evidence Library to reach 100% analysis coverage.",
    });
  }

  if (areasForImprovement.length === 0) {
    areasForImprovement.push("All primary sources are connected — keep adding deployed projects and automated tests.");
  }

  const learningPriorities =
    missingSkills.length > 0
      ? missingSkills.map((s) => `Build a small verified project demonstrating ${s}`)
      : ghLangs.length > 0
      ? [
          `Deepen system design & testing practices in ${ghLangs[0]}`,
          "Add automated CI/CD workflows across flagship repositories",
        ]
      : ["Connect GitHub and LinkedIn to generate personalized learning priorities"];

  const summary =
    overrides?.summary ||
    (overallStatus === "not_started"
      ? "Connect your GitHub and LinkedIn accounts in Professional Profiles, then run AI Analysis to calculate your real readiness score."
      : `Analyzed ${analyzedCount} of ${checks.length} sources (${overallScore}/100 overall readiness). ` +
        (github
          ? `GitHub @${github.username} contributed ${ghRepoCount} public repos${ghLangs.length ? ` across ${ghLangs.slice(0, 4).join(", ")}` : ""}. `
          : "GitHub is not connected yet. ") +
        (linkedin
          ? `LinkedIn identity is verified (${linkedin.data?.name || linkedin.username}).`
          : "Connect LinkedIn to complete cross-source verification."));

  const analyzedAt = new Date().toISOString();
  const recentActivities = [
    {
      action:
        overallStatus === "complete"
          ? `Full AI analysis completed (${overallScore}/100)`
          : `Partial analysis completed (${analyzedCount}/${checks.length} sources · ${overallScore}/100)`,
      timestamp: new Date(analyzedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      icon: "Sparkles",
    },
    ...(github
      ? [{
          action: `Audited GitHub @${github.username} (${ghRepoCount} repos)`,
          timestamp: new Date(github.connectedAt || analyzedAt).toLocaleDateString(),
          icon: "Github",
        }]
      : []),
    ...(linkedin
      ? [{
          action: `Verified LinkedIn (${linkedin.data?.name || linkedin.username})`,
          timestamp: new Date(linkedin.connectedAt || analyzedAt).toLocaleDateString(),
          icon: "ShieldCheck",
        }]
      : []),
  ];

  return {
    analyzedAt,
    engine: overrides?.engine || "Career OS Analyzer",
    aiEnhanced: Boolean(overrides?.aiEnhanced),
    overallStatus,
    analyzedCount,
    totalChecks: checks.length,
    checks,
    scores: {
      overallScore,
      placementReadiness,
      technicalScore,
      evidenceStrengthScore,
      problemSolvingScore,
      profileVerificationScore,
      profileCompletion,
    },
    detectedRole,
    detectedSkills,
    summary,
    technicalStrengths: overrides?.technicalStrengths?.length ? overrides.technicalStrengths : technicalStrengths,
    areasForImprovement: overrides?.areasForImprovement?.length ? overrides.areasForImprovement : areasForImprovement,
    recommendedRoles: overrides?.recommendedRoles?.length ? overrides.recommendedRoles : uniqueRoles,
    missingSkills: overrides?.missingSkills?.length ? overrides.missingSkills : missingSkills,
    recommendedActions: overrides?.recommendedActions?.length ? overrides.recommendedActions : recommendedActions,
    learningPriorities: overrides?.learningPriorities?.length ? overrides.learningPriorities : learningPriorities,
    evidenceItems,
    recentActivities,
  };
}

export async function runFullAIAnalysis(): Promise<AnalysisResult> {
  const sources = getConnectedSources();
  let serverOverrides: any = undefined;

  try {
    const res = await fetch("/api/ai/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        google: sources.google
          ? { name: sources.google.fullName, email: sources.google.email }
          : null,
        github: sources.github
          ? {
              username: sources.github.username,
              public_repos: sources.github.data?.public_repos,
              followers: sources.github.data?.followers,
              topLanguages: sources.github.data?.topLanguages,
              repos: (sources.github.data?.repos || []).slice(0, 12),
            }
          : null,
        linkedin: sources.linkedin
          ? {
              name: sources.linkedin.data?.name || sources.linkedin.username,
              email: sources.linkedin.data?.email || "",
              emailVerified: Boolean(sources.linkedin.data?.emailVerified),
            }
          : null,
        evidenceCount: sources.customEvidence.length,
      }),
    });
    if (res.ok && (res.headers.get("content-type") || "").includes("application/json")) {
      const data = await res.json();
      if (data?.aiEnhanced && data?.analysis) {
        serverOverrides = {
          ...data.analysis,
          engine: data.engine || "AI Enhanced",
          aiEnhanced: true,
        };
      }
    }
  } catch {
    // Fall back gracefully to deterministic evidence analyzer
  }

  const result = computeReadinessAnalysis(serverOverrides);
  saveAnalysis(result);
  return result;
}
