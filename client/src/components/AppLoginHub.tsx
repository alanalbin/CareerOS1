import { Link, useLocation } from "wouter";
import { ArrowRight, BriefcaseBusiness, Building2, GraduationCap, ShieldCheck } from "lucide-react";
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
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#f7f8f5] text-[#14221f] flex flex-col px-4 py-5 sm:px-5 sm:py-6">
      {/* Minimal App Top Bar */}
      <div className="flex items-center justify-between">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#dce7e1] bg-white px-3 py-1 text-[11px] font-semibold text-[#135f52]">
          <ShieldCheck size={13} />
          <span>Verified Career Platform</span>
        </div>
        <ThemeToggle className="h-9 w-9" />
      </div>

      {/* Centered App Brand & Login Options */}
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="flex flex-col items-center text-center mb-8">
          <div className="mb-4 flex h-20 w-20 items-center justify-center rounded-3xl border border-[#dce7e1] bg-white p-3 panel-shadow">
            <BrandLogo className="h-12 w-auto" />
          </div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#14221f]">
            Career OS<span className="text-[#135f52]">.</span>
          </h1>
          <p className="mt-1.5 text-sm text-[#64756e]">
            Choose your portal to sign in and continue
          </p>
        </div>

        <div className="space-y-3.5">
          {/* Student Card — Google Sign-In */}
          <div className="rounded-2xl border border-[#dce7e1] bg-white p-5 panel-shadow">
            <div className="flex items-center gap-3 mb-4">
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
                <GraduationCap size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <h2 className="font-display text-base font-bold text-[#14221f]">Student Portal</h2>
                <p className="text-xs text-[#64756e]">
                  {isAuthenticated && user
                    ? `Signed in as ${user.fullName}`
                    : "Sign in with Google · Connect GitHub & LinkedIn"}
                </p>
              </div>
            </div>
            {isAuthenticated && user ? (
              <Link
                href="/student"
                className="flex w-full items-center justify-center gap-2 rounded-full bg-[#135f52] py-2.5 text-sm font-semibold text-white transition hover:bg-[#0d5146]"
              >
                <span>Open Student Workspace</span>
                <ArrowRight size={15} />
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

          {/* College Card — Own Email & Password */}
          <Link
            href="/college"
            className="flex items-center gap-3.5 rounded-2xl border border-[#dce7e1] bg-white p-5 panel-shadow transition hover:border-[#9eb9ad]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
              <Building2 size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-bold text-[#14221f]">College Portal</h2>
              <p className="text-xs text-[#64756e]">
                {collegeSignedIn
                  ? "Signed in · Manage student approvals"
                  : "Email & password login · Approve students"}
              </p>
            </div>
            <ArrowRight size={18} className="shrink-0 text-[#135f52]" />
          </Link>

          {/* Recruiter Card — Own Email & Password */}
          <Link
            href="/recruiter"
            className="flex items-center gap-3.5 rounded-2xl border border-[#dce7e1] bg-white p-5 panel-shadow transition hover:border-[#9eb9ad]"
          >
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
              <BriefcaseBusiness size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-base font-bold text-[#14221f]">Recruiter Portal</h2>
              <p className="text-xs text-[#64756e]">
                {recruiterSignedIn
                  ? "Signed in · Discover approved talent"
                  : "Email & password login · Hire approved talent"}
              </p>
            </div>
            <ArrowRight size={18} className="shrink-0 text-[#135f52]" />
          </Link>
        </div>
      </div>

      {/* Subtle App Version Note */}
      <p className="text-center text-[11px] text-[#7a8983]">
        Career OS · Evidence-Based Readiness
      </p>
    </div>
  );
}
