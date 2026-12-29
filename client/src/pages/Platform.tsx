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
  ArrowLeft, ArrowRight, ArrowUpRight, BarChart3, Bell, BookOpen, BriefcaseBusiness,
  Check, CheckCircle2, ChevronRight, CircleHelp, Cog, Download, FileCheck2,
  FileText, Github, GraduationCap, Home, LayoutDashboard, LockKeyhole, LogOut,
  Menu, MoreHorizontal, MoreVertical, Network, Play, Plus, Radar, Search, ShieldCheck,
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
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "evidence", label: "Evidence", icon: FileCheck2 },
    { id: "profiles", label: "Profiles", icon: Github },
    { id: "privacy", label: "Privacy", icon: LockKeyhole },
    { id: "roadmap", label: "Roadmap", icon: Target },
    { id: "passport", label: "Passport", icon: ShieldCheck },
  ],
  college: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "evidence", label: "Review Queue", icon: FileCheck2 },
    { id: "heatmap", label: "Skill Heatmap", icon: Radar },
    { id: "roster", label: "Students", icon: UsersRound },
  ],
  recruiter: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "jobs", label: "Roles", icon: BriefcaseBusiness },
    { id: "candidates", label: "Candidates", icon: Search },
    { id: "saved", label: "Shortlist", icon: CheckCircle2 },
  ],
} as const;

function CapsuleMeter({ percent, total = 8, heightClass = "h-8 sm:h-9" }: { percent: number; total?: number; heightClass?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = clamped === 0 ? 0 : Math.max(1, Math.round((clamped / 100) * total));
  return (
    <div className="grid grid-cols-8 gap-1.5 sm:gap-2" aria-label={`${clamped}% meter`}>
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`${heightClass} w-full transition-all duration-300 ${
            idx < filled ? "meter-bar-filled" : "meter-bar-empty"
          }`}
        />
      ))}
    </div>
  );
}

function ConstellationGlow() {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -right-6 -top-2 h-44 w-44 opacity-90"
    >
      <defs>
        <radialGradient id="bentoEmeraldGlow" cx="55%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e8e68" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#124e3b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0c0e11" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="105" cy="86" r="78" fill="url(#bentoEmeraldGlow)" />
      <path d="M68 48L108 72L92 118L138 102L146 62" stroke="#ebff85" strokeOpacity="0.4" strokeWidth="1" />
      <path d="M108 72L146 62" stroke="#4ade80" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="68" cy="48" r="2.5" fill="#ebff85" />
      <circle cx="108" cy="72" r="3" fill="#4ade80" />
      <circle cx="92" cy="118" r="2.2" fill="#ebff85" />
      <circle cx="138" cy="102" r="2.8" fill="#4ade80" />
      <circle cx="146" cy="62" r="2" fill="#ffffff" />
    </svg>
  );
}

function BentoBarChart({
  title,
  legendPrimary,
  legendSecondary,
  chipLabel,
  items,
  emptyText,
}: {
  title: string;
  legendPrimary: string;
  legendSecondary: string;
  chipLabel: string;
  items: { label: string; value: number }[];
  emptyText?: string;
}) {
  const maxVal = Math.max(100, ...items.map((i) => i.value));
  const peakIdx = items.reduce((best, cur, idx, arr) => (cur.value > (arr[best]?.value ?? -1) ? idx : best), 0);
  const peakValue = items[peakIdx]?.value ?? 0;

  return (
    <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 size={16} className="shrink-0 text-[#111315]" />
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#111315] truncate">{title}</h3>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-[#667085]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#111315] dark:bg-[#ebff85]" />
              {legendPrimary}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#dce970]" />
              {legendSecondary}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-3 py-1 text-[11px] font-medium text-[#344054]">
          {chipLabel}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d8dde6] py-10 text-center text-xs text-[#667085]">
          {emptyText || "Connect sources to see live capability trends."}
        </div>
      ) : (
        <div className="mt-6 flex items-end gap-2 sm:gap-3">
          {/* Y Axis */}
          <div className="hidden sm:flex h-40 flex-col justify-between pb-6 pr-1 text-[10px] font-medium text-[#98a2b3]">
            <span>100</span>
            <span>75</span>
            <span>50</span>
            <span>25</span>
          </div>
          {/* Bars */}
          <div className="grid min-w-0 flex-1 items-end gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
            {items.map((item, idx) => {
              const pct = Math.max(0, Math.min(100, Math.round(item.value)));
              const barPct = pct === 0 ? 10 : Math.max(18, Math.round((pct / maxVal) * 100));
              const isPeak = idx === peakIdx && peakValue > 0;
              return (
                <div key={item.label} className="flex min-w-0 flex-col items-center gap-2">
                  <div className="relative flex h-36 sm:h-40 w-full items-end justify-center">
                    {isPeak && (
                      <span
                        className="absolute -top-6 z-10 whitespace-nowrap rounded-full bg-[#0c0e11] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm dark:bg-[#ebff85] dark:text-[#111315]"
                      >
                        {pct}%
                      </span>
                    )}
                    <div
                      className={`w-full max-w-[26px] sm:max-w-[30px] rounded-t-full transition-all duration-500 ${
                        pct === 0
                          ? "bg-[#e6e9ef] dark:bg-[#232a34]"
                          : isPeak
                          ? "bg-[#111315] dark:bg-[#ebff85]"
                          : "bg-[#1b1f25] dark:bg-[#d6e86b]/85"
                      }`}
                      style={{ height: `${barPct}%` }}
                      title={`${item.label}: ${pct}%`}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10px] font-medium text-[#667085]">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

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
    <div className="flex min-h-screen w-full max-w-full overflow-x-clip bg-[#f5f6f8] text-[#111315]">
      {/* Mobile Slide-Out Drawer Backdrop */}
      {mobileNav && (
        <div
          className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileNav(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Dark App Drawer Sheet */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[280px] max-w-[82vw] flex-col rounded-r-[30px] bg-[#0c0e11] px-4 py-6 text-white shadow-2xl transition-transform duration-200 lg:hidden ${
          mobileNav ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-2">
          <Link
            href="/"
            className="flex items-center gap-2.5"
            style={{ ["--logo-mark" as any]: "#ffffff", ["--logo-accent" as any]: "#ebff85" }}
          >
            <BrandLogo className="h-7 w-auto" />
            <span className="font-display text-lg font-bold tracking-tight text-white">
              Career OS<span className="text-[#ebff85]">.</span>
            </span>
          </Link>
          <button
            className="grid h-9 w-9 place-items-center rounded-full bg-white/10 text-white hover:bg-white/20"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <p className="mt-7 px-2 text-[10px] font-bold uppercase tracking-[0.16em] text-white/45">
          {role === "student" ? "Student App" : role === "college" ? "College Portal" : "Recruiter Portal"}
        </p>

        <nav className="mt-3 space-y-1.5" aria-label="Mobile workspace navigation">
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
                className={`flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-sm transition ${
                  isActive
                    ? "bg-[#ebff85] font-semibold text-[#111315]"
                    : "text-white/75 hover:bg-white/10 hover:text-white"
                }`}
              >
                <Icon size={17} />
                <span>{item.label}</span>
                {isActive && <ChevronRight className="ml-auto" size={15} />}
              </button>
            );
          })}
          <Link
            href="/"
            onClick={() => setMobileNav(false)}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-3 text-left text-sm text-white/65 hover:bg-white/10 hover:text-white"
          >
            <Home size={17} />
            <span>Portal Switcher</span>
          </Link>
        </nav>

        <div className="mt-auto pt-4 border-t border-white/10">
          {role === "student" ? (
            isAuthenticated && user ? (
              <div className="flex items-center gap-3 rounded-2xl bg-white/8 p-3">
                {user.avatarUrl ? (
                  <img
                    src={user.avatarUrl}
                    alt={user.fullName}
                    className="h-9 w-9 shrink-0 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#ebff85] text-xs font-bold text-[#111315]">
                    {user.firstName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-white">{user.fullName}</p>
                  <p className="truncate text-[10px] text-white/55">{user.email}</p>
                </div>
                <button
                  onClick={() => {
                    logout();
                    setMobileNav(false);
                    toast.success("Signed out");
                  }}
                  className="rounded-full p-2 text-white/70 hover:bg-white/15 hover:text-[#ebff85]"
                  aria-label="Sign out"
                >
                  <LogOut size={15} />
                </button>
              </div>
            ) : (
              <div className="rounded-2xl bg-white/8 p-3.5 text-center space-y-2.5">
                <p className="text-xs font-medium text-white/80">Student Account</p>
                <GoogleSignInButton label="Sign in with Google" fullWidth className="py-2 text-xs" />
              </div>
            )
          ) : orgSession && orgRole ? (
            <div className="flex items-center gap-3 rounded-2xl bg-white/8 p-3">
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#ebff85] text-xs font-bold text-[#111315]">
                {orgSession.name.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-semibold text-white">{orgSession.name}</p>
                <p className="truncate text-[10px] text-[#ebff85]">{orgSession.organization}</p>
              </div>
              <button
                onClick={() => {
                  clearOrgSession(orgRole);
                  setMobileNav(false);
                  toast.success("Signed out");
                }}
                className="rounded-full p-2 text-white/70 hover:bg-white/15 hover:text-[#ebff85]"
                aria-label="Sign out"
              >
                <LogOut size={15} />
              </button>
            </div>
          ) : null}
        </div>
      </aside>

      {/* Desktop Floating Obsidian Icon Pill Rail */}
      <aside className="hidden lg:flex w-[84px] shrink-0 flex-col items-center py-4 pl-4">
        <div className="sticky top-4 flex h-[calc(100vh-2rem)] w-[62px] flex-col items-center justify-between rounded-[32px] bg-[#0c0e11] py-4 text-white shadow-xl">
          <div className="flex flex-col items-center gap-4">
            <button
              onClick={() => setActive(role === "student" ? "evidence" : role === "recruiter" ? "jobs" : "evidence")}
              className="grid h-10 w-10 place-items-center rounded-full bg-white text-[#111315] shadow-sm transition hover:scale-105 dark:bg-[#ebff85]"
              title={role === "recruiter" ? "Post new role" : "Add evidence"}
              aria-label="Quick add"
            >
              <Plus size={18} />
            </button>

            <nav className="mt-2 flex flex-col items-center gap-1.5" aria-label="Workspace navigation">
              {navByRole[role].map((item) => {
                const Icon = item.icon;
                const isActive = active === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActive(item.id)}
                    title={item.label}
                    aria-label={item.label}
                    className={`grid h-10 w-10 place-items-center rounded-2xl transition ${
                      isActive
                        ? "bg-[#ebff85] text-[#111315] shadow-sm"
                        : "text-white/60 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    <Icon size={18} />
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="flex flex-col items-center gap-2">
            <Link
              href="/"
              title="Portal switcher"
              aria-label="Portal switcher"
              className="grid h-9 w-9 place-items-center rounded-xl text-white/55 transition hover:bg-white/10 hover:text-white"
            >
              <Home size={16} />
            </Link>
            {(role === "student" ? isAuthenticated && user : orgSession && orgRole) && (
              <button
                onClick={() => {
                  if (role === "student") logout();
                  else if (orgRole) clearOrgSession(orgRole);
                  toast.success("Signed out");
                }}
                title="Sign out"
                aria-label="Sign out"
                className="grid h-9 w-9 place-items-center rounded-xl text-white/55 transition hover:bg-white/10 hover:text-[#ebff85]"
              >
                <LogOut size={16} />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Main Content Pane */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Compact Native App Bar */}
        <header className="flex items-center justify-between gap-2 px-4 pt-3.5 pb-1 sm:px-5 lg:px-7 lg:pt-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0c0e11] text-white shadow-sm lg:hidden dark:bg-[#ebff85] dark:text-[#111315]"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
            >
              <Menu size={17} />
            </button>
            <div className="min-w-0 lg:hidden">
              <p className="truncate font-display text-sm font-bold tracking-tight text-[#111315]">
                Career OS<span className="text-[#135f52] dark:text-[#ebff85]">.</span>
              </p>
              <p className="truncate text-[10px] font-medium text-[#667085]">
                {navByRole[role].find((item) => item.id === active)?.label ?? title}
              </p>
            </div>
            <div className="hidden lg:inline-flex items-center gap-2 rounded-full border border-[#e6e9ef] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#344054]">
              <span className="h-2 w-2 rounded-full bg-[#10b981]" />
              <span>{role === "student" ? "Student Workspace" : role === "college" ? "College Intelligence" : "Recruiter Talent Pool"}</span>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle className="h-9 w-9 rounded-full" />
            <Link
              href="/"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 rounded-full border border-[#e6e9ef] bg-white px-3.5 text-xs font-semibold text-[#344054] transition hover:border-[#cfd5de]"
            >
              Portals
            </Link>
            <button
              type="button"
              onClick={() => setActive(role === "student" ? "evidence" : role === "recruiter" ? "jobs" : "evidence")}
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0c0e11] px-3.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
            >
              <Plus size={14} />
              <span>{role === "student" ? "Evidence" : role === "recruiter" ? "Role" : "Review"}</span>
            </button>
          </div>
        </header>

        {/* Native Horizontal Pill Tab Strip (One-tap switching on mobile & desktop) */}
        <div className="w-full min-w-0 px-4 pt-2.5 pb-1 sm:px-5 lg:px-7">
          <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
            {navByRole[role].map((item) => {
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActive(item.id)}
                  className={`shrink-0 whitespace-nowrap px-4 py-2 text-xs font-semibold transition ${
                    isActive ? "bento-pill-active" : "bento-pill hover:border-[#cfd5de]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </div>

        <main className="min-w-0 flex-1 overflow-x-hidden px-4 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6">
          {role === "student" && <StudentWorkspace active={active} setActive={setActive} />}
          {role === "college" && (
            orgSession ? (
              <CollegeWorkspace active={active} setActive={setActive} session={orgSession} />
            ) : (
              <OrgAuthGate role="COLLEGE_ADMIN" onAuthenticated={setOrgSession} />
            )
          )}
          {role === "recruiter" && (
            orgSession ? (
              <RecruiterWorkspace active={active} setActive={setActive} session={orgSession} />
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
      <div className="bento-card mx-auto my-8 max-w-md p-7 text-center animate-in">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-2xl bg-[#0c0e11] text-[#ebff85]">
          <LockKeyhole size={22} />
        </div>
        <h2 className="font-display text-2xl font-bold tracking-tight text-[#111315]">
          Student Sign In
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#667085]">
          Continue with your Google account to view your live readiness score, source coverage, roadmap, and employability passport.
        </p>
        <div className="mt-6 space-y-2.5">
          <GoogleSignInButton label="Continue with Google" fullWidth className="py-2.5" />
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-full border border-[#e6e9ef] bg-[#f5f6f8] py-2.5 text-xs font-semibold text-[#344054] transition hover:border-[#cfd5de]"
          >
            Back to Portals
          </Link>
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

  const firstName = profile?.name ? profile.name.split(" ")[0] : null;
  const profileCompletion = profile?.profileCompletion ?? 0;
  const placementReadiness = profile?.placementReadiness ?? 0;
  const trendItems = [
    { label: "Tech", value: data?.assessment?.technicalScore ?? 0 },
    { label: "Evid.", value: data?.assessment?.evidenceStrengthScore ?? 0 },
    { label: "Impact", value: data?.assessment?.problemSolvingScore ?? 0 },
    { label: "ID", value: data?.assessment?.academicScore ?? 0 },
    { label: "Fit", value: placementReadiness },
    { label: "Sync", value: profileCompletion },
    { label: "Score", value: score },
  ];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      {/* Mixed-weight Editorial Headline + Primary Action (matching reference) */}
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="inline-flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold">
              <span>{firstName ? `Hi ${firstName},` : "Elevating"}</span>
              <span className="inline-grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full border border-[#e6e9ef] bg-white text-[#111315] shadow-xs">
                <Cog size={14} className="sm:h-4 sm:w-4" />
              </span>
              <span>Your Career</span>
            </span>
            <br />
            <span className="mt-1 inline-flex flex-wrap items-center gap-2 font-light text-[#475467]">
              <span>and</span>
              <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315]">
                <Sparkles size={13} className="shrink-0" /> Readiness
              </span>
            </span>
          </h2>
          <p className="mt-2 text-xs text-[#667085] break-words">
            Target role: <strong className="font-semibold text-[#111315]">{profile?.targetRole || "Connect GitHub to detect"}</strong>
            {profile?.department ? ` · ${profile.department}` : ""}
          </p>
        </div>
        <button
          type="button"
          onClick={() => recalculateMutation.mutate()}
          disabled={recalculateMutation.isPending}
          className="inline-flex w-full sm:w-auto shrink-0 items-center justify-center gap-2 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 disabled:opacity-60 dark:bg-[#ebff85] dark:text-[#111315]"
        >
          {recalculateMutation.isPending ? (
            <Loader2 className="animate-spin" size={14} />
          ) : (
            <Sparkles size={14} />
          )}
          <span>Run New AI Audit</span>
        </button>
      </div>

      {/* Main Bento Layout: Left KPIs + Chart, Right Quick Actions + Live Status */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_312px]">
        {/* Left Column */}
        <div className="min-w-0 space-y-4">
          {/* 3 Signature Bento Cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {/* 1. White KPI Card — Readiness Score */}
            <section className="bento-card flex min-w-0 flex-col justify-between gap-5 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full border border-[#e6e9ef] bg-[#f5f6f8] text-[#111315]">
                    <Target size={14} />
                  </span>
                  <span className="truncate text-xs font-semibold text-[#344054]">Readiness Score</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActive("passport")}
                  aria-label="Open passport"
                  className="text-[#98a2b3] hover:text-[#111315]"
                >
                  <MoreVertical size={15} />
                </button>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-4xl font-semibold tracking-tight text-[#111315]">
                    {score}%
                  </span>
                  <span className="rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-2.5 py-0.5 text-[10px] font-semibold text-[#344054]">
                    80% Target
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-[#667085]">
                  {score > 0 ? `${profile?.verifiedEvidence ?? 0} verified artifacts` : "Connect sources to score"}
                </p>
              </div>
              <CapsuleMeter percent={score} />
            </section>

            {/* 2. Electric Lime KPI Card — Sources Synced / Profile Coverage */}
            <section className="bento-card-lime flex min-w-0 flex-col justify-between gap-5 p-5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/10 text-[#111315]">
                    <Radar size={14} />
                  </span>
                  <span className="truncate text-xs font-semibold text-[#111315]">Source Coverage</span>
                </div>
                <button
                  type="button"
                  onClick={() => setActive("profiles")}
                  aria-label="Open profiles"
                  className="text-[#111315]/60 hover:text-[#111315]"
                >
                  <MoreVertical size={15} />
                </button>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-4xl font-semibold tracking-tight text-[#111315]">
                    {profileCompletion}%
                  </span>
                  <span className="rounded-full bg-black/10 px-2.5 py-0.5 text-[10px] font-semibold text-[#111315]">
                    {analyzedCount}/{totalChecks} Linked
                  </span>
                </div>
                <p className="mt-1 truncate text-[11px] text-[#111315]/75">
                  {overallStatus === "complete"
                    ? "All sources analyzed live"
                    : "Google · GitHub · LinkedIn · Docs"}
                </p>
              </div>
              <CapsuleMeter percent={profileCompletion} />
            </section>

            {/* 3. Obsidian Dark AI Action Card */}
            <section className="bento-card-obsidian relative flex min-w-0 flex-col justify-between gap-5 overflow-hidden p-5 sm:col-span-2 lg:col-span-1">
              <ConstellationGlow />
              <div className="relative z-10 min-w-0">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#ebff85]">
                  <Sparkles size={12} /> Autonomous AI
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold leading-tight text-white">
                  Readiness
                  <br />
                  Auto-Scan <ArrowUpRight size={15} className="inline -mt-0.5 text-[#ebff85]" />
                </h3>
                <p className="mt-2 max-w-[210px] text-[11px] leading-relaxed text-white/65">
                  Cross-verify GitHub, LinkedIn, and submitted evidence into one live score.
                </p>
              </div>
              <button
                type="button"
                onClick={() => recalculateMutation.mutate()}
                disabled={recalculateMutation.isPending}
                className="relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#111315] transition hover:opacity-90 disabled:opacity-60"
              >
                {recalculateMutation.isPending ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <span>Analyze Profile</span>
                )}
                <Play size={11} className="fill-current" />
              </button>
            </section>
          </div>

          {/* Rounded Vertical Bar Chart — Capability Trends */}
          <BentoBarChart
            title="Capability Trends"
            legendPrimary="Live Signal"
            legendSecondary="Target Benchmark"
            chipLabel={
              overallStatus === "complete"
                ? "All Sources Synced"
                : overallStatus === "partial"
                ? `${analyzedCount}/${totalChecks} Analyzed`
                : "Ready to Scan"
            }
            items={trendItems}
          />
        </div>

        {/* Right Compact Action Column (matching reference) */}
        <aside className="min-w-0 space-y-3.5">
          {/* 2-up Square Shortcut Cards */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setActive("evidence")}
              className="bento-card flex flex-col items-center justify-center gap-2 p-4 text-center transition hover:-translate-y-0.5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <FileCheck2 size={17} />
              </span>
              <span className="text-xs font-semibold text-[#111315]">Evidence</span>
              <span className="text-[10px] text-[#667085]">{data?.evidence?.length ?? 0} records</span>
            </button>
            <button
              type="button"
              onClick={() => setActive("profiles")}
              className="bento-card flex flex-col items-center justify-center gap-2 p-4 text-center transition hover:-translate-y-0.5"
            >
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <Github size={17} />
              </span>
              <span className="text-xs font-semibold text-[#111315]">Profiles</span>
              <span className="text-[10px] text-[#667085]">GitHub & LinkedIn</span>
            </button>
          </div>

          {/* 3 Clean Action Rows with Corner Arrows */}
          <Link
            href="/student/profile-data"
            className="bento-card flex items-start gap-3 p-4 transition hover:-translate-y-0.5"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <ShieldCheck size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111315]">Verification Matrix</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#667085]">
                Audit Google, GitHub & LinkedIn records side by side.
              </p>
            </div>
            <ArrowUpRight size={15} className="shrink-0 text-[#98a2b3]" />
          </Link>

          <button
            type="button"
            onClick={() => setActive("roadmap")}
            className="bento-card flex w-full items-start gap-3 p-4 text-left transition hover:-translate-y-0.5"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <Target size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111315]">AI Career Roadmap</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#667085]">
                {priorityActions.length > 0
                  ? `${priorityActions.length} prioritized steps from your live gaps.`
                  : "Generate personalized skill-building actions."}
              </p>
            </div>
            <ArrowUpRight size={15} className="shrink-0 text-[#98a2b3]" />
          </button>

          <button
            type="button"
            onClick={() => setActive("passport")}
            className="bento-card flex w-full items-start gap-3 p-4 text-left transition hover:-translate-y-0.5"
          >
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <LockKeyhole size={17} />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-[#111315]">Employability Passport</p>
              <p className="mt-0.5 text-[11px] leading-snug text-[#667085]">
                Shareable verified credentials with privacy consent.
              </p>
            </div>
            <ArrowUpRight size={15} className="shrink-0 text-[#98a2b3]" />
          </button>

          {/* Dark Live Status Card (matching bottom right card in reference) */}
          <div className="bento-card-obsidian p-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#ebff85]/15 text-[#ebff85]">
                  <GraduationCap size={16} />
                </span>
                <p className="truncate text-xs font-semibold text-white">
                  {profile?.name || user?.fullName || "Student Account"}
                </p>
              </div>
              <span
                className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                  approvalStatus === "APPROVED"
                    ? "bg-[#10b981]/20 text-[#34d399]"
                    : approvalStatus === "REJECTED"
                    ? "bg-[#ef4444]/20 text-[#f87171]"
                    : "bg-[#ebff85]/15 text-[#ebff85]"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    approvalStatus === "APPROVED"
                      ? "bg-[#34d399]"
                      : approvalStatus === "REJECTED"
                      ? "bg-[#f87171]"
                      : "bg-[#ebff85]"
                  }`}
                />
                {approvalStatus === "APPROVED"
                  ? "Approved"
                  : approvalStatus === "REJECTED"
                  ? "Rejected"
                  : "Pending"}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 text-[10px] text-white/55">
              <span className="truncate">{user?.email || "Verified Student"}</span>
              <span className="shrink-0 inline-flex items-center gap-1 text-[#ebff85]">
                <ShieldCheck size={11} />
                {approvalStatus === "APPROVED" ? "Recruiter Live" : "College Review"}
              </span>
            </div>
          </div>
        </aside>
      </div>

      {/* Analysis Source Checklist */}
      <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#eceef2]">
          <div className="min-w-0">
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#111315]">
              Source Analysis Checklist
            </h3>
            <p className="text-[11px] text-[#667085] break-words">{analysis?.summary}</p>
          </div>
          {analysis?.analyzedAt && (
            <span className="shrink-0 rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-2.5 py-1 text-[10px] font-medium text-[#344054]">
              {new Date(analysis.analyzedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
            </span>
          )}
        </div>
        <div className="mt-3.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {checks.map((chk) => (
            <div
              key={chk.id}
              className="flex min-w-0 flex-col justify-between rounded-2xl border border-[#e6e9ef] bg-[#f8f9fb] p-3.5 text-xs"
            >
              <div className="min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="min-w-0 break-words font-semibold text-[#111315]">{chk.label}</span>
                  {chk.status === "analyzed" ? (
                    <CheckCircle2 size={14} className="shrink-0 text-[#10b981]" />
                  ) : (
                    <AlertCircle size={14} className="shrink-0 text-[#d97706]" />
                  )}
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-[#667085] break-words">{chk.detail}</p>
              </div>
              {chk.actionLabel && (
                <button
                  type="button"
                  onClick={() => setActive(chk.targetTab)}
                  className="mt-2.5 inline-flex items-center gap-1 self-start text-[11px] font-semibold text-[#111315] hover:underline"
                >
                  {chk.actionLabel} <ArrowRight size={11} />
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Priority Actions & Recent Evidence Split */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#eceef2]">
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#111315]">
              Next Best Actions
            </h3>
            <span className="rounded-full bg-[#ebff85] px-2.5 py-0.5 text-[10px] font-semibold text-[#111315]">
              {priorityActions.length} steps
            </span>
          </div>
          <div className="mt-3 space-y-2">
            {priorityActions.length > 0 ? (
              priorityActions.slice(0, 4).map((item: any) => (
                <div
                  key={item.title}
                  className="flex min-w-0 items-center gap-3 rounded-2xl border border-[#e6e9ef] bg-[#f8f9fb] p-3"
                >
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0c0e11] text-[#ebff85]">
                    <ArrowRight size={13} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[#111315] break-words">{item.title}</p>
                    <p className="truncate text-[11px] text-[#667085]">{item.reason}</p>
                  </div>
                  <span className="shrink-0 whitespace-nowrap text-[10px] font-semibold text-[#667085]">
                    {item.time}
                  </span>
                </div>
              ))
            ) : (
              <p className="py-6 text-center text-xs text-[#667085]">
                All primary actions completed! Keep shipping verified evidence.
              </p>
            )}
          </div>
        </section>

        <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-5">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#eceef2]">
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#111315]">
              Recent Evidence
            </h3>
            <button
              type="button"
              onClick={() => setActive("evidence")}
              className="text-[11px] font-semibold text-[#344054] hover:underline"
            >
              View all ({data?.evidence?.length ?? 0})
            </button>
          </div>
          {data?.evidence && data.evidence.length > 0 ? (
            <div className="mt-2 divide-y divide-[#eceef2]">
              {data.evidence.slice(0, 4).map((item: any) => (
                <div key={item.id} className="flex items-center justify-between gap-3 py-3 first:pt-2">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#f5f6f8] text-[#111315]">
                      <FileCheck2 size={15} />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-[#111315]">{item.title}</p>
                      <p className="truncate text-[10px] text-[#667085]">
                        {item.type} · {item.source}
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
            <div className="py-8 text-center text-xs text-[#667085]">
              No evidence records yet. Tap <strong>+ Evidence</strong> above to add your first artifact.
            </div>
          )}
        </section>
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
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Evidence</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {evidenceList.length} claims
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Back every skill with a verified project, certificate, or OCR document.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
          >
            <Plus size={14} /> Add Claim
          </button>
          <label className="inline-flex flex-1 sm:flex-none cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#e6e9ef] bg-white px-4 py-2.5 text-xs font-semibold text-[#111315] transition hover:border-[#cfd5de]">
            {isUploading ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
            Upload OCR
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

      {/* Evidence Bento List */}
      <div className="bento-card overflow-hidden">
        <div className="hidden grid-cols-[1.5fr_.8fr_.8fr_1fr_auto] gap-4 border-b border-[#eceef2] bg-[#f8f9fb] px-5 py-3 text-[10px] font-bold uppercase tracking-[.14em] text-[#667085] md:grid">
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
              className="grid grid-cols-1 gap-3 border-b border-[#eceef2] px-4 sm:px-5 py-4 last:border-0 md:grid-cols-[1.5fr_.8fr_.8fr_1fr_auto] md:items-center md:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                  {item.source === "GitHub" ? <Github size={16} /> : <FileCheck2 size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111315] break-words">{item.title}</p>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#344054] hover:underline"
                    >
                      View source <ArrowUpRight size={11} />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#667085] md:block">
                <span className="rounded-full bg-[#f5f6f8] px-2.5 py-0.5 text-[11px] font-medium text-[#344054] md:bg-transparent md:p-0">
                  {item.source}
                </span>
                <span className="rounded-full bg-[#f5f6f8] px-2.5 py-0.5 text-[11px] font-medium text-[#344054] md:hidden">
                  {item.type}
                </span>
              </div>
              <div className="hidden text-xs text-[#667085] md:block">{item.type}</div>
              <div className="flex flex-wrap gap-1.5">
                {item.skills && item.skills.length > 0 ? (
                  item.skills.map((s: string) => (
                    <span key={s} className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-2.5 py-0.5 text-[11px] font-medium text-[#344054]">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#98a2b3]">General claim</span>
                )}
              </div>
              <div>
                <StatusPill status={item.verificationStatus} />
              </div>
            </div>
          ))
        ) : (
          <div className="p-10 sm:p-12 text-center">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <FileCheck2 size={22} />
            </span>
            <p className="text-sm font-semibold text-[#111315]">No evidence added yet</p>
            <p className="mt-1 text-xs text-[#667085]">
              Upload a certificate or add a project claim above to boost your readiness score.
            </p>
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
              className="w-full rounded-full bg-[#0c0e11] font-semibold text-white hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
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
                        ? "bento-pill-active"
                        : "bento-pill"
                    }`}
                  >
                    {sk} {isSelected ? "✓" : "+"}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" className="rounded-full" onClick={() => setOcrModalOpen(false)}>
                Dismiss
              </Button>
              <Button
                onClick={() => confirmSkillsMutation.mutate({ skills: selectedSkills })}
                disabled={confirmSkillsMutation.isPending || selectedSkills.length === 0}
                className="rounded-full bg-[#0c0e11] font-semibold text-white dark:bg-[#ebff85] dark:text-[#111315]"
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
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Career</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              <Sparkles size={13} /> Roadmap
            </span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs text-[#667085]">
            Targeted, evidence-generating actions prioritized by your target role requirements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => generateRecsMutation.mutate({})}
          disabled={generateRecsMutation.isPending}
          className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
        >
          {generateRecsMutation.isPending ? (
            <Loader2 className="animate-spin" size={14} />
          ) : (
            <Sparkles size={14} />
          )}
          {freshRec || savedRec ? "Refresh with AI" : "Generate Roadmap"}
        </button>
      </div>

      {readinessSummary && (
        <div className="bento-card-lime p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#111315]/70">
              AI Readiness Summary
            </span>
            {primaryRoleFitScore !== null && (
              <span className="rounded-full bg-[#111315] px-3 py-0.5 text-[11px] font-semibold text-[#ebff85]">
                {primaryRoleFitScore}% role fit
              </span>
            )}
          </div>
          <p className="mt-2.5 text-sm leading-6 text-[#111315]">{readinessSummary}</p>
          {recommendedRoles.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {recommendedRoles.map((role: string) => (
                <span key={role} className="rounded-full bg-black/10 px-3 py-1 text-[11px] font-semibold text-[#111315]">
                  {role}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
        <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#eceef2] pb-3">
            <h3 className="font-display text-base font-semibold text-[#111315]">
              Recommended Actions
            </h3>
            <span className="rounded-full bg-[#f5f6f8] px-2.5 py-0.5 text-[11px] font-semibold text-[#344054]">
              {tasks.length} steps
            </span>
          </div>
          <div className="divide-y divide-[#eceef2]">
            {tasks.length > 0 ? tasks.map((task: { title: string; skill?: string; time?: string; reason?: string }) => (
              <div key={task.title} className="flex min-w-0 items-start gap-3 py-4">
                <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0c0e11] text-[#ebff85]">
                  <Check size={13} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#111315] break-words">{task.title}</p>
                    {task.skill && (
                      <span className="rounded-full bg-[#ebff85] px-2.5 py-0.5 text-[10px] font-semibold text-[#111315]">
                        {task.skill}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#667085] break-words">{task.reason}</p>
                  {task.time && (
                    <p className="mt-1.5 text-[11px] font-semibold text-[#344054]">Est. effort: {task.time}</p>
                  )}
                </div>
              </div>
            )) : <p className="py-8 text-center text-xs text-[#667085]">No recommendations yet — tap &quot;Generate Roadmap&quot; above.</p>}
          </div>
        </section>

        <aside className="min-w-0 space-y-4">
          <div className="bento-card-obsidian relative overflow-hidden p-5">
            <ConstellationGlow />
            <div className="relative z-10">
              <p className="text-[11px] font-semibold text-[#ebff85]">Career OS Principle</p>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-white">Activity vs. Evidence</h3>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                A roadmap step counts when it produces an inspectable artifact a reviewer or recruiter can verify.
              </p>
            </div>
          </div>

          {skillGaps.length > 0 && (
            <div className="bento-card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#667085]">Skill Gaps</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {skillGaps.map((skill: string) => (
                  <span key={skill} className="rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-3 py-1 text-[11px] font-semibold text-[#111315]">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {learningPriorities.length > 0 && (
            <div className="bento-card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#667085]">Learning Priorities</p>
              <ul className="mt-3 space-y-2 text-xs text-[#344054]">
                {learningPriorities.map((item: string) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111315] dark:bg-[#ebff85]" />
                    <span className="break-words">{item}</span>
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
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Employability</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              <ShieldCheck size={13} /> Passport
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            A verified passport of demonstrated capabilities. Private academic details stay confidential.
          </p>
        </div>
        <button
          type="button"
          onClick={() => toast.success("Employability Passport exported as PDF")}
          className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
        >
          <Download size={14} /> Export Passport
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)]">
        <section className="bento-card min-w-0 w-full overflow-hidden">
          <div className="bento-card-obsidian relative overflow-hidden rounded-b-none border-0 p-5 sm:p-7">
            <ConstellationGlow />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ebff85]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#ebff85]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ebff85]" /> Verified Passport
                </span>
                <h3 className="mt-2.5 font-display text-xl sm:text-2xl font-bold text-white break-words">
                  {profile?.name || "Career OS Student"}
                </h3>
                <p className="mt-1 text-xs text-white/65 break-words">
                  {profile?.targetRole || "Connect profiles to detect role"}
                  {profile?.graduationYear ? ` · Class of ${profile.graduationYear}` : ""}
                </p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#ebff85] text-[#111315]">
                <ShieldCheck size={22} />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4 p-4 sm:p-6 border-b border-[#eceef2]">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Readiness</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#111315]">
                {profile?.employabilityScore ?? 0}%
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Evidence</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#111315]">
                {profile?.verifiedEvidence ?? 0}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Role Fit</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#111315]">
                {profile?.placementReadiness ?? 0}%
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#667085]">Readiness Meter</p>
              <CapsuleMeter percent={profile?.employabilityScore ?? 0} heightClass="h-6 sm:h-7" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Verified Capabilities</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {data?.skills && data.skills.length > 0 ? (
                  data.skills.map((s: any) => (
                    <span
                      key={s.id}
                      className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-3 py-1 text-xs font-medium text-[#111315]"
                    >
                      {s.skillName}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#667085]">No verified skills confirmed yet.</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Consent Settings Aside */}
        <aside className="min-w-0 space-y-4">
          <section className="bento-card-lime p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#111315]/70">Recruiter Discovery</p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#111315]">Consent Toggle</h3>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isConsented}
                onClick={() => consentMutation.mutate({ consent: !isConsented })}
                disabled={consentMutation.isPending}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  isConsented ? "bg-[#0c0e11]" : "bg-black/20"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    isConsented ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#111315]/80">
              {isConsented
                ? "Your verified capabilities can be discovered by partner recruiters once approved by your college."
                : "Your profile is hidden from all external recruiter searches."}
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
function CollegeWorkspace({ active, setActive, session }: { active: string; setActive: (tab: string) => void; session: OrgSession }) {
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
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Review</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {pendingList.length} pending
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Approve student profiles to unlock visibility inside Recruiter Workspace.
          </p>
        </div>

        <div className="bento-card overflow-hidden">
          {pendingList.length > 0 ? (
            pendingList.map((item: any) => (
              <div
                key={item.id}
                className="flex min-w-0 flex-col gap-4 border-b border-[#eceef2] p-4 sm:p-5 last:border-0 md:flex-row md:items-center"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                  <FileCheck2 size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111315] break-words">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#667085] break-words">
                    {item.studentName} ({item.studentEmail}) · {item.department} · {item.source}
                  </p>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#111315] hover:underline"
                    >
                      Inspect Source <ArrowUpRight size={11} />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ evidenceId: item.id, decision: "VERIFIED" })}
                    disabled={reviewMutation.isPending}
                    className="rounded-full bg-[#0c0e11] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60 dark:bg-[#ebff85] dark:text-[#111315]"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ evidenceId: item.id, decision: "REJECTED" })}
                    disabled={reviewMutation.isPending}
                    className="rounded-full border border-[#f5c6c2] bg-white px-4 py-2 text-xs font-semibold text-[#b42318] transition hover:bg-[#fef3f2] disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 sm:p-12 text-center">
              <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <CheckCircle2 size={22} />
              </span>
              <p className="text-sm font-semibold text-[#111315]">Queue is all caught up</p>
              <p className="mt-1 text-xs text-[#667085]">No student submissions currently pending review.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "heatmap") {
    const heatmap = heatmapQuery.data || [];
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Skill</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              Heatmap
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Aggregated proficiency across registered departments from verified student artifacts.
          </p>
        </div>

        <div className="bento-card min-w-0 overflow-hidden p-4 sm:p-6">
          {heatmap.length > 0 ? (
            <div className="space-y-5">
              {heatmap.map((row) => (
                <div key={row.department} className="border-b border-[#eceef2] pb-5 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#111315] break-words">{row.department}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-6">
                    {row.skills.map((sk) => (
                      <div
                        key={sk.skill}
                        className={`rounded-2xl p-3 text-center border ${
                          sk.percentage >= 70
                            ? "bg-[#ebff85] border-black/5 text-[#111315]"
                            : sk.percentage >= 40
                            ? "bg-[#0c0e11] border-transparent text-white"
                            : "bg-[#f5f6f8] border-[#e6e9ef] text-[#344054]"
                        }`}
                      >
                        <p className="text-[11px] font-semibold truncate">{sk.skill}</p>
                        <p className="font-display mt-0.5 text-base font-bold">{sk.percentage}%</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-[#667085]">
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
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Registered</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {students.length} students
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">Students currently enrolled under your institution.</p>
        </div>

        <div className="bento-card overflow-hidden">
          <div className="hidden grid-cols-[1.4fr_.8fr_.7fr_.8fr_auto] gap-4 border-b border-[#eceef2] bg-[#f8f9fb] px-5 py-3 text-[10px] font-bold uppercase tracking-[.14em] text-[#667085] md:grid">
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
                className="grid grid-cols-1 gap-3 border-b border-[#eceef2] px-4 sm:px-5 py-4 last:border-0 md:grid-cols-[1.4fr_.8fr_.7fr_.8fr_auto] md:items-center"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {s.avatarUrl ? (
                    <img
                      src={s.avatarUrl}
                      alt={s.name}
                      className="h-9 w-9 shrink-0 rounded-full object-cover border border-[#e6e9ef]"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0c0e11] text-xs font-bold text-[#ebff85]">
                      {(s.name || "S").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111315]">{s.name}</p>
                    <p className="truncate text-xs text-[#667085]">{s.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="rounded-full bg-[#f5f6f8] border border-[#e6e9ef] px-2.5 py-0.5 text-[10px] font-semibold text-[#111315]">
                    Google
                  </span>
                  {s.githubUsername && (
                    <span className="rounded-full bg-[#0c0e11] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      GitHub
                    </span>
                  )}
                  {s.linkedinConnected && (
                    <span className="rounded-full bg-[#e8f1f8] px-2.5 py-0.5 text-[10px] font-semibold text-[#0a66c2]">
                      LinkedIn
                    </span>
                  )}
                </div>
                <div className="font-display font-bold text-[#111315] text-sm">
                  {s.readinessScore || 0}%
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
                <div className="flex flex-wrap items-center gap-1.5">
                  {s.approvalStatus !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => reviewMutation.mutate({ evidenceId: s.id, decision: "VERIFIED" })}
                      disabled={reviewMutation.isPending}
                      className="rounded-full bg-[#0c0e11] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
                    >
                      Approve
                    </button>
                  )}
                  {s.approvalStatus !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => reviewMutation.mutate({ evidenceId: s.id, decision: "REJECTED" })}
                      disabled={reviewMutation.isPending}
                      className="rounded-full border border-[#f5c6c2] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#b42318] hover:bg-[#fef3f2]"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 text-center text-xs text-[#667085]">No students currently registered.</div>
          )}
        </div>
      </div>
    );
  }

  // Overview Tab
  const readyPct = overview?.metrics?.placementReadyPercent ?? 0;
  const verifiedPct = overview?.metrics?.evidenceVerifiedPercent ?? 0;
  const pendingCount = overview?.metrics?.pendingEvidenceCount ?? 0;
  const deptBars = (overview?.departmentStats || []).map((d) => ({
    label: d.department.split(" ")[0],
    value: d.avgReadiness,
  }));

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div>
        <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
          <span className="inline-flex flex-wrap items-center gap-x-2 font-semibold">
            <span>Managing</span>
            <span className="inline-grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full border border-[#e6e9ef] bg-white">
              <Cog size={14} />
            </span>
            <span>Campus</span>
          </span>
          <br />
          <span className="mt-1 inline-flex flex-wrap items-center gap-2 font-light text-[#475467]">
            <span>and</span>
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315]">
              <Sparkles size={13} /> Readiness
            </span>
          </span>
        </h2>
        <p className="mt-2 text-xs text-[#667085]">
          {session.organization || overview?.collegeName || "Institution Intelligence"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_312px]">
        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <section className="bento-card flex min-w-0 flex-col justify-between gap-5 p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f5f6f8] text-[#111315]">
                  <GraduationCap size={14} />
                </span>
                <span className="text-xs font-semibold text-[#344054]">Placement Ready</span>
              </div>
              <div>
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="font-display text-4xl font-semibold text-[#111315]">{readyPct}%</span>
                  <span className="rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-2.5 py-0.5 text-[10px] font-semibold text-[#344054]">
                    {overview?.metrics?.totalStudents ?? 0} Students
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-[#667085]">Readiness score ≥ 70</p>
              </div>
              <CapsuleMeter percent={readyPct} />
            </section>

            <section className="bento-card-lime flex min-w-0 flex-col justify-between gap-5 p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/10 text-[#111315]">
                  <CheckCircle2 size={14} />
                </span>
                <span className="text-xs font-semibold text-[#111315]">Verified Evidence</span>
              </div>
              <div>
                <span className="font-display text-4xl font-semibold text-[#111315]">{verifiedPct}%</span>
                <p className="mt-1 text-[11px] text-[#111315]/75">Claims reviewed by admin</p>
              </div>
              <CapsuleMeter percent={verifiedPct} />
            </section>

            <section className="bento-card-obsidian relative flex min-w-0 flex-col justify-between gap-5 overflow-hidden p-5 sm:col-span-2 lg:col-span-1">
              <ConstellationGlow />
              <div className="relative z-10">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#ebff85]">
                  <Sparkles size={12} /> Approval Queue
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  {pendingCount} Pending Reviews
                </h3>
                <p className="mt-2 text-[11px] text-white/65">
                  Approve students to unlock recruiter discovery across verified roles.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActive("evidence")}
                className="relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#111315]"
              >
                Review Queue <Play size={11} className="fill-current" />
              </button>
            </section>
          </div>

          <BentoBarChart
            title="Department Readiness"
            legendPrimary="Avg Score"
            legendSecondary="Target"
            chipLabel="Live Campus Data"
            items={deptBars}
            emptyText="Students will appear here once they sign in and link sources."
          />
        </div>

        <aside className="min-w-0 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setActive("roster")} className="bento-card flex flex-col items-center gap-2 p-4 text-center">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <UsersRound size={17} />
              </span>
              <span className="text-xs font-semibold text-[#111315]">Students</span>
            </button>
            <button type="button" onClick={() => setActive("heatmap")} className="bento-card flex flex-col items-center gap-2 p-4 text-center">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <Radar size={17} />
              </span>
              <span className="text-xs font-semibold text-[#111315]">Heatmap</span>
            </button>
          </div>
          <div className="bento-card-obsidian p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-white">{session.name}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#10b981]/20 px-2 py-0.5 text-[10px] font-semibold text-[#34d399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" /> Admin Active
              </span>
            </div>
            <p className="mt-2 truncate text-[10px] text-white/55">{session.email}</p>
          </div>
        </aside>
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
function RecruiterWorkspace({ active, setActive, session }: { active: string; setActive: (tab: string) => void; session: OrgSession }) {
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
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
              <span className="font-semibold">Open</span>{" "}
              <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
                {jobs.length} roles
              </span>
            </h2>
            <p className="mt-1.5 text-xs text-[#667085]">
              Define role requirements with verified signals before searching candidate pools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJobModalOpen(true)}
            className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
          >
            <Plus size={14} /> Post New Role
          </button>
        </div>

        <div className="space-y-4">
          {jobs.length > 0 ? (
            jobs.map((job: any) => (
              <div key={job.id} className="bento-card min-w-0 overflow-hidden p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceef2] pb-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#667085]">
                      {job.employmentType.replace("_", " ")}
                    </p>
                    <h3 className="font-display mt-0.5 text-lg sm:text-xl font-bold text-[#111315] break-words">
                      {job.title}
                    </h3>
                  </div>
                  <StatusPill status={job.status} />
                </div>
                <div className="grid grid-cols-1 gap-4 py-4 md:grid-cols-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Location</span>
                    <p className="font-semibold text-[#111315] mt-1">{job.location}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Minimum Readiness</span>
                    <p className="font-semibold text-[#111315] mt-1">{job.minReadiness}%</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Experience</span>
                    <p className="font-semibold text-[#111315] mt-1">{job.experienceLevel.replace("_", " ")}</p>
                  </div>
                </div>
                <div className="border-t border-[#eceef2] pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Required Capabilities</span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((sk: string) => (
                      <span key={sk} className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-3 py-1 text-[11px] font-semibold text-[#111315]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="bento-card p-10 sm:p-12 text-center">
              <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <BriefcaseBusiness size={22} />
              </span>
              <p className="text-sm font-semibold text-[#111315]">No open roles yet</p>
              <p className="mt-1 text-xs text-[#667085]">Tap &quot;Post New Role&quot; above to create your first opening.</p>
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
                className="w-full rounded-full bg-[#0c0e11] font-semibold text-white dark:bg-[#ebff85] dark:text-[#111315]"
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
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Approved</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {candidates.length} talent
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Showing only <strong>college-approved</strong> candidates with explicit recruiter sharing consent.
          </p>
        </div>

        <div className="space-y-3.5">
          {candidates.length > 0 ? (
            candidates.map((candidate: any) => {
              const isShortlisted = shortlist.includes(String(candidate.id));
              return (
                <div key={candidate.id} className="bento-card min-w-0 overflow-hidden p-4 sm:p-5">
                  <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {candidate.avatarUrl ? (
                        <img
                          src={candidate.avatarUrl}
                          alt={candidate.name}
                          className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#e6e9ef]"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#0c0e11] font-bold text-[#ebff85]">
                          {(candidate.name || "C").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#111315] break-words">{candidate.name}</p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#10b981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                            <CheckCircle2 size={10} /> College Approved
                          </span>
                        </div>
                        <p className="text-xs text-[#667085] break-words">
                          {candidate.role} · {candidate.email}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(candidate.skills || []).map((sk: string) => (
                            <span key={sk} className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-2.5 py-0.5 text-[11px] font-medium text-[#344054]">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6 border-y border-[#eceef2] py-3 md:border-y-0 md:border-x md:px-6 md:py-0">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Readiness</p>
                        <p className="mt-1 font-display text-xl font-bold text-[#111315]">
                          {candidate.readiness}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Role Fit</p>
                        <p className="mt-1 font-display text-xl font-bold text-[#111315]">
                          {candidate.fit}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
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
                        className={`w-full md:w-auto rounded-full px-4 py-2 text-xs font-semibold transition ${
                          isShortlisted
                            ? "bg-[#ebff85] text-[#111315]"
                            : "bg-[#0c0e11] text-white hover:opacity-90 dark:bg-white dark:text-[#111315]"
                        }`}
                      >
                        {isShortlisted ? "Shortlisted ✓" : "Shortlist"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bento-card p-10 sm:p-12 text-center text-xs text-[#667085]">
              No college-approved candidates yet. Approve pending students in College Workspace to make them discoverable here.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "saved") {
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
          <span className="font-semibold">Your</span>{" "}
          <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
            {shortlist.length} saved
          </span>
        </h2>
        <div className="bento-card p-10 text-center">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#0c0e11] text-[#ebff85]">
            <CheckCircle2 size={22} />
          </span>
          <h3 className="font-display text-lg font-bold text-[#111315]">
            {shortlist.length > 0 ? `${shortlist.length} candidate(s) shortlisted` : "Your shortlist is empty"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#667085]">
            Use Candidates to save college-approved profiles based on verified capability.
          </p>
        </div>
      </div>
    );
  }

  // Overview Tab
  const openRoles = overview?.metrics?.openRoles ?? 0;
  const eligible = overview?.metrics?.eligibleCandidates ?? 0;
  const consented = overview?.metrics?.consentOnCount ?? 0;
  const poolRatio = consented > 0 ? Math.round((eligible / consented) * 100) : 0;

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div>
        <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
          <span className="inline-flex flex-wrap items-center gap-x-2 font-semibold">
            <span>Hiring</span>
            <span className="inline-grid h-7 w-7 sm:h-8 sm:w-8 place-items-center rounded-full border border-[#e6e9ef] bg-white">
              <BriefcaseBusiness size={14} />
            </span>
            <span>Verified</span>
          </span>
          <br />
          <span className="mt-1 inline-flex flex-wrap items-center gap-2 font-light text-[#475467]">
            <span>ready</span>
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315]">
              <Sparkles size={13} /> Talent
            </span>
          </span>
        </h2>
        <p className="mt-2 text-xs text-[#667085]">
          {session.organization || overview?.companyName || "Recruiter Intelligence"}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_312px]">
        <div className="min-w-0 space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <section className="bento-card flex min-w-0 flex-col justify-between gap-5 p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#f5f6f8] text-[#111315]">
                  <Search size={14} />
                </span>
                <span className="text-xs font-semibold text-[#344054]">Eligible Pool</span>
              </div>
              <div>
                <span className="font-display text-4xl font-semibold text-[#111315]">{eligible}</span>
                <p className="mt-1 text-[11px] text-[#667085]">College-approved & score ≥ 60</p>
              </div>
              <CapsuleMeter percent={poolRatio} />
            </section>

            <section className="bento-card-lime flex min-w-0 flex-col justify-between gap-5 p-5">
              <div className="flex items-center gap-2">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-black/10 text-[#111315]">
                  <BriefcaseBusiness size={14} />
                </span>
                <span className="text-xs font-semibold text-[#111315]">Open Roles</span>
              </div>
              <div>
                <span className="font-display text-4xl font-semibold text-[#111315]">{openRoles}</span>
                <p className="mt-1 text-[11px] text-[#111315]/75">{shortlist.length} candidates shortlisted</p>
              </div>
              <CapsuleMeter percent={Math.min(100, openRoles * 20)} />
            </section>

            <section className="bento-card-obsidian relative flex min-w-0 flex-col justify-between gap-5 overflow-hidden p-5 sm:col-span-2 lg:col-span-1">
              <ConstellationGlow />
              <div className="relative z-10">
                <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#ebff85]">
                  <Sparkles size={12} /> Talent Discovery
                </p>
                <h3 className="mt-2 font-display text-xl font-semibold text-white">
                  {consented} Consented Profiles
                </h3>
                <p className="mt-2 text-[11px] text-white/65">
                  Browse only college-approved candidates with verified proof.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActive("candidates")}
                className="relative z-10 inline-flex w-full items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#111315]"
              >
                Search Talent <Play size={11} className="fill-current" />
              </button>
            </section>
          </div>
        </div>

        <aside className="min-w-0 space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <button type="button" onClick={() => setActive("jobs")} className="bento-card flex flex-col items-center gap-2 p-4 text-center">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <Plus size={17} />
              </span>
              <span className="text-xs font-semibold text-[#111315]">Post Role</span>
            </button>
            <button type="button" onClick={() => setActive("saved")} className="bento-card flex flex-col items-center gap-2 p-4 text-center">
              <span className="grid h-9 w-9 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <CheckCircle2 size={17} />
              </span>
              <span className="text-xs font-semibold text-[#111315]">Shortlist</span>
            </button>
          </div>
          <div className="bento-card-obsidian p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="truncate text-xs font-semibold text-white">{session.name}</p>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#10b981]/20 px-2 py-0.5 text-[10px] font-semibold text-[#34d399]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#34d399]" /> Verified
              </span>
            </div>
            <p className="mt-2 truncate text-[10px] text-white/55">{session.email}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
