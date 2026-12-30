import DevicePreview3D from "@/components/DevicePreview3D";
import AnimatedBackground from "@/components/AnimatedBackground";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";
import AppLoginHub from "@/components/AppLoginHub";
import { useAuth } from "@/_core/hooks/useAuth";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  ArrowRight,
  BarChart3,
  Check,
  ClipboardCheck,
  Github,
  GraduationCap,
  LogOut,
  Menu,
  ShieldCheck,
  UsersRound,
  X,
} from "lucide-react";
import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "wouter";

const roles = [
  {
    title: "Student portal",
    copy: "Turn your work into a clear, evidence-backed career story.",
    href: "/student",
    ctaLabel: "Open Student Workspace",
    icon: GraduationCap,
  },
  {
    title: "College intelligence",
    copy: "See readiness across departments and act before placement season.",
    href: "/college",
    ctaLabel: "Open College Workspace",
    icon: BarChart3,
  },
  {
    title: "Recruiter workspace",
    copy: "Find relevant, consented talent by demonstrated capability.",
    href: "/recruiter",
    ctaLabel: "Open Recruiter Workspace",
    icon: UsersRound,
  },
];

export default function Home() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();

  const isAppMode =
    typeof window !== "undefined" &&
    (new URLSearchParams(window.location.search).get("mode") === "app" ||
      navigator.userAgent.includes("CareerOSApp") ||
      navigator.userAgent.includes("CareerOSiOS") ||
      (window.navigator as any).standalone === true ||
      window.matchMedia?.("(display-mode: standalone)").matches);

  if (isAppMode) {
    return <AppLoginHub />;
  }

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#f5f6f8] text-[#111315]">
      <header className="sticky top-0 z-40 border-b border-[#e6e9ef]/80 bg-[#f5f6f8]/95 md:backdrop-blur-md">
        <div className="mx-auto grid h-16 max-w-7xl grid-cols-[auto_1fr_auto] items-center gap-4 px-5 lg:px-8">
          {/* Brand */}
          <Link href="/" className="flex shrink-0 items-center gap-2.5 whitespace-nowrap" aria-label="Career OS home">
            <BrandLogo className="h-8 w-auto shrink-0 transition-transform hover:scale-105" />
            <div className="flex flex-col leading-none">
              <span className="font-display text-lg font-bold tracking-tight text-[#111315] whitespace-nowrap">
                Career OS<span className="text-[#135f52] dark:text-[#ebff85]">.</span>
              </span>
              <span className="mt-0.5 text-[9px] font-semibold uppercase tracking-[0.14em] text-[#667085] whitespace-nowrap">
                Readiness Platform
              </span>
            </div>
          </Link>

          {/* Centered Navigation Pill */}
          <nav
            className="hidden items-center justify-self-center gap-1 rounded-full border border-[#e6e9ef] bg-white p-1 text-sm font-medium text-[#475467] shadow-xs lg:flex"
            aria-label="Main navigation"
          >
            <a
              href="#how-it-works"
              className="whitespace-nowrap rounded-full px-4 py-1.5 transition-colors hover:bg-[#f5f6f8] hover:text-[#111315]"
            >
              How it works
            </a>
            <a
              href="#for-teams"
              className="whitespace-nowrap rounded-full px-4 py-1.5 transition-colors hover:bg-[#f5f6f8] hover:text-[#111315]"
            >
              For teams
            </a>
            <a
              href="#passport"
              className="whitespace-nowrap rounded-full px-4 py-1.5 transition-colors hover:bg-[#f5f6f8] hover:text-[#111315]"
            >
              Passport
            </a>
          </nav>

          {/* Right Actions */}
          <div className="hidden shrink-0 items-center gap-2.5 lg:flex">
            <ThemeToggle className="rounded-full" />
            {isAuthenticated && user ? (
              <DropdownMenu>
                <DropdownMenuTrigger className="inline-flex items-center gap-2 whitespace-nowrap rounded-full border border-[#e6e9ef] bg-white px-2.5 py-1.5 text-sm font-medium text-[#111315] shadow-xs transition hover:bg-[#f5f6f8]">
                  {user.avatarUrl ? (
                    <img
                      src={user.avatarUrl}
                      alt={user.fullName}
                      className="h-6 w-6 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <span className="grid h-6 w-6 place-items-center rounded-full bg-[#0c0e11] text-[11px] font-bold text-[#ebff85]">
                      {user.firstName.charAt(0).toUpperCase()}
                    </span>
                  )}
                  <span className="max-w-[120px] truncate">{user.firstName}</span>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 border border-[#e6e9ef] bg-white p-1.5 shadow-xl">
                  <div className="border-b border-[#eceef2] px-2.5 py-2">
                    <p className="truncate text-xs font-semibold text-[#111315]">{user.fullName}</p>
                    <p className="truncate text-[11px] text-[#667085]">{user.email}</p>
                  </div>
                  <DropdownMenuItem
                    onClick={() => logout()}
                    className="mt-1 cursor-pointer gap-2 text-xs font-medium text-[#b42318] hover:bg-[#fef3f2]"
                  >
                    <LogOut size={14} /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <GoogleSignInButton label="Sign in" />
            )}
            <Link
              href="/student"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#0c0e11] px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
            >
              <span>Open Workspace</span>
              <ArrowRight size={14} className="shrink-0" />
            </Link>
          </div>

          {/* Mobile Actions */}
          <div className="flex items-center justify-self-end gap-2 lg:hidden">
            <ThemeToggle className="h-9 w-9 rounded-full" />
            <button
              className="grid h-9 w-9 place-items-center rounded-full bg-[#0c0e11] text-white dark:bg-[#ebff85] dark:text-[#111315]"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Toggle menu"
            >
              {menuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {menuOpen && (
          <div className="border-t border-[#dfe8e2] bg-white px-5 py-4 lg:hidden">
            <div className="flex flex-col gap-2 text-sm">
              <a
                href="#how-it-works"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 font-medium text-[#4d615a] hover:bg-[#f2f6f3] hover:text-[#135f52]"
              >
                How it works
              </a>
              <a
                href="#for-teams"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 font-medium text-[#4d615a] hover:bg-[#f2f6f3] hover:text-[#135f52]"
              >
                For teams
              </a>
              <a
                href="#passport"
                onClick={() => setMenuOpen(false)}
                className="rounded-lg px-3 py-2 font-medium text-[#4d615a] hover:bg-[#f2f6f3] hover:text-[#135f52]"
              >
                Employability Passport
              </a>
              <div className="mt-2 border-t border-[#edf2ef] pt-3 flex flex-col gap-2">
                <p className="px-3 text-[11px] font-bold uppercase tracking-wider text-[#73837c]">
                  Account & Workspaces
                </p>
                {isAuthenticated && user ? (
                  <div className="flex items-center justify-between gap-2 rounded-lg border border-[#dce7e1] bg-[#f7f8f5] px-3 py-2">
                    <div className="flex min-w-0 items-center gap-2">
                      {user.avatarUrl ? (
                        <img
                          src={user.avatarUrl}
                          alt={user.fullName}
                          className="h-7 w-7 rounded-full object-cover"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <span className="grid h-7 w-7 place-items-center rounded-full bg-[#135f52] text-xs font-bold text-white">
                          {user.firstName.charAt(0).toUpperCase()}
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[#14221f]">{user.fullName}</p>
                        <p className="truncate text-[10px] text-[#71817b]">{user.email}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="rounded p-1.5 text-[#a33f3f] hover:bg-[#fce9e7]"
                      aria-label="Sign out"
                    >
                      <LogOut size={15} />
                    </button>
                  </div>
                ) : (
                  <GoogleSignInButton label="Sign in with Google" fullWidth />
                )}
                <Link
                  href="/student"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-[#135f52] px-3 py-2.5 text-center font-semibold text-white hover:bg-[#0d5146]"
                >
                  Open Student Workspace
                </Link>
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    href="/college"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg border border-[#cbdad3] px-3 py-2 text-center text-xs font-semibold text-[#31574d] hover:bg-[#f2f6f3]"
                  >
                    College
                  </Link>
                  <Link
                    href="/recruiter"
                    onClick={() => setMenuOpen(false)}
                    className="rounded-lg border border-[#cbdad3] px-3 py-2 text-center text-xs font-semibold text-[#31574d] hover:bg-[#f2f6f3]"
                  >
                    Recruiter
                  </Link>
                </div>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="overflow-hidden">
        <motion.section initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }} className="app-grid relative overflow-hidden border-b border-[#dfe8e2]">
          <AnimatedBackground />
          <div className="relative z-10 mx-auto grid max-w-7xl grid-cols-1 gap-10 px-5 pb-14 pt-10 lg:grid-cols-[.92fr_1.08fr] lg:gap-14 lg:px-8 lg:pb-28 lg:pt-24">
            <div className="animate-in max-w-xl self-center">
              <div className="eyebrow mb-4 flex items-center gap-2 lg:mb-6">
                <span className="h-px w-7 bg-[#d29e38]" /> CAREER READINESS INTELLIGENCE
              </div>
              <h1 className="font-display text-[2.5rem] font-semibold leading-[1.06] tracking-[-.04em] text-[#111315] sm:text-5xl md:text-6xl">
                Measure skills.<br />
                <span className="lime-pill mt-1 inline-block rounded-full bg-[#ebff85] px-4 py-0.5 text-[#111315]">
                  Discover gaps.
                </span><br />
                <span className="font-light text-[#475467]">Build your career.</span>
              </h1>
              <p className="mt-5 max-w-lg text-base leading-7 text-[#667085] sm:mt-7 sm:text-lg sm:leading-8">
                An evidence-based career readiness platform that helps students understand what they can demonstrate — backed by real academic records, verified artifacts, and transparent intelligence.
              </p>
              <div className="mt-7 flex flex-col items-stretch gap-3 sm:mt-9 sm:flex-row sm:flex-wrap sm:items-center">
                <Link
                  href="/student"
                  className="inline-flex items-center justify-center rounded-full bg-[#0c0e11] px-6 py-3.5 text-sm font-semibold text-white shadow-lg transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
                >
                  Check my readiness <ArrowRight className="ml-2 inline" size={16} />
                </Link>
                <a
                  href="#how-it-works"
                  className="inline-flex items-center justify-center rounded-full border border-[#e6e9ef] bg-white px-6 py-3.5 text-sm font-semibold text-[#111315] transition hover:border-[#cfd5de]"
                >
                  Explore platform
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-6 border-t border-[#dfe8e2]/80 pt-5 text-xs text-[#72847d]">
                <span className="flex items-center gap-1.5">
                  <ShieldCheck size={15} className="text-[#135f52]" /> Verified evidence
                </span>
                <span className="flex items-center gap-1.5">
                  <ClipboardCheck size={15} className="text-[#135f52]" /> Explainable scoring
                </span>
              </div>
            </div>
            
            {/* Apple-inspired 3D Interactive Device & Card Preview */}
            <DevicePreview3D className="animate-in [animation-delay:120ms] lg:pl-4" />
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.6 }} className="mx-auto max-w-7xl px-5 py-20 lg:px-8" id="how-it-works">
          <div className="max-w-2xl">
            <div className="eyebrow">From raw data to readiness</div>
            <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
              A better signal for the work beyond the transcript.
            </h2>
            <p className="mt-4 text-base leading-7 text-[#64756e]">
              Career OS brings scattered proof of capability into one explainable profile — so a student knows what to work on, a college knows where to intervene, and a recruiter knows what they are seeing.
            </p>
          </div>
          <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-4">
            {[
              ["01", "Collect", "Academic, project, certification, internship, and OCR document data."],
              ["02", "Validate", "Keep source, hash, and human verification status attached to every claim."],
              ["03", "Map", "Compare demonstrated capability with the requirements of a target role."],
              ["04", "Improve", "Turn gaps into a focused roadmap and reassess as new evidence arrives."],
            ].map(([num, title, copy], i) => (
              <div
                key={num}
                className={`p-6 transition hover:-translate-y-0.5 ${
                  i === 1 ? "bento-card-lime" : i === 3 ? "bento-card-obsidian" : "bento-card"
                }`}
              >
                <div className={`font-display text-xs font-bold inline-block rounded-full px-2.5 py-0.5 ${
                  i === 1
                    ? "bg-black/10 text-[#111315]"
                    : i === 3
                    ? "bg-[#ebff85] text-[#111315]"
                    : "bg-[#f5f6f8] text-[#111315]"
                }`}>{num}</div>
                <h3 className={`mt-8 font-display text-lg font-bold ${i === 3 ? "text-white" : "text-[#111315]"}`}>{title}</h3>
                <p className={`mt-2 text-xs leading-6 ${i === 3 ? "text-white/70" : i === 1 ? "text-[#111315]/80" : "text-[#667085]"}`}>{copy}</p>
              </div>
            ))}
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.6 }} className="border-y border-[#e6e9ef] bg-[#eef0f3]/60" id="for-teams">
          <div className="mx-auto max-w-7xl px-5 py-20 lg:px-8">
            <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
              <div>
                <div className="eyebrow">One shared evidence layer</div>
                <h2 className="font-display mt-4 max-w-2xl text-3xl font-semibold tracking-tight md:text-4xl text-[#111315]">
                  Different perspectives. One trusted profile.
                </h2>
              </div>
              <p className="max-w-sm text-sm leading-6 text-[#667085]">
                Built for the students, administrators, and hiring teams who value demonstrated capability.
              </p>
            </div>
            <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
              {roles.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.href}
                    className={`flex flex-col justify-between p-6 transition hover:-translate-y-0.5 ${
                      idx === 0 ? "bento-card-lime" : "bento-card"
                    }`}
                  >
                    <div>
                      <div className="flex items-start justify-between">
                        <span className={`grid h-11 w-11 place-items-center rounded-2xl ${
                          idx === 0 ? "bg-[#0c0e11] text-[#ebff85]" : "bg-[#f5f6f8] text-[#111315]"
                        }`}>
                          <Icon size={20} />
                        </span>
                      </div>
                      <h3 className="mt-5 font-display text-lg font-bold text-[#111315]">{item.title}</h3>
                      <p className={`mt-2 text-sm leading-6 ${idx === 0 ? "text-[#111315]/80" : "text-[#667085]"}`}>{item.copy}</p>
                    </div>
                    <div className="mt-6 pt-4 border-t border-black/8">
                      <Link
                        href={item.href}
                        className="inline-flex w-full items-center justify-center gap-1.5 py-2.5 px-4 rounded-full bg-[#0c0e11] text-white text-xs font-semibold hover:opacity-90 transition dark:bg-[#ebff85] dark:text-[#111315]"
                      >
                        {item.ctaLabel} <ArrowRight size={13} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.6 }} className="mx-auto grid max-w-7xl grid-cols-1 gap-12 px-5 py-20 lg:grid-cols-[.9fr_1.1fr] lg:items-center lg:px-8" id="passport">
          <div>
            <div className="eyebrow">Employability Passport</div>
            <h2 className="font-display mt-4 text-3xl font-semibold tracking-tight md:text-4xl">
              The story behind the score.
            </h2>
            <p className="mt-5 max-w-lg text-base leading-7 text-[#64756e]">
              A shareable profile that keeps evidence, consent, verification, skill signals, and career direction together — designed to be actionable in interviews, not just on paper.
            </p>
            <ul className="mt-7 space-y-3 text-sm text-[#49635a]">
              {[
                "Evidence is always linked with its source and verification status.",
                "Students control recruiter sharing consent at all times.",
                "Public view separates demonstrated work from private academic transcripts.",
              ].map((item) => (
                <li key={item} className="flex items-start gap-3">
                  <Check size={17} className="mt-0.5 shrink-0 text-[#187563]" /> {item}
                </li>
              ))}
            </ul>
            <Link
              href="/student"
              className="mt-8 inline-flex items-center rounded-md border border-[#bfd3c8] bg-white px-4 py-3 text-sm font-semibold text-[#135f52] hover:bg-[#f0f6f2]"
            >
              Explore Employability Passport <ArrowRight className="ml-2" size={15} />
            </Link>
          </div>
          <div className="relative overflow-hidden rounded-xl border border-[#d6e2db] bg-white p-6 soft-shadow">
            <div className="flex items-center justify-between border-b border-[#e8eeeb] pb-4">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 place-items-center rounded-full bg-[#135f52] text-white">
                  <GraduationCap size={17} />
                </span>
                <div>
                  <p className="text-sm font-semibold">Candidate Passport</p>
                  <p className="text-xs text-[#7e8d87]">Target Role · Class of 2026</p>
                </div>
              </div>
              <span className="flex items-center gap-1.5 text-xs font-semibold text-[#187563]">
                <ShieldCheck size={14} /> Consent-enabled
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 py-5 sm:grid-cols-3">
              <div>
                <p className="eyebrow">Readiness</p>
                <p className="mt-2 font-display text-3xl font-semibold">
                  78<span className="text-base text-[#8a9a93]">/100</span>
                </p>
              </div>
              <div>
                <p className="eyebrow">Verified Claims</p>
                <p className="mt-2 font-display text-3xl font-semibold">08</p>
              </div>
              <div>
                <p className="eyebrow">Role Alignment</p>
                <p className="mt-2 font-display text-3xl font-semibold">84%</p>
              </div>
            </div>
            <div className="border-t border-[#e8eeeb] pt-4">
              <p className="eyebrow">Demonstrated skills</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {["Python", "React", "FastAPI", "OCR", "SQL", "AWS", "Communication"].map((skill) => (
                  <span
                    key={skill}
                    className="rounded-full border border-[#dce8e1] bg-[#f6faf7] px-2.5 py-1 text-xs text-[#45655a]"
                  >
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </motion.section>

        <motion.section initial={{ opacity: 0, y: 30 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-100px" }} transition={{ duration: 0.6 }} className="bg-[#0c0e11] text-white">
          <div className="mx-auto flex max-w-7xl flex-col justify-between gap-8 px-5 py-16 md:flex-row md:items-center lg:px-8">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#ebff85]">Start with a clearer signal</div>
              <h2 className="font-display mt-3 max-w-xl text-3xl font-semibold tracking-tight md:text-4xl">
                Your next opportunity deserves more than one number.
              </h2>
            </div>
            <Link
              href="/student"
              className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#ebff85] px-6 py-3.5 text-sm font-semibold text-[#111315] hover:opacity-90"
            >
              Open Workspace <ArrowRight className="ml-2" size={16} />
            </Link>
          </div>
        </motion.section>
      </main>
      <footer className="border-t border-[#e6e9ef] bg-[#f5f6f8] py-8">
        <div className="mx-auto max-w-7xl px-5 lg:px-8 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#e6e9ef] pb-5">
            <div className="flex items-center gap-4 text-xs text-[#667085] flex-wrap">
              <a href="#how-it-works" className="hover:text-[#111315]">How it works</a>
              <a href="#for-teams" className="hover:text-[#111315]">For teams</a>
              <a href="#passport" className="hover:text-[#111315]">Passport</a>
            </div>
            <div className="flex items-center gap-3 text-xs font-semibold text-[#111315] flex-wrap">
              <Link href="/student" className="hover:underline">Student</Link>
              <span className="text-[#d0d5dd]">·</span>
              <Link href="/college" className="hover:underline">College</Link>
              <span className="text-[#d0d5dd]">·</span>
              <Link href="/recruiter" className="hover:underline">Recruiter</Link>
            </div>
          </div>
          <div className="flex flex-col gap-3 text-xs text-[#667085] md:flex-row md:items-center md:justify-between">
            <p>© 2026 Career OS — Career Readiness Intelligence Platform</p>
            <p className="flex items-center gap-2">
              <Github size={14} /> Built for evidence, not optics
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
