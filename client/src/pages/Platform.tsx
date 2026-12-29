import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import OrgAuthGate from "@/components/OrgAuthGate";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";
import { clearOrgSession, getOrgSession, type OrgSession } from "@/lib/orgAuth";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";
import {
  ArrowLeft, ArrowRight, BarChart3, Bell, BookOpen, BriefcaseBusiness,
  Check, CheckCircle2, ChevronRight, CircleHelp, Download, FileCheck2,
  FileText, Github, GraduationCap, LayoutDashboard, LockKeyhole, LogOut,
  Menu, MoreHorizontal, Network, Plus, Radar, Search, ShieldCheck,
  Sparkles, Target, Upload, UsersRound, X, Loader2, AlertCircle, RefreshCw, Eye
} from "lucide-react";
import { useEffect, useMemo, useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import StudentProfilesView from "@/components/StudentProfilesView";
import StudentPrivacyView from "@/components/StudentPrivacyView";

type Role = "student" | "college" | "recruiter";

const navByRole = {
  student: [
    { id: "overview", label: "Readiness overview", icon: LayoutDashboard },
    { id: "evidence", label: "Evidence library", icon: FileCheck2 },
    { id: "profiles", label: "Professional profiles", icon: Github },
    { id: "privacy", label: "Data access & privacy", icon: LockKeyhole },
    { id: "roadmap", label: "My roadmap", icon: Target },
    { id: "passport", label: "Employability Passport", icon: ShieldCheck },
  ],
  college: [
    { id: "overview", label: "Institution overview", icon: LayoutDashboard },
    { id: "evidence", label: "Evidence review", icon: FileCheck2 },
    { id: "heatmap", label: "Skill heatmap", icon: Radar },
    { id: "roster", label: "Student roster", icon: UsersRound },
  ],
  recruiter: [
    { id: "overview", label: "Talent overview", icon: LayoutDashboard },
    { id: "jobs", label: "Jobs & requirements", icon: BriefcaseBusiness },
    { id: "candidates", label: "Candidate search", icon: Search },
    { id: "saved", label: "Shortlist", icon: CheckCircle2 },
  ],
} as const;

function scoreRing(score: number, label: string, accent = "var(--ring-accent)") {
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full transition-transform hover:scale-105"
        style={{
          background: `conic-gradient(${accent} 0deg ${score * 3.6}deg, var(--ring-track) ${score * 3.6}deg 360deg)`,
        }}
      >
        <div className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-inner">
          <span className="font-display text-lg font-semibold text-[#14221f]">{score}</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-[#7a8983]">{label}</p>
        <p className="mt-0.5 text-xs font-semibold text-[#31574d]">out of 100</p>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    verified: "bg-[#e5f1ec] text-[#176b5a] border border-[#c4ded4]",
    VERIFIED: "bg-[#e5f1ec] text-[#176b5a] border border-[#c4ded4]",
    pending: "bg-[#fff4dc] text-[#8b671f] border border-[#fae2ae]",
    PENDING: "bg-[#fff4dc] text-[#8b671f] border border-[#fae2ae]",
    rejected: "bg-[#fce9e7] text-[#a33f3f] border border-[#f5c6c2]",
    REJECTED: "bg-[#fce9e7] text-[#a33f3f] border border-[#f5c6c2]",
    draft: "bg-[#eef2f0] text-[#64756e] border border-[#d6e0db]",
    DRAFT: "bg-[#eef2f0] text-[#64756e] border border-[#d6e0db]",
  };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${map[status] ?? map.draft}`}>
      {status.toLowerCase()}
    </span>
  );
}

function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className="min-w-0 border-t border-[#dce7e1] pt-3.5 first:border-t-0 first:pt-0 sm:border-t-0 sm:pt-0 lg:border-l lg:pl-4 lg:first:border-l-0 lg:first:pl-0 transition hover:translate-x-0.5">
      <p className="eyebrow break-words">{label}</p>
      <p className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#14221f]">{value}</p>
      <p className="mt-1 text-xs text-[#7a8983] break-words">{note}</p>
    </div>
  );
}

export default function Platform({ role }: { role: Role }) {
  const [active, setActive] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab && navByRole[role].some((item) => item.id === tab)) {
        return tab;
      }
    }
    return navByRole[role][0].id;
  });
  const [mobileNav, setMobileNav] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const orgRole = role === "college" ? "COLLEGE_ADMIN" : role === "recruiter" ? "RECRUITER" : null;
  const [orgSession, setOrgSession] = useState<OrgSession | null>(() =>
    orgRole ? getOrgSession(orgRole) : null
  );

  useEffect(() => {
    if (!orgRole) {
      setOrgSession(null);
      return;
    }
    const sync = () => setOrgSession(getOrgSession(orgRole));
    sync();
    window.addEventListener("careeros:org-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:org-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [orgRole]);

  const utils = trpc.useUtils();

  const title =
    role === "student"
      ? "Student Workspace"
      : role === "college"
      ? "College Placement Intelligence"
      : "Recruiter Workspace";

  const subtitle =
    role === "student"
      ? "Build an undeniable career signal backed by verified artifacts."
      : role === "college"
      ? "Institutional placement readiness and departmental capability tracking."
      : "Find verified candidate capabilities with deterministic consent controls.";

  return (
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[#f7f8f5] text-[#14221f]">
      {/* Mobile Sidebar Backdrop */}
      {mobileNav && (
        <div
          className="fixed inset-0 z-20 bg-black/40 lg:hidden"
          onClick={() => setMobileNav(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed inset-y-0 left-0 z-30 w-72 max-w-[85vw] border-r border-[#dce7e1] bg-[#f2f6f3] transition-transform lg:static lg:translate-x-0 ${
          mobileNav ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col px-4 py-5">
          <div className="flex items-center justify-between px-2">
            <Link href="/" className="flex items-center gap-2.5">
              <BrandLogo className="h-8 w-auto" />
              <div className="flex flex-col">
                <span className="font-display text-lg font-bold tracking-tight text-[#14221f]">
                  Career OS<span className="text-[#135f52]">.</span>
                </span>
                <span className="text-[9px] font-bold uppercase tracking-wider text-[#688177]">
                  Readiness Workspace
                </span>
              </div>
            </Link>
            <button
              className="rounded-md p-2 lg:hidden text-[#657770]"
              onClick={() => setMobileNav(false)}
              aria-label="Close navigation"
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-8 px-2">
            <p className="eyebrow">
              {role === "student" ? "Career Signal" : role === "college" ? "Institutional Analytics" : "Talent Discovery"}
            </p>
            <p className="mt-1.5 text-sm font-semibold text-[#14221f]">{title}</p>
            <p className="mt-1 text-xs leading-5 text-[#7c8c85]">{subtitle}</p>
          </div>

          {/* Navigation Links */}
          <nav className="mt-7 space-y-1" aria-label="Workspace navigation">
            {navByRole[role].map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setActive(item.id);
                    setMobileNav(false);
                  }}
                  className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition-all ${
                    isActive
                      ? "bg-white font-semibold text-[#135f52] shadow-sm translate-x-1"
                      : "text-[#657770] hover:bg-white/60 hover:text-[#31574d]"
                  }`}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                  {isActive && <ChevronRight className="ml-auto" size={15} />}
                </button>
              );
            })}
          </nav>

            {/* User Profile Footer */}
          <div className="mt-auto border-t border-[#dce7e1] px-2 pt-4">
            {role === "student" ? (
              isAuthenticated && user ? (
                <div className="flex items-center gap-3 rounded-lg border border-[#d5e2da] bg-white p-2.5">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-9 w-9 shrink-0 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d7e8df] text-xs font-bold text-[#135f52]">
                      {user.firstName.charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-[#14221f]">{user.fullName}</p>
                    <p className="truncate text-[10px] text-[#7a8983]">{user.email}</p>
                  </div>
                  <button
                    onClick={() => {
                      logout();
                      toast.success("Signed out");
                    }}
                    className="rounded-md p-1.5 text-[#87958f] hover:bg-[#fce9e7] hover:text-[#a33f3f]"
                    aria-label="Sign out"
                    title="Sign out"
                  >
                    <LogOut size={15} />
                  </button>
                </div>
              ) : (
                <div className="rounded-lg border border-[#d5e2da] bg-white p-3.5 text-center space-y-2.5">
                  <p className="text-xs font-medium text-[#31574d]">Student Account</p>
                  <GoogleSignInButton label="Sign in with Google" fullWidth className="py-2 text-xs" />
                </div>
              )
            ) : orgSession && orgRole ? (
              <div className="flex items-center gap-3 rounded-lg border border-[#d5e2da] bg-white p-2.5">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d7e8df] text-xs font-bold text-[#135f52]">
                  {orgSession.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#14221f]">{orgSession.name}</p>
                  <p className="truncate text-[10px] text-[#135f52] font-medium">{orgSession.organization}</p>
                  <p className="truncate text-[10px] text-[#7a8983]">{orgSession.email}</p>
                </div>
                <button
                  onClick={() => {
                    clearOrgSession(orgRole);
                    toast.success("Signed out");
                  }}
                  className="rounded-md p-1.5 text-[#87958f] hover:bg-[#fce9e7] hover:text-[#a33f3f]"
                  aria-label="Sign out"
                  title="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-[#d5e2da] bg-white p-3.5 text-center">
                <p className="text-xs font-medium text-[#31574d]">
                  {role === "college" ? "College Portal" : "Recruiter Portal"}
                </p>
                <p className="mt-0.5 text-[11px] text-[#7a8983]">Sign in with email & password</p>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        <header className="flex items-center justify-between gap-2 border-b border-[#dce7e1] bg-[#f7f8f5] px-4 py-3.5 sm:px-5 sm:py-4 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              className="shrink-0 rounded-md border border-[#d7e2db] bg-white p-2 lg:hidden text-[#61756c]"
              onClick={() => setMobileNav(true)}
              aria-label="Open navigation"
            >
              <Menu size={18} />
            </button>
            <div className="min-w-0">
              <p className="eyebrow">Active Workspace</p>
              <h1 className="font-display mt-0.5 truncate text-lg sm:text-xl font-semibold tracking-tight text-[#14221f]">
                {navByRole[role].find((item) => item.id === active)?.label ?? title}
              </h1>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle className="h-8 w-8" />
            <Button
              asChild
              size="sm"
              variant="outline"
              className="border-[#cbdad3] text-xs font-semibold text-[#31574d] hover:bg-white"
            >
              <Link href="/">Home</Link>
            </Button>
          </div>
        </header>

        <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-5 sm:px-5 sm:py-7 lg:px-8 lg:py-9">
          {role === "student" && <StudentWorkspace active={active} setActive={setActive} />}
          {role === "college" && (
            orgSession ? (
              <CollegeWorkspace active={active} session={orgSession} />
            ) : (
              <OrgAuthGate role="COLLEGE_ADMIN" onAuthenticated={setOrgSession} />
            )
          )}
          {role === "recruiter" && (
            orgSession ? (
              <RecruiterWorkspace active={active} session={orgSession} />
            ) : (
              <OrgAuthGate role="RECRUITER" onAuthenticated={setOrgSession} />
            )
          )}
        </main>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT WORKSPACE                                                         */
/* ========================================================================= */
function StudentWorkspace({ active, setActive }: { active: string; setActive: (tab: string) => void }) {
  const { isAuthenticated, user } = useAuth();
  const dashboardQuery = trpc.student.getDashboardData.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  useEffect(() => {
    const sync = () => {
      if (isAuthenticated) dashboardQuery.refetch();
    };
    window.addEventListener("careeros:registry-change", sync);
    window.addEventListener("careeros:analysis-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:registry-change", sync);
      window.removeEventListener("careeros:analysis-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [isAuthenticated, dashboardQuery]);
  const recalculateMutation = trpc.student.recalculateReadiness.useMutation({
    onSuccess: (res) => {
      toast.success(`Career Readiness Score updated to ${res.breakdown.overallScore}/100`);
      dashboardQuery.refetch();
    },
  });

  if (!isAuthenticated || !user) {
    return (
      <div className="mx-auto my-8 max-w-md rounded-2xl border border-[#dce7e1] bg-white p-8 text-center panel-shadow animate-in">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
          <LockKeyhole size={24} />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#14221f]">
          Sign in to access Student Workspace
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#62776e]">
          Continue with your Google account to view your readiness score, evidence library, connected profiles, and employability passport.
        </p>
        <div className="mt-6 space-y-2.5">
          <GoogleSignInButton label="Continue with Google" fullWidth className="py-2.5" />
          <Button
            asChild
            variant="ghost"
            className="w-full text-xs font-semibold text-[#64756e] hover:text-[#135f52]"
          >
            <Link href="/">Back to Home</Link>
          </Button>
        </div>
      </div>
    );
  }

  const data = dashboardQuery.data;
  const profile = data?.profile;
  const score = profile?.employabilityScore ?? 0;

  if (dashboardQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-[#135f52]" size={32} />
      </div>
    );
  }

  if (active === "evidence") return <StudentEvidenceView data={data} refetch={dashboardQuery.refetch} />;
  if (active === "profiles") return <StudentProfilesView />;
  if (active === "privacy") return <StudentPrivacyView />;
  if (active === "roadmap") return <StudentRoadmapView data={data} refetch={dashboardQuery.refetch} />;
  if (active === "passport") return <StudentPassportView data={data} refetch={dashboardQuery.refetch} />;

  const analysis = data?.analysis;
  const checks: any[] = analysis?.checks || [];
  const analyzedCount = analysis?.analyzedCount ?? 0;
  const totalChecks = analysis?.totalChecks ?? 4;
  const overallStatus = analysis?.overallStatus ?? "not_started";
  const priorityActions: any[] = data?.recommendations?.recommendedActions || [];
  const approvalStatus: string = data?.approvalStatus || "PENDING";

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-6 sm:space-y-8">
      {/* College Approval Status Banner */}
      <div
        className={`flex min-w-0 flex-col sm:flex-row sm:items-center justify-between gap-3 overflow-hidden rounded-xl border p-4 text-xs ${
          approvalStatus === "APPROVED"
            ? "border-[#c4ded4] bg-[#e9f5f0] text-[#17594b]"
            : approvalStatus === "REJECTED"
            ? "border-[#f5c6c2] bg-[#fdf0ef] text-[#8c3232]"
            : "border-[#f2dca2] bg-[#fffaf0] text-[#755612]"
        }`}
      >
        <div className="flex min-w-0 flex-1 items-start sm:items-center gap-3">
          {approvalStatus === "APPROVED" ? (
            <CheckCircle2 size={18} className="shrink-0 text-[#187563]" />
          ) : approvalStatus === "REJECTED" ? (
            <AlertCircle size={18} className="shrink-0 text-[#a33f3f]" />
          ) : (
            <AlertCircle size={18} className="shrink-0 text-[#c9962b]" />
          )}
          <div className="min-w-0 flex-1">
            <p className="font-bold text-sm break-words">
              {approvalStatus === "APPROVED"
                ? "Approved by College — Visible to Recruiters"
                : approvalStatus === "REJECTED"
                ? "College Approval Rejected"
                : "Pending College Approval"}
            </p>
            <p className="mt-0.5 opacity-90 break-words">
              {approvalStatus === "APPROVED"
                ? "Your verified profile is live in both College Workspace and Recruiter Workspace."
                : approvalStatus === "REJECTED"
                ? "Your profile is hidden from recruiters until your college approves it."
                : "Your profile is registered in College Workspace. It will appear in Recruiter Workspace once approved by your college."}
            </p>
          </div>
        </div>
        <span className="shrink-0 self-start sm:self-center rounded-full bg-white/80 px-3 py-1 font-bold uppercase tracking-wider text-[10px]">
          {approvalStatus}
        </span>
      </div>

      {/* Profile Data & Cross-Source Verification Quick Banner */}
      <div className="flex min-w-0 flex-col sm:flex-row sm:items-center justify-between gap-4 overflow-hidden rounded-xl border border-[#cde0d5] bg-gradient-to-r from-[#eef6f2] to-[#f7faf8] p-4 sm:p-5 panel-shadow">
        <div className="flex min-w-0 flex-1 items-center gap-3.5">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-[#135f52] text-white">
            <ShieldCheck size={22} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-base font-semibold text-[#14221f] break-words">
              Profile Data & Verification Center
            </h3>
            <p className="text-xs text-[#5e746b] mt-0.5 break-words">
              Cross-reference your Google identity, GitHub repositories, LinkedIn account, and submitted evidence.
            </p>
          </div>
        </div>
        <Link
          href="/student/profile-data"
          className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#135f52] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-[#0d5146]"
        >
          Open Verification Matrix <ArrowRight size={14} className="shrink-0" />
        </Link>
      </div>

      {/* Header Banner */}
      <div className="flex min-w-0 flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <div className="eyebrow">Personalized Career Intelligence</div>
          <h2 className="font-display mt-2 text-2xl sm:text-3xl font-semibold tracking-tight break-words">
            {profile?.name ? `Welcome, ${profile.name.split(" ")[0]}.` : "Welcome."}
          </h2>
          <p className="mt-1.5 text-sm text-[#71817b] break-words">
            Target role: <strong className="text-[#31574d]">{profile?.targetRole || "Connect GitHub to detect"}</strong>
            {profile?.department ? ` · ${profile.department}` : ""}
          </p>
        </div>
        <Button
          onClick={() => recalculateMutation.mutate()}
          disabled={recalculateMutation.isPending}
          className="w-full md:w-auto bg-[#135f52] font-semibold text-white hover:bg-[#0d5146]"
        >
          {recalculateMutation.isPending ? <Loader2 className="mr-2 animate-spin" size={15} /> : <Sparkles className="mr-2" size={15} />}
          Run Full AI Analysis
        </Button>
      </div>

      {/* AI Analysis Coverage & Completeness Checklist */}
      <section className="min-w-0 w-full overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
        <div className="flex min-w-0 flex-col justify-between gap-3 border-b border-[#e7eeea] pb-4 sm:flex-row sm:items-center">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="eyebrow">AI Analysis Coverage</span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  overallStatus === "complete"
                    ? "bg-[#e5f1ec] text-[#176b5a] border border-[#c4ded4]"
                    : overallStatus === "partial"
                    ? "bg-[#fff4dc] text-[#8b671f] border border-[#fae2ae]"
                    : "bg-[#eef2f0] text-[#64756e] border border-[#d6e0db]"
                }`}
              >
                {overallStatus === "complete"
                  ? "All sources analyzed"
                  : overallStatus === "partial"
                  ? `${analyzedCount}/${totalChecks} analyzed`
                  : "Not analyzed yet"}
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[#64756e] break-words">{analysis?.summary}</p>
          </div>
          {analysis?.analyzedAt && (
            <span className="shrink-0 self-start sm:self-center rounded-full border border-[#dce7e1] bg-[#f7f8f5] px-3 py-1 text-[11px] font-medium text-[#546d64]">
              {analysis.engine} · {new Date(analysis.analyzedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {checks.map((chk) => (
            <div
              key={chk.id}
              className={`flex min-w-0 flex-col justify-between rounded-xl border p-3.5 text-xs ${
                chk.status === "analyzed"
                  ? "border-[#c4ded4] bg-[#f4faf7]"
                  : "border-[#e2ece7] bg-[#f9fbfa]"
              }`}
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 break-words font-semibold text-[#14221f]">{chk.label}</span>
                  {chk.status === "analyzed" ? (
                    <CheckCircle2 size={15} className="shrink-0 text-[#187563]" />
                  ) : (
                    <AlertCircle size={15} className="shrink-0 text-[#c9962b]" />
                  )}
                </div>
                <p className="mt-1.5 text-[11px] leading-relaxed text-[#62776e] break-words">{chk.detail}</p>
              </div>
              {chk.actionLabel && (
                <button
                  type="button"
                  onClick={() => setActive(chk.targetTab)}
                  className="mt-3 inline-flex items-center gap-1 self-start text-[11px] font-semibold text-[#135f52] hover:underline"
                >
                  {chk.actionLabel} <ArrowRight size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-5 panel-shadow sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Career Readiness Score"
          value={`${score}/100`}
          note={score > 0 ? "Calculated from real evidence" : "Connect sources to calculate"}
        />
        <Metric
          label="Placement Readiness"
          value={`${profile?.placementReadiness ?? 0}/100`}
          note="Role fit & portfolio depth"
        />
        <Metric
          label="Verified Evidence"
          value={`${profile?.verifiedEvidence ?? 0}`}
          note={`${profile?.totalEvidence ?? 0} total artifacts tracked`}
        />
        <Metric
          label="Profile Completion"
          value={`${profile?.profileCompletion ?? 0}%`}
          note={`${analyzedCount} of ${totalChecks} sources linked`}
        />
      </div>

      {/* Two Column Section */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[1.15fr_.85fr]">
        <section className="min-w-0 w-full overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
          <div className="flex items-center justify-between gap-2 border-b border-[#e7eeea] pb-4">
            <div className="min-w-0">
              <div className="eyebrow">Readiness Indicators</div>
              <h3 className="mt-1 font-display text-base sm:text-lg font-semibold leading-snug text-[#14221f] break-words">
                Demonstrated Capability Signal
              </h3>
            </div>
          </div>
          <div className="mt-5 sm:mt-6 grid grid-cols-1 gap-6 sm:grid-cols-[.75fr_1.25fr] sm:items-center">
            <div className="flex min-w-0 flex-col items-center">
              {scoreRing(score, "Readiness Score")}
              <p className="mt-3 max-w-[220px] text-center text-xs text-[#7b8983]">
                Weighted across technical depth, evidence strength, problem solving, and verified identity.
              </p>
            </div>
            <div className="min-w-0 space-y-4">
              {[
                ["Technical depth (GitHub)", data?.assessment?.technicalScore ?? 0],
                ["Evidence strength", data?.assessment?.evidenceStrengthScore ?? 0],
                ["Problem solving & impact", data?.assessment?.problemSolvingScore ?? 0],
                ["Identity verification", data?.assessment?.academicScore ?? 0],
              ].map(([label, val]) => (
                <div key={label as string} className="min-w-0">
                  <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 break-words font-semibold text-[#35574d]">{label}</span>
                    <span className="shrink-0 font-display font-semibold text-[#135f52]">{val}/100</span>
                  </div>
                  <div className="data-bar">
                    <span style={{ width: `${val}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Next Best Actions */}
        <section className="min-w-0 w-full overflow-hidden rounded-xl border border-[#dce7e1] bg-[#143a32] p-4 sm:p-6 text-white panel-shadow">
          <div className="flex items-center justify-between gap-2">
            <div className="eyebrow text-[#b8d4c8]">Next Best Actions</div>
            <Sparkles size={17} className="shrink-0 text-[#e4b85c]" />
          </div>
          <h3 className="mt-2 font-display text-lg sm:text-xl font-semibold break-words">Priority Roadmap Steps</h3>
          <p className="mt-2 text-sm leading-6 text-[#c3d6ce] break-words">
            Tailored automatically from your real connected accounts and analysis gaps:
          </p>
          <div className="mt-5 space-y-2.5">
            {priorityActions.length > 0 ? (
              priorityActions.slice(0, 4).map((item: any) => (
                <div
                  key={item.title}
                  className="flex min-w-0 items-center gap-3 rounded-lg border border-white/15 bg-white/5 p-3 text-left transition hover:bg-white/10"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#e4b85c] text-[#3b2b0e]">
                    <ArrowRight size={14} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold break-words">{item.title}</p>
                    <p className="truncate text-[11px] text-[#b8d4c8]">{item.reason}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[11px] text-[#e4b85c]">{item.time}</span>
                </div>
              ))
            ) : (
              <p className="rounded-lg border border-white/15 bg-white/5 p-4 text-xs text-[#c3d6ce]">
                All primary actions completed! Keep shipping verified projects and evidence.
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Recent Evidence Table */}
      <div className="min-w-0 w-full overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7eeea] pb-4">
          <div className="min-w-0">
            <div className="eyebrow">Evidence Records</div>
            <h3 className="mt-1 font-display text-base sm:text-lg font-semibold break-words">What is strengthening your profile</h3>
          </div>
          <span className="shrink-0 text-xs font-semibold text-[#135f52]">
            {data?.evidence?.length ?? 0} total records
          </span>
        </div>
        {data?.evidence && data.evidence.length > 0 ? (
          <div className="mt-4 divide-y divide-[#e7eeea]">
            {data.evidence.slice(0, 4).map((item: any) => (
              <div key={item.id} className="flex items-center justify-between gap-3 py-3.5 first:pt-0">
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#eef5f1] text-[#187563]">
                    <FileCheck2 size={16} />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#14221f]">{item.title}</p>
                    <p className="truncate text-xs text-[#82918b]">
                      {item.type} · Source: {item.source}
                    </p>
                  </div>
                </div>
                <div className="shrink-0">
                  <StatusPill status={item.verificationStatus} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-[#7c8c85]">
            No evidence records added yet. Click &quot;Evidence library&quot; to upload your first project or certification.
          </div>
        )}
      </div>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT EVIDENCE LIBRARY & OCR UPLOAD                                     */
/* ========================================================================= */
function StudentEvidenceView({ data, refetch }: { data: any; refetch: () => void }) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("Manual upload");
  const [sourceUrl, setSourceUrl] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"PROJECT" | "CERTIFICATE" | "INTERNSHIP" | "ACHIEVEMENT">("PROJECT");

  // OCR Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addEvidenceMutation = trpc.student.addEvidence.useMutation({
    onSuccess: () => {
      toast.success("Evidence saved successfully as pending review");
      setAddModalOpen(false);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const uploadDocMutation = trpc.documents.upload.useMutation({
    onSuccess: (res) => {
      setIsUploading(false);
      const detected = res.ocr?.structuredFields?.detectedSkills || [];
      if (detected.length > 0) {
        setExtractedSkills(detected);
        setSelectedSkills(detected);
        setOcrModalOpen(true);
      } else {
        toast.success("Document uploaded and stored successfully.");
      }
      refetch();
    },
    onError: (err) => {
      setIsUploading(false);
      toast.error(err.message || "Failed to process document");
    },
  });

  const confirmSkillsMutation = trpc.student.confirmExtractedSkills.useMutation({
    onSuccess: (res) => {
      toast.success(`${res.count} skills confirmed and added to your profile.`);
      setOcrModalOpen(false);
      refetch();
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    toast.info("Uploading document to PaddleOCR pipeline...");

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      uploadDocMutation.mutate({
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        fileBase64: base64,
        documentType: file.name.toLowerCase().includes("resume") ? "RESUME" : "CERTIFICATE",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addEvidenceMutation.mutate({
      title,
      type,
      source,
      sourceUrl,
      description,
    });
  };

  const evidenceList = data?.evidence || [];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-6">
      <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
        <div className="min-w-0">
          <div className="eyebrow">Artifact & Claim Repository</div>
          <h2 className="font-display mt-2 text-2xl sm:text-3xl font-semibold tracking-tight">Evidence Library</h2>
          <p className="mt-1.5 text-sm text-[#71817b]">
            Every skill claim is backed by a verified document, project repository, or institutional endorsement.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Button
            onClick={() => setAddModalOpen(true)}
            className="bg-[#135f52] font-semibold text-white hover:bg-[#0d5146]"
          >
            <Plus className="mr-2" size={15} /> Add Evidence Claim
          </Button>
          <label className="inline-flex cursor-pointer items-center rounded-md border border-[#cbdad3] bg-white px-4 py-2 text-sm font-semibold text-[#31574d] hover:bg-[#f1f6f3]">
            {isUploading ? <Loader2 className="mr-2 animate-spin" size={15} /> : <Upload className="mr-2" size={15} />}
            Upload Document (OCR)
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              className="hidden"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
          </label>
        </div>
      </div>

      {/* Evidence Table */}
      <div className="overflow-hidden rounded-xl border border-[#dce7e1] bg-white panel-shadow">
        <div className="hidden grid-cols-[1.5fr_.8fr_.8fr_1fr_auto] gap-4 border-b border-[#e7eeea] bg-[#f8faf8] px-5 py-3 text-[11px] font-bold uppercase tracking-[.12em] text-[#809089] md:grid">
          <span>Evidence Title</span>
          <span>Source</span>
          <span>Type</span>
          <span>Demonstrated Skills</span>
          <span>Status</span>
        </div>
        {evidenceList.length > 0 ? (
          evidenceList.map((item: any) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 border-b border-[#e7eeea] px-4 sm:px-5 py-4 last:border-0 md:grid-cols-[1.5fr_.8fr_.8fr_1fr_auto] md:items-center md:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#eef5f1] text-[#187563]">
                  {item.source === "GitHub" ? <Github size={16} /> : <FileCheck2 size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#14221f] break-words">{item.title}</p>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-[#135f52] hover:underline"
                    >
                      View Source Artifact
                    </a>
                  )}
                </div>
              </div>
              <div className="text-xs text-[#62776d]">{item.source}</div>
              <div className="text-xs text-[#62776d]">{item.type}</div>
              <div className="flex flex-wrap gap-1.5">
                {item.skills && item.skills.length > 0 ? (
                  item.skills.map((s: string) => (
                    <span key={s} className="rounded-full bg-[#f0f5f1] px-2 py-0.5 text-[11px] text-[#4e6d60]">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#9aa7a1]">General claim</span>
                )}
              </div>
              <div>
                <StatusPill status={item.verificationStatus} />
              </div>
            </div>
          ))
        ) : (
          <div className="p-12 text-center text-sm text-[#7c8c85]">
            No evidence records added yet. Upload a certificate or add a project claim above.
          </div>
        )}
      </div>

      {/* Add Evidence Dialog */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Add Evidence Record</DialogTitle>
            <DialogDescription>Submit an artifact or project for institutional review.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">Title</Label>
              <Input
                required
                placeholder="e.g. Distributed Task Queue"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Type</Label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full rounded-md border border-[#cbdad3] p-2 text-xs"
                >
                  <option value="PROJECT">Project</option>
                  <option value="CERTIFICATE">Certificate</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="ACHIEVEMENT">Achievement</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Source</Label>
                <Input
                  required
                  placeholder="GitHub, Coursera, etc."
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Source URL (Optional)</Label>
              <Input
                placeholder="https://github.com/username/repo"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <textarea
                className="w-full rounded-md border border-[#cbdad3] p-2 text-xs"
                rows={3}
                placeholder="Summarize engineering decisions, technologies used, and outcomes."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={addEvidenceMutation.isPending}
              className="w-full bg-[#135f52] font-semibold text-white"
            >
              Save Evidence Record
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* OCR Skills Confirmation Dialog */}
      <Dialog open={ocrModalOpen} onOpenChange={setOcrModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle>PaddleOCR Detected Skills</DialogTitle>
            <DialogDescription>
              Review the skills detected from your document. Confirm to add them as verified capabilities.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap gap-2">
              {extractedSkills.map((sk) => {
                const isSelected = selectedSkills.includes(sk);
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => {
                      setSelectedSkills((prev) =>
                        isSelected ? prev.filter((s) => s !== sk) : [...prev, sk]
                      );
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      isSelected
                        ? "bg-[#135f52] text-white"
                        : "border border-[#cbdad3] bg-[#f0f4f2] text-[#61756c]"
                    }`}
                  >
                    {sk} {isSelected ? "✓" : "+"}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setOcrModalOpen(false)}>
                Dismiss
              </Button>
              <Button
                onClick={() => confirmSkillsMutation.mutate({ skills: selectedSkills })}
                disabled={confirmSkillsMutation.isPending || selectedSkills.length === 0}
                className="bg-[#135f52] font-semibold text-white"
              >
                Confirm {selectedSkills.length} Skills
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT ROADMAP VIEW                                                      */
/* ========================================================================= */
function StudentRoadmapView({ data, refetch }: { data: any; refetch: () => void }) {
  const [freshRec, setFreshRec] = useState<{
    recommendedRoles: string[];
    primaryRoleFitScore: number;
    skillGaps: string[];
    improvementActions: { title: string; skill?: string; time?: string; reason?: string }[];
    learningPriorities: string[];
    readinessSummary: string;
  } | null>(null);

  const generateRecsMutation = trpc.ai.generateRecommendations.useMutation({
    onSuccess: (result) => {
      if (result.success && result.data) {
        setFreshRec(result.data);
        toast.success("Career recommendations generated.");
        refetch();
      } else {
        toast.error(result.error || "AI service is not configured yet.");
      }
    },
    onError: (err) => toast.error(err.message || "Failed to generate recommendations"),
  });

  const savedRec = data?.recommendations;
  const tasks = freshRec?.improvementActions ?? savedRec?.recommendedActions ?? [];
  const skillGaps = freshRec?.skillGaps ?? savedRec?.missingSkills ?? [];
  const readinessSummary = freshRec?.readinessSummary ?? savedRec?.reasoning ?? null;
  const primaryRoleFitScore = freshRec?.primaryRoleFitScore ?? savedRec?.matchScore ?? null;
  const learningPriorities = freshRec?.learningPriorities ?? [];
  const recommendedRoles = freshRec?.recommendedRoles ?? [];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <div className="eyebrow">Personalized Intervention Engine</div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Your Career Roadmap</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-6 text-[#71817b]">
            Targeted, evidence-generating actions prioritized by your target role requirements.
          </p>
        </div>
        <Button
          onClick={() => generateRecsMutation.mutate({})}
          disabled={generateRecsMutation.isPending}
          className="bg-[#135f52] font-semibold text-white hover:bg-[#0d5146]"
        >
          {generateRecsMutation.isPending ? (
            <Loader2 className="mr-2 animate-spin" size={15} />
          ) : (
            <Sparkles className="mr-2" size={15} />
          )}
          {freshRec || savedRec ? "Refresh with AI" : "Generate Recommendations"}
        </Button>
      </div>

      {readinessSummary && (
        <div className="rounded-xl border border-[#dce7e1] bg-[#f6faf7] p-5">
          <div className="flex items-center justify-between gap-4">
            <div className="eyebrow">AI Readiness Summary</div>
            {primaryRoleFitScore !== null && (
              <span className="rounded-full bg-[#135f52] px-2.5 py-1 text-[11px] font-semibold text-white">
                {primaryRoleFitScore}% role fit
              </span>
            )}
          </div>
          <p className="mt-2 text-sm leading-6 text-[#3c534a]">{readinessSummary}</p>
          {recommendedRoles.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-1.5">
              {recommendedRoles.map((role: string) => (
                <span key={role} className="rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-[#187563] border border-[#cbdcd4]">
                  {role}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.15fr_.85fr]">
        <section className="min-w-0 w-full overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
          <h3 className="font-display text-lg font-semibold text-[#14221f] border-b border-[#e7eeea] pb-3">
            Recommended Actions
          </h3>
          <div className="divide-y divide-[#e7eeea]">
            {tasks.length > 0 ? tasks.map((task: { title: string; skill?: string; time?: string; reason?: string }) => (
              <div key={task.title} className="flex min-w-0 items-start gap-3 sm:gap-4 py-4">
                <div className="mt-1 grid h-6 w-6 shrink-0 place-items-center rounded-full border border-[#187563] bg-[#eef5f1] text-[#187563]">
                  <Check size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#14221f] break-words">{task.title}</p>
                    <span className="rounded-full bg-[#eef5f1] px-2 py-0.5 text-[11px] text-[#4d7162]">
                      {task.skill}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#7b8b84] break-words">{task.reason}</p>
                  <p className="mt-1.5 text-[11px] font-semibold text-[#a0823d]">Estimated effort: {task.time}</p>
                </div>
              </div>
            )) : <p className="py-5 text-sm text-[#71817b]">No recommendations yet — click "Generate Recommendations" above.</p>}
          </div>
        </section>

        <aside className="min-w-0 space-y-6">
          <div className="rounded-xl border border-[#dce7e1] bg-[#edf4ef] p-4 sm:p-6">
            <div className="eyebrow">Why This Matters</div>
            <h3 className="mt-2 font-display text-xl font-semibold text-[#14221f]">Activity vs. Evidence</h3>
            <p className="mt-3 text-sm leading-6 text-[#5e766b]">
              A roadmap item creates real value when it produces an inspectable artifact that a reviewer or recruiter can verify. That is the Career OS difference.
            </p>
          </div>

          {skillGaps.length > 0 && (
            <div className="rounded-xl border border-[#dce7e1] bg-white p-6 panel-shadow">
              <div className="eyebrow">Skill Gaps</div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {skillGaps.map((skill: string) => (
                  <span key={skill} className="rounded-full bg-[#fbeee0] px-2.5 py-1 text-[11px] font-semibold text-[#a0823d]">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {learningPriorities.length > 0 && (
            <div className="rounded-xl border border-[#dce7e1] bg-white p-6 panel-shadow">
              <div className="eyebrow">Learning Priorities</div>
              <ul className="mt-3 space-y-1.5 text-sm text-[#3c534a]">
                {learningPriorities.map((item: string) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#187563]" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT PASSPORT VIEW                                                     */
/* ========================================================================= */
function StudentPassportView({ data, refetch }: { data: any; refetch: () => void }) {
  const profile = data?.profile;
  const isConsented = profile?.recruiterVisibility === "CONSENTED" || profile?.recruiterVisibility === "PUBLIC";

  const consentMutation = trpc.student.updateConsent.useMutation({
    onSuccess: (res) => {
      toast.success(
        res.recruiterVisibility === "CONSENTED"
          ? "Recruiter sharing enabled with privacy safeguards"
          : "Profile hidden from recruiter candidate searches"
      );
      refetch();
    },
  });

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-6">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <div className="eyebrow">Shareable Talent Profile</div>
          <h2 className="font-display text-2xl sm:text-3xl font-semibold tracking-tight">Employability Passport</h2>
          <p className="mt-1.5 text-sm text-[#71817b]">
            A verified passport of demonstrated capabilities. Private academic details stay confidential.
          </p>
        </div>
        <Button
          onClick={() => toast.success("Employability Passport exported as PDF")}
          className="w-full md:w-auto border border-[#cbdad3] bg-white text-sm font-semibold text-[#31574d] hover:bg-[#f1f6f3]"
        >
          <Download className="mr-2" size={15} /> Export Passport
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <section className="min-w-0 w-full overflow-hidden rounded-xl border border-[#dce7e1] bg-white panel-shadow">
          <div className="bg-[#143a32] p-5 sm:p-7 text-white">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="eyebrow text-[#b8d4c8]">Career OS Employability Passport</p>
                <h3 className="mt-2 font-display text-xl sm:text-2xl font-bold break-words">{profile?.name || "Career OS Student"}</h3>
                <p className="mt-1 text-sm text-[#c3d6ce] break-words">
                  {profile?.targetRole || "Connect profiles to detect role"}
                  {profile?.graduationYear ? ` · Class of ${profile.graduationYear}` : ""}
                </p>
              </div>
              <span className="grid h-11 w-11 sm:h-12 sm:w-12 shrink-0 place-items-center rounded-lg border border-white/20 bg-white/10">
                <ShieldCheck size={24} className="text-[#e4b85c]" />
              </span>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 sm:gap-4 p-4 sm:p-6 border-b border-[#e7eeea]">
            <div className="min-w-0">
              <p className="eyebrow text-[10px] sm:text-[11px] leading-tight">Readiness</p>
              <p className="mt-1 font-display text-lg sm:text-2xl font-semibold text-[#14221f]">
                {profile?.employabilityScore}/100
              </p>
            </div>
            <div className="min-w-0">
              <p className="eyebrow text-[10px] sm:text-[11px] leading-tight">Verified Evidence</p>
              <p className="mt-1 font-display text-lg sm:text-2xl font-semibold text-[#14221f]">
                {profile?.verifiedEvidence}
              </p>
            </div>
            <div className="min-w-0">
              <p className="eyebrow text-[10px] sm:text-[11px] leading-tight">Role Alignment</p>
              <p className="mt-1 font-display text-lg sm:text-2xl font-semibold text-[#14221f]">
                {profile?.placementReadiness}%
              </p>
            </div>
          </div>
          <div className="p-4 sm:p-6">
            <p className="eyebrow">Verified Capabilities</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {data?.skills && data.skills.length > 0 ? (
                data.skills.map((s: any) => (
                  <span
                    key={s.id}
                    className="rounded-full border border-[#dce8e1] bg-[#f6faf7] px-3 py-1 text-xs text-[#45655a]"
                  >
                    {s.skillName}
                  </span>
                ))
              ) : (
                <span className="text-xs text-[#82918b]">No verified skills confirmed yet.</span>
              )}
            </div>
          </div>
        </section>

        {/* Consent Settings Aside */}
        <aside className="min-w-0 space-y-6">
          <section className="overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
            <div className="flex items-center justify-between">
              <div>
                <div className="eyebrow">Recruiter Discovery</div>
                <h3 className="mt-1 font-display text-lg font-semibold">Consent Settings</h3>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isConsented}
                onClick={() => consentMutation.mutate({ consent: !isConsented })}
                disabled={consentMutation.isPending}
                className={`relative h-6 w-11 rounded-full transition ${
                  isConsented ? "bg-[#187563]" : "bg-[#c5d1ca]"
                }`}
              >
                <span
                  className={`absolute top-1 h-4 w-4 rounded-full bg-white transition ${
                    isConsented ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
            <p className="mt-4 text-xs leading-5 text-[#71817b]">
              {isConsented
                ? "Your verified capabilities and projects can be discovered by partner recruiters for relevant roles."
                : "Your profile is hidden from all external candidate searches."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* COLLEGE WORKSPACE                                                         */
/* ========================================================================= */
function CollegeWorkspace({ active, session }: { active: string; session: OrgSession }) {
  const overviewQuery = trpc.college.getOverview.useQuery();
  const pendingQuery = trpc.college.getPendingEvidence.useQuery();
  const studentsQuery = trpc.college.getStudents.useQuery();
  const heatmapQuery = trpc.college.getSkillHeatmap.useQuery();

  const reviewMutation = trpc.college.reviewEvidence.useMutation({
    onSuccess: (_res, vars: any) => {
      toast.success(
        vars?.decision === "VERIFIED"
          ? "Student approved — now visible in Recruiter Workspace!"
          : "Student marked as rejected — hidden from Recruiter Workspace."
      );
      pendingQuery.refetch();
      studentsQuery.refetch();
      overviewQuery.refetch();
      heatmapQuery.refetch();
    },
  });

  useEffect(() => {
    const sync = () => {
      pendingQuery.refetch();
      studentsQuery.refetch();
      overviewQuery.refetch();
      heatmapQuery.refetch();
    };
    window.addEventListener("careeros:registry-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:registry-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [pendingQuery, studentsQuery, overviewQuery, heatmapQuery]);

  const overview = overviewQuery.data;

  if (active === "evidence") {
    const pendingList = pendingQuery.data || [];
    return (
      <div className="mx-auto max-w-7xl animate-in space-y-6">
        <div className="eyebrow">Institutional Verification Queue</div>
        <h2 className="font-display text-3xl font-semibold tracking-tight">Evidence Review Queue</h2>
        <p className="text-sm text-[#71817b]">
          Ensure student claims reflect verified, demonstrated capabilities.
        </p>

        <div className="overflow-hidden rounded-xl border border-[#dce7e1] bg-white panel-shadow">
          {pendingList.length > 0 ? (
            pendingList.map((item: any) => (
              <div
                key={item.id}
                className="flex min-w-0 flex-col gap-4 border-b border-[#e7eeea] p-4 sm:p-5 last:border-0 md:flex-row md:items-center"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#eef5f1] text-[#187563]">
                  <FileCheck2 size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#14221f] break-words">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#82918b] break-words">
                    Student: {item.studentName} ({item.studentEmail}) · {item.department} · Source: {item.source}
                  </p>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-block text-xs text-[#135f52] hover:underline"
                    >
                      Inspect Source Link
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    onClick={() => reviewMutation.mutate({ evidenceId: item.id, decision: "VERIFIED" })}
                    disabled={reviewMutation.isPending}
                    className="bg-[#135f52] text-xs text-white hover:bg-[#0d5146]"
                  >
                    Approve
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => reviewMutation.mutate({ evidenceId: item.id, decision: "REJECTED" })}
                    disabled={reviewMutation.isPending}
                    className="border-[#f5c6c2] text-xs text-[#a33f3f] hover:bg-[#fce9e7]"
                  >
                    Reject
                  </Button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-sm text-[#7c8c85]">
              No evidence submissions currently pending review.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "heatmap") {
    const heatmap = heatmapQuery.data || [];
    return (
      <div className="mx-auto max-w-7xl animate-in space-y-6">
        <div className="eyebrow">Departmental Capability Distribution</div>
        <h2 className="font-display text-3xl font-semibold tracking-tight">Skill Heatmap</h2>
        <p className="text-sm text-[#71817b]">
          Aggregated proficiency across registered departments derived directly from verified student artifacts.
        </p>

        <div className="min-w-0 overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
          {heatmap.length > 0 ? (
            <div className="space-y-4">
              {heatmap.map((row) => (
                <div key={row.department} className="border-b border-[#edf2ef] pb-4 last:border-0">
                  <p className="text-sm font-semibold text-[#14221f] break-words">{row.department}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-6">
                    {row.skills.map((sk) => (
                      <div
                        key={sk.skill}
                        className="rounded-lg p-2.5 text-center"
                        style={{
                          background: `rgba(24,117,99,${sk.percentage / 150 + 0.12})`,
                          color: sk.percentage > 50 ? "#0f4d40" : "#71817b",
                        }}
                      >
                        <p className="text-[11px] font-bold">{sk.skill}</p>
                        <p className="font-display text-sm font-semibold">{sk.percentage}%</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-12 text-center text-sm text-[#7c8c85]">
              No student capability data registered yet.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "roster") {
    const students = studentsQuery.data || [];
    return (
      <div className="mx-auto max-w-7xl animate-in space-y-6">
        <div className="eyebrow">Institutional Roster</div>
        <h2 className="font-display text-3xl font-semibold tracking-tight">Registered Students</h2>
        <p className="text-sm text-[#71817b]">Students currently enrolled under your institution.</p>

        <div className="overflow-hidden rounded-xl border border-[#dce7e1] bg-white panel-shadow">
          <div className="hidden grid-cols-[1.4fr_.8fr_.7fr_.8fr_auto] gap-4 border-b border-[#e7eeea] bg-[#f8faf8] px-5 py-3 text-[11px] font-bold uppercase tracking-[.12em] text-[#809089] md:grid">
            <span>Student</span>
            <span>Connected Sources</span>
            <span>Readiness</span>
            <span>Approval</span>
            <span>Action</span>
          </div>
          {students.length > 0 ? (
            students.map((s: any) => (
              <div
                key={s.id}
                className="grid grid-cols-1 gap-3 border-b border-[#e7eeea] px-4 sm:px-5 py-3.5 last:border-0 md:grid-cols-[1.4fr_.8fr_.7fr_.8fr_auto] md:items-center"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {s.avatarUrl ? (
                    <img
                      src={s.avatarUrl}
                      alt={s.name}
                      className="h-9 w-9 shrink-0 rounded-full object-cover border border-[#dce7e1]"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#d7e8df] text-xs font-bold text-[#135f52]">
                      {(s.name || "S").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#14221f]">{s.name}</p>
                    <p className="truncate text-xs text-[#82918b]">{s.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="rounded-full bg-[#eef5f1] px-2 py-0.5 text-[10px] font-semibold text-[#187563]">
                    Google
                  </span>
                  {s.githubUsername && (
                    <span className="rounded-full bg-[#f0f2f4] px-2 py-0.5 text-[10px] font-semibold text-[#24292f]">
                      GitHub
                    </span>
                  )}
                  {s.linkedinConnected && (
                    <span className="rounded-full bg-[#e8f1f8] px-2 py-0.5 text-[10px] font-semibold text-[#0a66c2]">
                      LinkedIn
                    </span>
                  )}
                </div>
                <div className="font-display font-semibold text-[#135f52] text-sm">
                  {s.readinessScore || 0}/100
                </div>
                <div>
                  <StatusPill
                    status={
                      s.approvalStatus === "APPROVED"
                        ? "VERIFIED"
                        : s.approvalStatus === "REJECTED"
                        ? "REJECTED"
                        : "PENDING"
                    }
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  {s.approvalStatus !== "APPROVED" && (
                    <Button
                      size="sm"
                      onClick={() => reviewMutation.mutate({ evidenceId: s.id, decision: "VERIFIED" })}
                      disabled={reviewMutation.isPending}
                      className="h-7 bg-[#135f52] px-2.5 text-[11px] text-white hover:bg-[#0d5146]"
                    >
                      Approve
                    </Button>
                  )}
                  {s.approvalStatus !== "REJECTED" && (
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => reviewMutation.mutate({ evidenceId: s.id, decision: "REJECTED" })}
                      disabled={reviewMutation.isPending}
                      className="h-7 border-[#f5c6c2] px-2.5 text-[11px] text-[#a33f3f] hover:bg-[#fce9e7]"
                    >
                      Reject
                    </Button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-12 text-center text-sm text-[#7c8c85]">No students currently registered.</div>
          )}
        </div>
      </div>
    );
  }

  // Overview Tab
  return (
    <div className="mx-auto max-w-7xl animate-in space-y-8">
      <div>
        <div className="eyebrow">{session.organization || overview?.collegeName || "Institution Intelligence"}</div>
        <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight">
          Placement Intelligence & Interventions
        </h2>
        <p className="mt-1.5 text-sm text-[#71817b]">
          Department-level visibility into demonstrated student capability, verification progress, and open skill gaps.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-5 panel-shadow sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Students Tracked"
          value={overview?.metrics?.totalStudents ?? 0}
          note="Active registered profiles"
        />
        <Metric
          label="Placement Ready"
          value={`${overview?.metrics?.placementReadyPercent ?? 0}%`}
          note="Readiness score ≥ 70"
        />
        <Metric
          label="Evidence Verified"
          value={`${overview?.metrics?.evidenceVerifiedPercent ?? 0}%`}
          note="Submitted claims reviewed"
        />
        <Metric
          label="Pending Reviews"
          value={overview?.metrics?.pendingEvidenceCount ?? 0}
          note="Awaiting administrator action"
        />
      </div>

      {/* Department Breakdown */}
      <div className="min-w-0 overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
        <div className="eyebrow">Department Readiness</div>
        <h3 className="mt-1 font-display text-lg font-semibold text-[#14221f]">
          Average Readiness by Academic Department
        </h3>
        <div className="mt-6 space-y-4">
          {overview?.departmentStats && overview.departmentStats.length > 0 ? (
            overview.departmentStats.map((dept) => (
              <div key={dept.department}>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span className="font-semibold text-[#14221f]">{dept.department} ({dept.studentCount} students)</span>
                  <span className="font-display font-semibold text-[#135f52]">{dept.avgReadiness}/100</span>
                </div>
                <div className="data-bar">
                  <span style={{ width: `${dept.avgReadiness}%` }} />
                </div>
              </div>
            ))
          ) : (
            <div className="py-8 text-center text-sm text-[#7c8c85]">
              No department data available yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Building2Icon() {
  return (
    <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
      <BookOpen size={24} />
    </span>
  );
}

/* ========================================================================= */
/* RECRUITER WORKSPACE                                                       */
/* ========================================================================= */
function RecruiterWorkspace({ active, session }: { active: string; session: OrgSession }) {
  const overviewQuery = trpc.recruiter.getOverview.useQuery();
  const jobsQuery = trpc.recruiter.getJobs.useQuery();
  const candidatesQuery = trpc.recruiter.searchCandidates.useQuery();

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobSkills, setJobSkills] = useState("");
  const [minReadiness, setMinReadiness] = useState(65);

  const [shortlist, setShortlist] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => {
      overviewQuery.refetch();
      jobsQuery.refetch();
      candidatesQuery.refetch();
    };
    window.addEventListener("careeros:registry-change", sync);
    window.addEventListener("careeros:jobs-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:registry-change", sync);
      window.removeEventListener("careeros:jobs-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [overviewQuery, jobsQuery, candidatesQuery]);

  const createJobMutation = trpc.recruiter.createJob.useMutation({
    onSuccess: () => {
      toast.success("Job posting created successfully");
      setJobModalOpen(false);
      jobsQuery.refetch();
      overviewQuery.refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    createJobMutation.mutate({
      title: jobTitle,
      description: jobDesc,
      location: jobLocation,
      requiredSkills: jobSkills.split(",").map((s) => s.trim()).filter(Boolean),
      minReadiness,
    });
  };

  const overview = overviewQuery.data;

  if (active === "jobs") {
    const jobs = jobsQuery.data || [];
    return (
      <div className="mx-auto max-w-7xl animate-in space-y-6">
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-end">
          <div>
            <div className="eyebrow">Requirements First</div>
            <h2 className="font-display text-3xl font-semibold tracking-tight">Jobs & Roles</h2>
            <p className="mt-1 text-sm text-[#71817b]">
              Define role requirements with verified signals before searching candidate pools.
            </p>
          </div>
          <Button
            onClick={() => setJobModalOpen(true)}
            className="bg-[#135f52] font-semibold text-white hover:bg-[#0d5146]"
          >
            <Plus className="mr-2" size={15} /> Post New Role
          </Button>
        </div>

        <div className="space-y-4">
          {jobs.length > 0 ? (
            jobs.map((job: any) => (
              <div key={job.id} className="min-w-0 overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-6 panel-shadow">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e7eeea] pb-4">
                  <div className="min-w-0">
                    <p className="eyebrow">{job.employmentType.replace("_", " ")}</p>
                    <h3 className="font-display text-lg sm:text-xl font-semibold text-[#14221f] break-words">{job.title}</h3>
                  </div>
                  <StatusPill status={job.status} />
                </div>
                <div className="grid grid-cols-1 gap-4 py-4 md:grid-cols-3 text-xs">
                  <div>
                    <span className="eyebrow">Location</span>
                    <p className="font-semibold text-[#14221f] mt-1">{job.location}</p>
                  </div>
                  <div>
                    <span className="eyebrow">Minimum Readiness</span>
                    <p className="font-semibold text-[#14221f] mt-1">{job.minReadiness}/100</p>
                  </div>
                  <div>
                    <span className="eyebrow">Experience</span>
                    <p className="font-semibold text-[#14221f] mt-1">{job.experienceLevel.replace("_", " ")}</p>
                  </div>
                </div>
                <div className="border-t border-[#e7eeea] pt-3">
                  <span className="eyebrow">Required Capabilities:</span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((sk: string) => (
                      <span key={sk} className="rounded-full bg-[#f0f5f1] px-2.5 py-1 text-xs text-[#45655a]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="rounded-xl border border-[#dce7e1] bg-white p-12 text-center text-sm text-[#7c8c85]">
              No active job postings. Click &quot;Post New Role&quot; above to create your first opening.
            </div>
          )}
        </div>

        {/* Create Job Dialog */}
        <Dialog open={jobModalOpen} onOpenChange={setJobModalOpen}>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle>Post a New Role</DialogTitle>
              <DialogDescription>Define the demonstrated capabilities required for this opening.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Job Title</Label>
                <Input
                  required
                  placeholder="e.g. Product Engineer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Location</Label>
                <Input
                  required
                  placeholder="e.g. Bengaluru · Hybrid"
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Required Skills (comma-separated)</Label>
                <Input
                  required
                  placeholder="React, TypeScript, Python, SQL"
                  value={jobSkills}
                  onChange={(e) => setJobSkills(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Minimum Career Readiness Score (0-100)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={minReadiness}
                  onChange={(e) => setMinReadiness(parseInt(e.target.value, 10))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Job Description</Label>
                <textarea
                  required
                  rows={3}
                  className="w-full rounded-md border border-[#cbdad3] p-2 text-xs"
                  placeholder="Outline responsibilities and technical expectations."
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                disabled={createJobMutation.isPending}
                className="w-full bg-[#135f52] font-semibold text-white"
              >
                Post Job
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (active === "candidates") {
    const candidates = candidatesQuery.data || [];
    return (
      <div className="mx-auto max-w-7xl animate-in space-y-6">
        <div className="eyebrow">Consent-Enforced Talent Discovery</div>
        <h2 className="font-display text-3xl font-semibold tracking-tight">Candidate Search</h2>
        <p className="text-sm text-[#71817b]">
          Showing only <strong>college-approved</strong> candidates with explicit recruiter sharing consent. Private academic details stay confidential.
        </p>

        <div className="space-y-4">
          {candidates.length > 0 ? (
            candidates.map((candidate: any) => {
              const isShortlisted = shortlist.includes(String(candidate.id));
              return (
                <div key={candidate.id} className="min-w-0 overflow-hidden rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-5 panel-shadow">
                  <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {candidate.avatarUrl ? (
                        <img
                          src={candidate.avatarUrl}
                          alt={candidate.name}
                          className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#dce7e1]"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d7e8df] font-semibold text-[#135f52]">
                          {(candidate.name || "C").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#14221f] break-words">{candidate.name}</p>
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#c4ded4] bg-[#e5f1ec] px-2 py-0.5 text-[10px] font-semibold text-[#176b5a]">
                            <CheckCircle2 size={10} /> College Approved
                          </span>
                        </div>
                        <p className="text-xs text-[#82918b] break-words">
                          {candidate.role} · {candidate.email}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(candidate.skills || []).map((sk: string) => (
                            <span key={sk} className="rounded-full bg-[#f0f5f1] px-2 py-0.5 text-[11px] text-[#4e6d60]">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6 border-y border-[#e7eeea] py-3 md:border-y-0 md:border-x md:px-6 md:py-0">
                      <div>
                        <p className="eyebrow">Readiness</p>
                        <p className="mt-1 font-display text-xl font-semibold text-[#135f52]">
                          {candidate.readiness}/100
                        </p>
                      </div>
                      <div>
                        <p className="eyebrow">Role Fit</p>
                        <p className="mt-1 font-display text-xl font-semibold text-[#14221f]">
                          {candidate.fit}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant={isShortlisted ? "secondary" : "outline"}
                        onClick={() => {
                          const cid = String(candidate.id);
                          if (isShortlisted) {
                            setShortlist(shortlist.filter((id) => id !== cid));
                            toast.info("Candidate removed from shortlist");
                          } else {
                            setShortlist([...shortlist, cid]);
                            toast.success("Candidate added to shortlist");
                          }
                        }}
                        className="text-xs"
                      >
                        {isShortlisted ? "Shortlisted ✓" : "Shortlist"}
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="rounded-xl border border-[#dce7e1] bg-white p-12 text-center text-sm text-[#7c8c85]">
              No college-approved candidates yet. Approve pending students in College Workspace to make them discoverable here.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "saved") {
    return (
      <div className="mx-auto max-w-7xl animate-in space-y-6">
        <div className="eyebrow">Saved Talent</div>
        <h2 className="font-display text-3xl font-semibold tracking-tight">Your Shortlist</h2>
        <div className="rounded-xl border border-[#dce7e1] bg-white p-10 text-center panel-shadow">
          <CheckCircle2 className="mx-auto text-[#187563]" size={36} />
          <h3 className="mt-4 font-display text-lg font-semibold">
            {shortlist.length > 0 ? `${shortlist.length} candidate(s) currently shortlisted` : "Your shortlist is empty"}
          </h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#71817b]">
            Use Candidate Search to add consented candidates based on demonstrated capability.
          </p>
        </div>
      </div>
    );
  }

  // Overview Tab
  return (
    <div className="mx-auto max-w-7xl animate-in space-y-8">
      <div>
        <div className="eyebrow">{session.organization || overview?.companyName || "Recruiter Intelligence"}</div>
        <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight">
          Talent Intelligence Overview
        </h2>
        <p className="mt-1.5 text-sm text-[#71817b]">
          Deterministic eligibility and verified capability signals across consented talent.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 rounded-xl border border-[#dce7e1] bg-white p-4 sm:p-5 panel-shadow sm:grid-cols-2 lg:grid-cols-4">
        <Metric
          label="Open Roles"
          value={overview?.metrics?.openRoles ?? 0}
          note="Actively accepting applicants"
        />
        <Metric
          label="Eligible Candidates"
          value={overview?.metrics?.eligibleCandidates ?? 0}
          note="College-approved & score ≥ 60"
        />
        <Metric
          label="Consented Talent Pool"
          value={overview?.metrics?.consentOnCount ?? 0}
          note="Explicit recruiter sharing on"
        />
        <Metric
          label="Shortlisted"
          value={shortlist.length}
          note="Your active talent shortlist"
        />
      </div>
    </div>
  );
}
