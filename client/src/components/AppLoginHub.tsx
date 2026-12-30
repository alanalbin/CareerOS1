import { Link, useLocation } from "wouter";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { useAuth } from "@/_core/hooks/useAuth";
import { getOrgSession } from "@/lib/orgAuth";

export default function AppLoginHub() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, user } = useAuth();
  const collegeSignedIn = Boolean(getOrgSession("COLLEGE_ADMIN"));
  const recruiterSignedIn = Boolean(getOrgSession("RECRUITER"));
  const todayStr = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });

  return (
    <div
      className="atmos-bg min-h-screen w-full max-w-full overflow-x-clip flex flex-col px-5 sm:px-6"
      style={{
        paddingTop: "calc(var(--safe-top, env(safe-area-inset-top, 0px)) + 20px)",
        paddingBottom: "calc(var(--safe-bottom, env(safe-area-inset-bottom, 0px)) + 20px)",
      }}
    >
      {/* Minimal Atmospheric Top Header */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div>
          <p className="font-display text-2xl font-medium tracking-tight text-white">
            Career OS
          </p>
          <p className="text-xs text-white/75">{todayStr}</p>
        </div>
        <ThemeToggle className="glass-icon-btn h-10 w-10" />
      </div>

      {/* Centered Frosted Glass Login Stack */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-4 py-8">
        {/* Hero Student Focus Card */}
        <section className="atmos-hero-card p-6 sm:p-7">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#64748b]">Student portal</span>
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0a0a0c] text-white">
              <GraduationCap size={18} />
            </span>
          </div>

          <h1 className="font-display mt-5 text-[1.85rem] font-medium leading-[1.15] tracking-[-0.025em] text-[#0f172a]">
            Powering Your Career Readiness
          </h1>
          <p className="mt-2.5 text-sm leading-relaxed text-[#475569]">
            {isAuthenticated && user
              ? `Signed in as ${user.fullName}. Continue straight to your workspace.`
              : "Sign in with Google to track verified skills, GitHub repos, and LinkedIn proof."}
          </p>

          <div className="mt-6">
            {isAuthenticated && user ? (
              <Link
                href="/student"
                className="hero-cta-pill flex w-full items-center justify-center gap-2 py-3.5 text-sm font-medium"
              >
                <span>Open Student Workspace</span>
                <ArrowRight size={15} />
              </Link>
            ) : (
              <GoogleSignInButton
                label="Continue with Google"
                fullWidth
                className="!bg-[#0a0a0c] !text-white !border-[#0a0a0c] py-3.5 hover:opacity-90"
                onSuccess={() => setLocation("/student")}
              />
            )}
          </div>
        </section>

        {/* College & Recruiter Secondary Frosted Cards */}
        <div className="space-y-2.5">
          <p className="px-1 text-xs font-semibold text-[#475569]">Other portals</p>
          <Link
            href="/college"
            className="glass-card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0a0a0c] text-white">
              <Building2 size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm font-semibold text-[#0f172a]">College Portal</h2>
              <p className="truncate text-[11px] text-[#64748b]">
                {collegeSignedIn ? "Signed in · Manage approvals" : "Email & password · Approve students"}
              </p>
            </div>
            <ArrowUpRight size={16} className="shrink-0 text-[#475569]" />
          </Link>

          <Link
            href="/recruiter"
            className="glass-card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#0a0a0c] text-white">
              <BriefcaseBusiness size={18} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm font-semibold text-[#0f172a]">Recruiter Portal</h2>
              <p className="truncate text-[11px] text-[#64748b]">
                {recruiterSignedIn ? "Signed in · View approved talent" : "Email & password · Hire talent"}
              </p>
            </div>
            <ArrowUpRight size={16} className="shrink-0 text-[#475569]" />
          </Link>
        </div>
      </div>

      {/* Subtle Centered Floating Prompt Pill */}
      <div className="flex justify-center pb-1">
        <span className="floating-prompt-pill inline-flex items-center gap-2 px-5 py-2.5 text-[11px] font-medium">
          <ShieldCheck size={13} className="text-[#3b5bfd]" />
          <span>Verified evidence · Zero fake data</span>
          <Sparkles size={12} className="text-[#5c8497]" />
        </span>
      </div>
    </div>
  );
}
