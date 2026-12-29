import { Link, useLocation } from "wouter";
import { ArrowRight, ArrowUpRight, BriefcaseBusiness, Building2, GraduationCap, ShieldCheck, Sparkles } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import ThemeToggle from "@/components/ThemeToggle";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import { useAuth } from "@/_core/hooks/useAuth";
import { getOrgSession } from "@/lib/orgAuth";

export default function AppLoginHub() {
  const [, setLocation] = useLocation();
  const { isAuthenticated, user } = useAuth();
  const collegeSignedIn = Boolean(getOrgSession("COLLEGE_ADMIN"));
  const recruiterSignedIn = Boolean(getOrgSession("RECRUITER"));

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#f5f6f8] text-[#111315] flex flex-col px-4 py-5 sm:px-6 sm:py-7">
      {/* Minimal Native App Bar */}
      <div className="mx-auto flex w-full max-w-md items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#e6e9ef] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#111315]">
          <span className="h-2 w-2 rounded-full bg-[#10b981]" />
          <span>Career OS</span>
        </div>
        <ThemeToggle className="h-9 w-9 rounded-full" />
      </div>

      {/* Centered Bento Login Hub */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-6 space-y-5">
        {/* Mixed-weight Brand Headline */}
        <div className="px-1">
          <div className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-[20px] bg-[#0c0e11] p-2.5 shadow-md" style={{ ["--logo-mark" as any]: "#ffffff", ["--logo-accent" as any]: "#ebff85" }}>
            <BrandLogo className="h-8 w-auto" />
          </div>
          <h1 className="font-display text-[2rem] leading-[1.12] tracking-[-0.03em] text-[#111315]">
            <span className="font-semibold">Powering Your</span>
            <br />
            <span className="mt-1 inline-flex flex-wrap items-center gap-2 font-light text-[#475467]">
              <span>career</span>
              <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-lg font-semibold text-[#111315]">
                <Sparkles size={14} /> Readiness
              </span>
            </span>
          </h1>
          <p className="mt-2 text-xs text-[#667085]">
            Choose your workspace to sign in and continue.
          </p>
        </div>

        {/* Student Card — Electric Lime Signature Highlight */}
        <div className="bento-card-lime p-5">
          <div className="flex items-center gap-3 mb-4">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#111315] text-[#ebff85]">
              <GraduationCap size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-bold text-[#111315]">Student Portal</h2>
              <p className="truncate text-[11px] text-[#111315]/75">
                {isAuthenticated && user
                  ? `Signed in as ${user.fullName}`
                  : "Google sign-in · GitHub & LinkedIn"}
              </p>
            </div>
          </div>
          {isAuthenticated && user ? (
            <Link
              href="/student"
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#0c0e11] py-2.5 text-xs font-semibold text-white transition hover:opacity-90"
            >
              <span>Open Workspace</span>
              <ArrowRight size={14} />
            </Link>
          ) : (
            <GoogleSignInButton
              label="Continue with Google"
              fullWidth
              className="py-2.5"
              onSuccess={() => setLocation("/student")}
            />
          )}
        </div>

        {/* College & Recruiter — Clean 2-Row Bento Cards */}
        <div className="grid grid-cols-1 gap-3">
          <Link
            href="/college"
            className="bento-card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <Building2 size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm font-bold text-[#111315]">College Portal</h2>
              <p className="truncate text-[11px] text-[#667085]">
                {collegeSignedIn ? "Signed in · Manage approvals" : "Email & password · Approve students"}
              </p>
            </div>
            <ArrowUpRight size={17} className="shrink-0 text-[#98a2b3]" />
          </Link>

          <Link
            href="/recruiter"
            className="bento-card flex items-center gap-3.5 p-4 transition hover:-translate-y-0.5"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <BriefcaseBusiness size={19} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-sm font-bold text-[#111315]">Recruiter Portal</h2>
              <p className="truncate text-[11px] text-[#667085]">
                {recruiterSignedIn ? "Signed in · View approved talent" : "Email & password · Hire talent"}
              </p>
            </div>
            <ArrowUpRight size={17} className="shrink-0 text-[#98a2b3]" />
          </Link>
        </div>

        {/* Dark Trust Pill Footer */}
        <div className="bento-card-obsidian flex items-center justify-between gap-2 px-4 py-3 text-[11px] text-white/75">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck size={14} className="text-[#ebff85]" />
            Evidence-based verification
          </span>
          <span className="rounded-full bg-[#10b981]/20 px-2 py-0.5 text-[10px] font-semibold text-[#34d399]">
            Live
          </span>
        </div>
      </div>
    </div>
  );
}
