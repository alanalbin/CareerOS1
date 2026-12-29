import { useState } from "react";
import { Link } from "wouter";
import { toast } from "sonner";
import {
  BriefcaseBusiness,
  Building2,
  Loader2,
  Lock,
  Mail,
  User,
  ArrowRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  loginOrgAccount,
  registerOrgAccount,
  type OrgRole,
  type OrgSession,
} from "@/lib/orgAuth";

interface OrgAuthGateProps {
  role: OrgRole;
  onAuthenticated?: (session: OrgSession) => void;
}

export default function OrgAuthGate({ role, onAuthenticated }: OrgAuthGateProps) {
  const isCollege = role === "COLLEGE_ADMIN";
  const [mode, setMode] = useState<"login" | "register">("login");
  const [name, setName] = useState("");
  const [organization, setOrganization] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (mode === "register") {
        if (password !== confirmPassword) {
          throw new Error("Passwords do not match.");
        }
        const session = await registerOrgAccount({
          role,
          name,
          organization,
          email,
          password,
        });
        toast.success(
          `Welcome, ${session.name}! ${isCollege ? "College" : "Recruiter"} account created.`
        );
        onAuthenticated?.(session);
      } else {
        const session = await loginOrgAccount({ role, email, password });
        toast.success(`Signed in as ${session.name}`);
        onAuthenticated?.(session);
      }
    } catch (err: any) {
      toast.error(err?.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const Icon = isCollege ? Building2 : BriefcaseBusiness;

  return (
    <div className="mx-auto my-6 w-full max-w-md rounded-2xl border border-[#dce7e1] bg-white p-7 panel-shadow animate-in">
      <div className="text-center">
        <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
          <Icon size={24} />
        </div>
        <h2 className="font-display text-2xl font-bold text-[#14221f]">
          {isCollege ? "College Portal Login" : "Recruiter Portal Login"}
        </h2>
        <p className="mt-1.5 text-xs leading-relaxed text-[#62776e]">
          {isCollege
            ? "Sign in with your official college email and password to review and approve students."
            : "Sign in with your corporate email and password to view college-approved talent."}
        </p>
      </div>

      {/* Mode Switcher */}
      <div className="mt-6 grid grid-cols-2 gap-1 rounded-lg bg-[#f0f5f2] p-1 text-xs font-semibold">
        <button
          type="button"
          onClick={() => setMode("login")}
          className={`rounded-md py-2 transition ${
            mode === "login"
              ? "bg-white text-[#135f52] shadow-sm"
              : "text-[#62776e] hover:text-[#14221f]"
          }`}
        >
          Sign In
        </button>
        <button
          type="button"
          onClick={() => setMode("register")}
          className={`rounded-md py-2 transition ${
            mode === "register"
              ? "bg-white text-[#135f52] shadow-sm"
              : "text-[#62776e] hover:text-[#14221f]"
          }`}
        >
          Create Account
        </button>
      </div>

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
        {mode === "register" && (
          <>
            <div className="space-y-1">
              <Label className="text-xs font-semibold text-[#324b42]">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-2.5 text-[#97a8a0]" size={15} />
                <Input
                  required
                  type="text"
                  autoComplete="name"
                  placeholder={isCollege ? "Placement Officer Name" : "Recruiter Full Name"}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="border-[#cbdad3] pl-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs font-semibold text-[#324b42]">
                {isCollege ? "College / Institution Name" : "Company / Organization Name"}
              </Label>
              <div className="relative">
                <Icon className="absolute left-3 top-2.5 text-[#97a8a0]" size={15} />
                <Input
                  required
                  type="text"
                  autoComplete="organization"
                  placeholder={isCollege ? "Your College Name" : "Your Company Name"}
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="border-[#cbdad3] pl-9 text-xs"
                />
              </div>
            </div>
          </>
        )}

        <div className="space-y-1">
          <Label className="text-xs font-semibold text-[#324b42]">
            {isCollege ? "Official College Email" : "Official Work Email"}
          </Label>
          <div className="relative">
            <Mail className="absolute left-3 top-2.5 text-[#97a8a0]" size={15} />
            <Input
              required
              type="email"
              autoComplete="email"
              placeholder={isCollege ? "name@college.edu" : "name@company.com"}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="border-[#cbdad3] pl-9 text-xs"
            />
          </div>
        </div>

        <div className="space-y-1">
          <Label className="text-xs font-semibold text-[#324b42]">
            Password {mode === "register" ? "(min. 8 characters)" : ""}
          </Label>
          <div className="relative">
            <Lock className="absolute left-3 top-2.5 text-[#97a8a0]" size={15} />
            <Input
              required
              type="password"
              autoComplete={mode === "register" ? "new-password" : "current-password"}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="border-[#cbdad3] pl-9 text-xs"
            />
          </div>
        </div>

        {mode === "register" && (
          <div className="space-y-1">
            <Label className="text-xs font-semibold text-[#324b42]">Confirm Password</Label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 text-[#97a8a0]" size={15} />
              <Input
                required
                type="password"
                autoComplete="new-password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="border-[#cbdad3] pl-9 text-xs"
              />
            </div>
          </div>
        )}

        <Button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#135f52] py-2.5 text-xs font-semibold text-white hover:bg-[#0d5146]"
        >
          {submitting ? (
            <>
              <Loader2 className="mr-2 animate-spin" size={14} />
              {mode === "register" ? "Creating account..." : "Signing in..."}
            </>
          ) : (
            <>
              {mode === "register"
                ? `Create ${isCollege ? "College" : "Recruiter"} Account`
                : `Sign In to ${isCollege ? "College" : "Recruiter"} Portal`}
              <ArrowRight className="ml-1.5" size={14} />
            </>
          )}
        </Button>
      </form>

      <div className="mt-5 border-t border-[#edf2ef] pt-4 text-center">
        <Link href="/" className="text-xs font-semibold text-[#64756e] hover:text-[#135f52]">
          Back to Home
        </Link>
      </div>
    </div>
  );
}
