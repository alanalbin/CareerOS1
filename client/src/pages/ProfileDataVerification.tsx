import { useState } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { toast } from "sonner";
import { ShieldCheck, CheckCircle2, AlertTriangle, HelpCircle, XCircle, FileText, Github, Linkedin, Building2, User, ChevronLeft, Loader2, RefreshCw, Sparkles, ExternalLink } from "lucide-react";
import { Link } from "wouter";

export default function ProfileDataVerification() {
  const { isAuthenticated, user } = useAuth();
  const matrixQuery = trpc.verification.getMatrix.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  const utils = trpc.useUtils();

  // Review Dialog State
  const [reviewOpen, setReviewOpen] = useState(false);
  const [selectedField, setSelectedField] = useState("");
  const [currentValue, setCurrentValue] = useState("");
  const [resolvedValue, setResolvedValue] = useState("");
  const [resolutionReason, setResolutionReason] = useState("");

  const resolveMutation = trpc.verification.resolveDiscrepancy.useMutation({
    onSuccess: (data) => {
      toast.success(data.message);
      setReviewOpen(false);
      utils.verification.getMatrix.invalidate();
    },
    onError: (err) => {
      toast.error(err.message || "Failed to resolve discrepancy.");
    },
  });

  const handleOpenReview = (field: string, val: string) => {
    setSelectedField(field);
    setCurrentValue(val);
    setResolvedValue(val !== "—" ? val : "");
    setResolutionReason("");
    setReviewOpen(true);
  };

  const handleResolveSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resolvedValue.trim()) {
      toast.error("Please enter the verified value.");
      return;
    }
    if (!resolutionReason.trim()) {
      toast.error("Please provide a reason for the discrepancy resolution.");
      return;
    }

    resolveMutation.mutate({
      field: selectedField,
      newValue: resolvedValue,
      reason: resolutionReason,
    });
  };

  const renderStatusBadge = (status: string) => {
    switch (status) {
      case "VERIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#e3f4ec] text-[#0f5f4f] border border-[#bce4d3]">
            <CheckCircle2 size={12} /> Verified
          </span>
        );
      case "CONSISTENT":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#eaf4f0] text-[#135f52] border border-[#d2e8dd]">
            <ShieldCheck size={12} /> Consistent
          </span>
        );
      case "PARTIALLY_VERIFIED":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#fef7e9] text-[#935f0a] border border-[#fae2b8]">
            <HelpCircle size={12} /> Partially Verified
          </span>
        );
      case "MISMATCH":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#fdeeee] text-[#b91c1c] border border-[#f8c8c8]">
            <XCircle size={12} /> Mismatch
          </span>
        );
      case "NEEDS_REVIEW":
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#fff4e5] text-[#b45309] border border-[#fed7aa]">
            <AlertTriangle size={12} /> Needs Review
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#f0f3f1] text-[#63756e]">
            <HelpCircle size={12} /> Unable to Verify
          </span>
        );
    }
  };

  if (!isAuthenticated || !user) {
    return (
      <div className="atmos-bg min-h-screen flex items-center justify-center px-4 py-12">
        <div className="atmos-hero-card w-full max-w-md p-7 text-center animate-in text-[#0f172a]">
          <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#0a0a0c] text-white">
            <ShieldCheck size={22} />
          </div>
          <h1 className="font-display text-2xl font-medium text-[#0f172a]">
            Sign in required
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#475569]">
            Continue with your Google account to access your Profile Data & Verification Matrix.
          </p>
          <div className="mt-6 space-y-2.5">
            <GoogleSignInButton label="Continue with Google" fullWidth className="!bg-[#0a0a0c] !text-white !border-[#0a0a0c] py-3" />
            <Link
              href="/"
              className="inline-flex w-full items-center justify-center rounded-full bg-white/80 py-2.5 text-xs font-semibold text-[#0f172a]"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const matrixData = matrixQuery.data?.matrix || [];
  const summary = matrixQuery.data?.summary || { total: 0, consistent: 0, needsReview: 0 };
  const accounts = matrixQuery.data?.connectedAccounts;

  return (
    <div className="atmos-bg min-h-screen w-full max-w-full overflow-x-clip flex flex-col">
      {/* Compact Atmospheric Header */}
      <header
        className="px-4 sm:px-6 pb-2 sticky top-0 z-30"
        style={{ paddingTop: "calc(var(--safe-top, env(safe-area-inset-top, 0px)) + 14px)" }}
      >
        <div className="max-w-5xl mx-auto flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3">
            <Link href="/student" className="glass-icon-btn grid h-10 w-10 shrink-0 place-items-center">
              <ChevronLeft size={17} />
            </Link>
            <div className="min-w-0">
              <h1 className="truncate font-display text-base font-medium text-white">
                Verification Matrix
              </h1>
              <p className="truncate text-[11px] text-white/75">
                Cross-source consistency check
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => matrixQuery.refetch()}
              disabled={matrixQuery.isFetching}
              className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full border border-[#e6e9ef] bg-white px-4 py-2 text-xs font-semibold text-[#111315]"
            >
              <RefreshCw size={13} className={matrixQuery.isFetching ? "animate-spin" : ""} />
              Refresh
            </button>
            <Link
              href="/student"
              className="flex-1 sm:flex-none text-center whitespace-nowrap rounded-full bg-[#0c0e11] px-4 py-2 text-xs font-semibold text-white dark:bg-[#ebff85] dark:text-[#111315]"
            >
              Back to App
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5 space-y-5 animate-in">
        {/* Source Overview Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bento-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085]">Career OS</span>
              <User size={15} className="text-[#111315]" />
            </div>
            <p className="mt-2 text-lg font-bold font-display text-[#111315] truncate">
              {user?.fullName || user?.email || "Not Connected"}
            </p>
            <span className="mt-2 inline-block text-[10px] font-semibold text-[#111315] bg-[#ebff85] px-2.5 py-0.5 rounded-full">
              Primary Identity
            </span>
          </div>

          <div className="bento-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085]">PaddleOCR</span>
              <FileText size={15} className="text-[#111315]" />
            </div>
            <p className="mt-2 text-lg font-bold font-display text-[#111315]">
              Document Text
            </p>
            <span className="mt-2 inline-block text-[10px] text-[#667085]">
              Confidence: 88% – 98%
            </span>
          </div>

          <div className="bento-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085]">GitHub</span>
              <Github size={15} className="text-[#111315]" />
            </div>
            <p className="mt-2 text-lg font-bold font-display text-[#111315] truncate">
              {accounts?.github ? `@${accounts.githubData?.username}` : "Not Linked"}
            </p>
            <span className={`mt-2 inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
              accounts?.github ? "bg-[#ebff85] text-[#111315]" : "bg-[#f5f6f8] text-[#667085]"
            }`}>
              {accounts?.github ? `${accounts.githubData?.publicRepos} Repos` : "Connect in Profiles"}
            </span>
          </div>

          <div className="bento-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-[#667085]">LinkedIn</span>
              <Linkedin size={15} className="text-[#0a66c2]" />
            </div>
            <p className="mt-2 text-lg font-bold font-display text-[#111315]">
              {accounts?.linkedin ? "Linked" : "Not Linked"}
            </p>
            <span className={`mt-2 inline-block text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
              accounts?.linkedin ? "bg-[#ebff85] text-[#111315]" : "bg-[#f5f6f8] text-[#667085]"
            }`}>
              {accounts?.linkedin ? "Authorized" : "Connect in Profiles"}
            </span>
          </div>
        </div>

        {/* Verification Matrix Section */}
        <div className="bento-card p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#eceef2] pb-4">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#667085]">Cross-Source Matrix</p>
              <h2 className="font-display text-lg sm:text-xl font-bold text-[#111315] mt-1">
                Field-by-Field Evidence Comparison
              </h2>
            </div>
            <div className="flex items-center gap-3">
              <div className="text-right">
                <span className="text-xs font-bold text-[#111315]">{summary.consistent} of {summary.total}</span>
                <p className="text-[10px] text-[#667085]">Consistent</p>
              </div>
              {summary.needsReview > 0 && (
                <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#ebff85] text-[#111315]">
                  {summary.needsReview} Review
                </span>
              )}
            </div>
          </div>

          {matrixQuery.isLoading ? (
            <div className="py-16 text-center">
              <Loader2 className="animate-spin mx-auto text-[#135f52]" size={30} />
              <p className="text-xs text-[#62776e] mt-3">Analyzing cross-source evidence...</p>
            </div>
          ) : matrixData.length === 0 ? (
            <div className="py-16 text-center">
              <ShieldCheck className="mx-auto text-[#9fb3a9]" size={36} />
              <p className="text-sm font-semibold text-[#14221f] mt-3">No verification data available yet.</p>
              <p className="text-xs text-[#62776e] mt-1">
                Upload your resume, connect GitHub, and add projects to generate the verification matrix.
              </p>
            </div>
          ) : (
            <>
              {/* Mobile stacked cards — zero horizontal swipe needed */}
              <div className="mt-4 space-y-3 md:hidden">
                {matrixData.map((row) => (
                  <div key={row.field} className="rounded-xl border border-[#e7eeea] bg-[#f9fbfa] p-4 space-y-2.5 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-bold text-[#14221f]">{row.field}</p>
                        <div className="mt-1 flex flex-wrap gap-1">
                          {row.sources.map((src) => (
                            <span key={src} className="rounded bg-[#eef4f0] px-1.5 py-0.5 text-[10px] font-medium text-[#4d695d]">
                              {src}
                            </span>
                          ))}
                        </div>
                      </div>
                      {renderStatusBadge(row.status)}
                    </div>
                    <div className="grid grid-cols-2 gap-2 border-t border-[#e7eeea] pt-2 text-[11px]">
                      <div className="min-w-0">
                        <p className="text-[#73837c]">Career OS</p>
                        <p className="truncate font-semibold text-[#14221f]">{row.careerOsValue}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[#73837c]">GitHub</p>
                        <p className="truncate font-medium text-[#50665e]">{row.githubValue}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[#73837c]">LinkedIn</p>
                        <p className="truncate font-medium text-[#50665e]">{row.linkedinValue}</p>
                      </div>
                      <div className="min-w-0">
                        <p className="text-[#73837c]">OCR</p>
                        <p className="truncate font-medium text-[#50665e]">{row.ocrValue}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {/* Desktop table */}
              <div className="hidden md:block overflow-x-auto mt-4">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#e8eeeb] text-[11px] font-bold uppercase tracking-wider text-[#73837c] bg-[#f8faf8]">
                    <th className="py-3 px-4">Field</th>
                    <th className="py-3 px-4">Career OS</th>
                    <th className="py-3 px-4">OCR (Resume)</th>
                    <th className="py-3 px-4">LinkedIn</th>
                    <th className="py-3 px-4">GitHub</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf2ef]">
                  {matrixData.map((row) => (
                    <tr key={row.field} className="hover:bg-[#f9fbf9] transition">
                      <td className="py-3.5 px-4 font-semibold text-[#14221f]">
                        {row.field}
                        <div className="flex gap-1 mt-1">
                          {row.sources.map((src) => (
                            <span key={src} className="text-[9px] px-1.5 py-0.2 rounded bg-[#eef4f0] text-[#4d695d] font-medium">
                              {src}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-medium text-[#2d4039] max-w-[160px] truncate" title={row.careerOsValue}>
                        {row.careerOsValue}
                      </td>
                      <td className="py-3.5 px-4 text-[#50665e] max-w-[160px] truncate" title={row.ocrValue}>
                        {row.ocrValue}
                      </td>
                      <td className="py-3.5 px-4 text-[#50665e] max-w-[140px] truncate" title={row.linkedinValue}>
                        {row.linkedinValue}
                      </td>
                      <td className="py-3.5 px-4 text-[#50665e] max-w-[140px] truncate" title={row.githubValue}>
                        {row.githubValue}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {renderStatusBadge(row.status)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {(row.status === "NEEDS_REVIEW" || row.status === "MISMATCH" || row.status === "PARTIALLY_VERIFIED") ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleOpenReview(row.field, row.careerOsValue)}
                            className="text-[11px] h-7 px-2.5 border-[#cbdad3] text-[#135f52] hover:bg-[#eaf4f0]"
                          >
                            Review
                          </Button>
                        ) : (
                          <span className="text-[11px] text-[#97a8a0]">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            </>
          )}
        </div>

        {/* Explanatory Note on OCR Confidence & Truthfulness */}
        <div className="rounded-xl border border-[#d8e3dc] bg-[#f0f6f2] p-4 text-xs text-[#4e6d60] flex items-start gap-3">
          <ShieldCheck size={20} className="shrink-0 text-[#135f52] mt-0.5" />
          <div>
            <p className="font-semibold text-[#14221f]">About Credential Verification & OCR Confidence</p>
            <p className="mt-1 leading-relaxed">
              OCR confidence measures the mathematical extraction fidelity of characters from uploaded documents, not the legal or factual truthfulness of claims. Fields marked as <strong>Verified</strong> have been confirmed by institutional faculty review or direct API integrations. Discrepancies between sources are flagged for human review and recorded into an immutable audit trail.
            </p>
          </div>
        </div>
      </main>

      {/* Human Review Resolution Modal */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-md bg-white border border-[#dce7e1] p-6 rounded-2xl">
          <DialogHeader>
            <DialogTitle className="font-display text-lg font-bold text-[#14221f]">
              Resolve Discrepancy: {selectedField}
            </DialogTitle>
            <DialogDescription className="text-xs text-[#62776e]">
              Correct conflicting values across sources. All changes are logged into the institutional audit trail with your timestamp and stated reason.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleResolveSubmit} className="space-y-4 mt-3">
            <div>
              <Label className="text-xs font-semibold text-[#324b42]">Current Stored Value</Label>
              <div className="p-2.5 rounded-lg bg-[#f7f9f8] border border-[#e2ebe6] text-xs text-[#62776e] mt-1 font-medium">
                {currentValue || "No value stored"}
              </div>
            </div>

            <div>
              <Label className="text-xs font-semibold text-[#324b42]">Verified Correct Value</Label>
              <Input
                type="text"
                required
                value={resolvedValue}
                onChange={(e) => setResolvedValue(e.target.value)}
                placeholder="Enter correct value..."
                className="mt-1 text-xs border-[#cbdad3] focus-visible:ring-[#135f52]"
              />
            </div>

            <div>
              <Label className="text-xs font-semibold text-[#324b42]">Resolution Reason / Supporting Document</Label>
              <Input
                type="text"
                required
                value={resolutionReason}
                onChange={(e) => setResolutionReason(e.target.value)}
                placeholder="e.g. Official graduation certificate confirms 2026."
                className="mt-1 text-xs border-[#cbdad3] focus-visible:ring-[#135f52]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-[#edf2ef]">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setReviewOpen(false)}
                className="text-xs border-[#cbdad3]"
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                disabled={resolveMutation.isPending}
                className="bg-[#135f52] text-white hover:bg-[#0d5146] text-xs font-semibold"
              >
                {resolveMutation.isPending ? "Resolving..." : "Confirm & Log to Audit Trail"}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Footer */}
      <footer className="py-6 text-center text-xs text-[#81928b] border-t border-[#dfe8e2]/60 mt-12">
        <p>© 2026 Career OS — AI-Powered Student Employability & Profile Platform</p>
      </footer>
    </div>
  );
}
