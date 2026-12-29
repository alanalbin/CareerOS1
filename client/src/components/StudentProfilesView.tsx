import { useEffect, useState } from "react";
import { trpc } from "@/lib/trpc";
import { runFullAIAnalysis } from "@/lib/readinessAnalyzer";
import { toast } from "sonner";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Github,
  Linkedin,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Trash2,
  Plus,
  ShieldCheck,
  Star,
  GitFork,
  ArrowRight,
  Database,
  Sparkles,
  FileText,
  Copy,
  Check
} from "lucide-react";

export default function StudentProfilesView() {
  const utils = trpc.useUtils();
  const profilesQuery = trpc.student.getProfessionalProfiles.useQuery();

  const [liCertificates, setLiCertificates] = useState<any>(null);
  
  const uploadMutation = trpc.documents.upload.useMutation();
  const extractCertificatesMutation = trpc.student.extractLinkedInCertificates.useMutation({
    onSuccess: (data) => {
      setLiCertificates(data.certificates);
      toast.success("Certificates extracted from LinkedIn successfully!");
    },
    onError: (err) => toast.error(err.message)
  });

  const handleLinkedInUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    
    toast.info("Uploading and processing LinkedIn document...");
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const base64 = reader.result as string;
        const uploadRes = await uploadMutation.mutateAsync({
          fileName: file.name,
          mimeType: file.type,
          fileBase64: base64,
          documentType: "CERTIFICATE"
        });
        
        await extractCertificatesMutation.mutateAsync({ documentId: uploadRes.documentId });
      } catch (err: any) {
        toast.error("Failed to process document: " + err.message);
      }
    };
    reader.readAsDataURL(file);
  };

  const [ghAnalysis, setGhAnalysis] = useState<any>(null);
  const analyzeGithubMutation = trpc.student.analyzeGithub.useMutation({
    onSuccess: (data) => {
      setGhAnalysis(data.analysis);
      toast.success("GitHub repository analysis complete.");
    },
    onError: (err) => toast.error(err.message)
  });

  // Auto-Resume Modal
  const [resumeModalOpen, setResumeModalOpen] = useState(false);
  const [resumeMarkdown, setResumeMarkdown] = useState("");
  
  const generateResumeMutation = trpc.student.generateResume.useMutation({
    onSuccess: (data) => {
      setResumeMarkdown(data.resumeMarkdown);
      toast.success("Resume generated successfully!");
    },
    onError: (err) => {
      toast.error(err.message || "Failed to generate resume.");
    }
  });

  const handleGenerateResume = () => {
    setResumeModalOpen(true);
    if (!resumeMarkdown) {
      generateResumeMutation.mutate();
    }
  };

  // GitHub OAuth State
  const [ghSetupOpen, setGhSetupOpen] = useState(false);
  const [ghConnecting, setGhConnecting] = useState(false);
  const [callbackCopied, setCallbackCopied] = useState(false);

  const callbackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/auth/github/callback`
      : "https://career-os-1.vercel.app/api/auth/github/callback";

  // LinkedIn OAuth State
  const [liSetupOpen, setLiSetupOpen] = useState(false);
  const [liConnecting, setLiConnecting] = useState(false);
  const [liCallbackCopied, setLiCallbackCopied] = useState(false);

  const liCallbackUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/auth/linkedin/callback`
      : "https://career-os-1.vercel.app/api/auth/linkedin/callback";

  // Helper to decode base64url UTF-8 JSON hash payloads from OAuth callbacks
  const decodeOAuthHash = (rawB64Url: string) => {
    const base64 = rawB64Url.replace(/-/g, "+").replace(/_/g, "/");
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const binary = atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  };

  // Handle GitHub & LinkedIn OAuth redirect results (#gh=... / #li=... / ?*_error=...)
  useEffect(() => {
    if (typeof window === "undefined") return;

    const hash = window.location.hash || "";
    const params = new URLSearchParams(window.location.search);
    const ghError = params.get("github_error");
    const liError = params.get("linkedin_error");

    if (hash.startsWith("#gh=")) {
      try {
        const profile = decodeOAuthHash(hash.slice(4));
        if (profile?.username) {
          localStorage.setItem("careeros_github", JSON.stringify(profile));
          toast.success(`Connected GitHub @${profile.username}! Running AI analysis...`);
          runFullAIAnalysis().then((analysis) => {
            toast.success(
              `Analysis updated: ${analysis.scores.overallScore}/100 (${analysis.analyzedCount}/${analysis.totalChecks} sources)`
            );
            utils.student.getProfessionalProfiles.invalidate();
            utils.student.getDashboardData.invalidate();
            utils.verification.getMatrix.invalidate();
          });
        }
      } catch {
        toast.error("Failed to read GitHub profile response.");
      } finally {
        window.history.replaceState(null, "", `${window.location.pathname}?tab=profiles`);
      }
      return;
    }

    if (hash.startsWith("#li=")) {
      try {
        const profile = decodeOAuthHash(hash.slice(4));
        if (profile?.data?.name || profile?.username) {
          localStorage.setItem("careeros_linkedin", JSON.stringify(profile));
          toast.success(`Connected LinkedIn as ${profile.data?.name || profile.username}! Running AI analysis...`);
          runFullAIAnalysis().then((analysis) => {
            toast.success(
              `Analysis updated: ${analysis.scores.overallScore}/100 (${analysis.analyzedCount}/${analysis.totalChecks} sources)`
            );
            utils.student.getProfessionalProfiles.invalidate();
            utils.student.getDashboardData.invalidate();
            utils.verification.getMatrix.invalidate();
          });
        }
      } catch {
        toast.error("Failed to read LinkedIn profile response.");
      } finally {
        window.history.replaceState(null, "", `${window.location.pathname}?tab=profiles`);
      }
      return;
    }

    if (ghError) {
      if (ghError === "not_configured") {
        setGhSetupOpen(true);
      } else if (ghError === "cancelled") {
        toast.info("GitHub sign-in was cancelled.");
      } else if (ghError === "invalid_state") {
        toast.error("GitHub session check expired. Please try again.");
      } else {
        toast.error("Could not connect GitHub account. Please try again.");
      }
      params.delete("github_error");
      const nextSearch = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`
      );
      return;
    }

    if (liError) {
      if (liError === "not_configured") {
        setLiSetupOpen(true);
      } else if (liError === "cancelled") {
        toast.info("LinkedIn sign-in was cancelled.");
      } else if (liError === "invalid_state") {
        toast.error("LinkedIn session check expired. Please try again.");
      } else {
        toast.error("Could not connect LinkedIn account. Please try again.");
      }
      params.delete("linkedin_error");
      const nextSearch = params.toString();
      window.history.replaceState(
        null,
        "",
        `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ""}`
      );
    }
  }, [utils]);

  const handleGitHubOAuth = () => {
    setGhConnecting(true);
    window.location.href = "/api/auth/github";
  };

  const handleLinkedInOAuth = () => {
    setLiConnecting(true);
    window.location.href = "/api/auth/linkedin";
  };

  const handleCopyCallback = () => {
    navigator.clipboard?.writeText(callbackUrl);
    setCallbackCopied(true);
    setTimeout(() => setCallbackCopied(false), 1800);
  };

  const handleCopyLiCallback = () => {
    navigator.clipboard?.writeText(liCallbackUrl);
    setLiCallbackCopied(true);
    setTimeout(() => setLiCallbackCopied(false), 1800);
  };

  const disconnectGithubMutation = trpc.student.disconnectGithub.useMutation({
    onSuccess: () => {
      toast.success("GitHub disconnected successfully.");
      utils.student.getProfessionalProfiles.invalidate();
      utils.student.getDashboardData.invalidate();
      utils.verification.getMatrix.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const disconnectLinkedinMutation = trpc.student.disconnectLinkedin.useMutation({
    onSuccess: () => {
      toast.success("LinkedIn disconnected successfully.");
      utils.student.getProfessionalProfiles.invalidate();
      utils.student.getDashboardData.invalidate();
      utils.verification.getMatrix.invalidate();
    },
    onError: (err) => toast.error(err.message),
  });

  const profiles = profilesQuery.data;
  const github = profiles?.github;
  const linkedin = profiles?.linkedin;

  if (profilesQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-[#135f52]" size={32} />
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-7xl min-w-0 animate-in space-y-6">
      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Connected</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              <Sparkles size={13} /> Profiles
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Link official GitHub & LinkedIn accounts to import verified repos and career proof.
          </p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
          <button
            type="button"
            onClick={handleGenerateResume}
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-[#0c0e11] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
          >
            <Sparkles size={14} className="shrink-0" /> Auto-Generate Resume
          </button>
          <Link
            href="/student/profile-data"
            className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full border border-[#e6e9ef] bg-white px-4 py-2.5 text-xs font-semibold text-[#111315] transition hover:border-[#cfd5de]"
          >
            <Database size={14} className="shrink-0" /> Verification Matrix <ArrowRight size={13} className="shrink-0" />
          </Link>
        </div>
      </div>

      {/* Profiles Grid */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* GitHub Card */}
        <section className="bento-card min-w-0 overflow-hidden p-5 sm:p-6 flex flex-col justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#eceef2] pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0c0e11] text-white">
                  <Github size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#111315] break-words">GitHub</h3>
                  <p className="text-[11px] text-[#667085] break-words">Official GitHub OAuth API</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  github
                    ? "bg-[#ebff85] text-[#111315]"
                    : "bg-[#f5f6f8] text-[#667085] border border-[#e6e9ef]"
                }`}
              >
                {github ? "Connected" : "Not linked"}
              </span>
            </div>

            {github ? (
              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between rounded-lg bg-[#f7f9f8] p-3 border border-[#dce7e1]">
                  <div>
                    <span className="eyebrow">GitHub Username</span>
                    <p className="font-semibold text-sm text-[#14221f]">@{github.username}</p>
                    <p className="text-[11px] text-[#71817b] mt-0.5">
                      Last synced: {new Date(github.connectedAt).toLocaleDateString()}
                    </p>
                  </div>
                  <a
                    href={github.profileUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#135f52] hover:underline"
                  >
                    View Profile <ExternalLink size={13} />
                  </a>
                </div>

                {/* GitHub Metadata Stats */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-lg border border-[#e7eeea] p-3 bg-white">
                    <span className="eyebrow">Public Repositories</span>
                    <p className="font-display text-xl font-semibold text-[#14221f] mt-1">
                      {github.data?.public_repos ?? (github.data?.repos?.length || 0)}
                    </p>
                    <p className="text-[11px] text-[#71817b]">Live from GitHub API</p>
                  </div>
                  <div className="rounded-lg border border-[#e7eeea] p-3 bg-white">
                    <span className="eyebrow">Followers</span>
                    <p className="font-display text-xl font-semibold text-[#14221f] mt-1">
                      {github.data?.followers ?? 0}
                    </p>
                    <p className="text-[11px] text-[#71817b]">Verified audience</p>
                  </div>
                </div>

                {/* AI Insights */}
                <div className="rounded-lg border border-[#e7eeea] p-4 bg-[#f8f9fc]">
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#6366f1]">
                      <Sparkles size={16} /> AI Repository Analysis
                    </span>
                    <Button 
                      onClick={() => analyzeGithubMutation.mutate()}
                      disabled={analyzeGithubMutation.isPending}
                      variant="outline" 
                      size="sm"
                      className="h-7 text-xs border-[#6366f1] text-[#6366f1] hover:bg-[#eef0ff]"
                    >
                      {analyzeGithubMutation.isPending ? <Loader2 className="animate-spin mr-1.5" size={12}/> : null}
                      {ghAnalysis ? "Re-analyze" : "Analyze Now"}
                    </Button>
                  </div>
                  {ghAnalysis ? (
                    <div className="space-y-3 text-xs text-[#4b5563]">
                      <p>{ghAnalysis.summary}</p>
                      <div>
                        <span className="font-semibold text-[#374151]">Technical Strengths:</span>
                        <ul className="list-disc pl-4 mt-1 space-y-0.5">
                          {ghAnalysis.technicalStrengths?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                      <div>
                        <span className="font-semibold text-[#374151]">Areas for Improvement:</span>
                        <ul className="list-disc pl-4 mt-1 space-y-0.5">
                          {ghAnalysis.areasForImprovement?.map((s: string, i: number) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6b7280]">
                      Click analyze to get an AI summary of your coding style and technical strengths based on your public repositories.
                    </p>
                  )}
                </div>

                {/* Recent Repositories */}
                {github.data?.repos && github.data.repos.length > 0 ? (
                  <div>
                    <span className="eyebrow">Sample Public Repositories</span>
                    <div className="mt-2 space-y-2 max-h-56 overflow-y-auto pr-1">
                      {github.data.repos.slice(0, 4).map((repo: any) => (
                        <div key={repo.name} className="rounded-lg border border-[#e7eeea] p-3 bg-white text-xs">
                          <div className="flex items-center justify-between">
                            <a
                              href={repo.html_url}
                              target="_blank"
                              rel="noreferrer"
                              className="font-semibold text-[#135f52] hover:underline"
                            >
                              {repo.name}
                            </a>
                            {repo.language && (
                              <span className="rounded bg-[#f0f5f1] px-2 py-0.5 text-[10px] font-semibold text-[#31574d]">
                                {repo.language}
                              </span>
                            )}
                          </div>
                          {repo.description && (
                            <p className="text-[11px] text-[#657770] mt-1 line-clamp-1">{repo.description}</p>
                          )}
                          <div className="flex items-center gap-3 text-[10px] text-[#86958e] mt-1.5">
                            <span className="flex items-center gap-1">
                              <Star size={11} /> {repo.stargazers_count ?? 0}
                            </span>
                            <span className="flex items-center gap-1">
                              <GitFork size={11} /> {repo.forks_count ?? 0}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-[#71817b]">No public repositories detected on this profile.</p>
                )}
              </div>
            ) : (
              <div className="mt-6 py-6 text-center">
                <p className="text-sm text-[#71817b] max-w-sm mx-auto">
                  Not connected. Connect your GitHub account to import and cross-verify repositories, languages, and technical contributions.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[#eceef2] pt-4">
            {github ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => disconnectGithubMutation.mutate()}
                disabled={disconnectGithubMutation.isPending}
                className="w-full rounded-full border-[#f5c6c2] text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2]"
              >
                {disconnectGithubMutation.isPending ? <Loader2 className="mr-1.5 animate-spin" size={14} /> : <Trash2 className="mr-1.5" size={14} />}
                Disconnect GitHub
              </Button>
            ) : (
              <Button
                onClick={handleGitHubOAuth}
                disabled={ghConnecting}
                className="w-full rounded-full bg-[#0c0e11] py-2.5 text-xs font-semibold text-white hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
              >
                {ghConnecting ? (
                  <Loader2 className="mr-1.5 animate-spin" size={14} />
                ) : (
                  <Github className="mr-1.5" size={14} />
                )}
                Login with GitHub
              </Button>
            )}
          </div>
        </section>

        {/* LinkedIn Card */}
        <section className="bento-card min-w-0 overflow-hidden p-5 sm:p-6 flex flex-col justify-between">
          <div className="min-w-0">
            <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#eceef2] pb-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#0a66c2] text-white">
                  <Linkedin size={20} />
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-base sm:text-lg font-bold text-[#111315] break-words">LinkedIn</h3>
                  <p className="text-[11px] text-[#667085] break-words">Official OpenID Connect</p>
                </div>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  linkedin
                    ? "bg-[#ebff85] text-[#111315]"
                    : "bg-[#f5f6f8] text-[#667085] border border-[#e6e9ef]"
                }`}
              >
                {linkedin ? "Connected" : "Not linked"}
              </span>
            </div>

            {linkedin ? (
              <div className="mt-5 space-y-4">
                <div className="rounded-lg bg-[#f7f9f8] p-3 border border-[#dce7e1]">
                  <div className="flex items-center gap-3">
                    {linkedin.data?.avatar_url ? (
                      <img
                        src={linkedin.data.avatar_url}
                        alt={linkedin.data?.name || linkedin.username}
                        className="h-10 w-10 shrink-0 rounded-full object-cover border border-[#dce7e1]"
                        referrerPolicy="no-referrer"
                      />
                    ) : null}
                    <div className="min-w-0 flex-1">
                      <span className="eyebrow">LinkedIn Account</span>
                      <p className="font-semibold text-sm text-[#14221f] truncate">
                        {linkedin.data?.name || linkedin.username}
                      </p>
                      {linkedin.data?.email && (
                        <p className="text-[11px] text-[#5f706a] truncate">{linkedin.data.email}</p>
                      )}
                    </div>
                    {linkedin.profileUrl ? (
                      <a
                        href={linkedin.profileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#0a66c2] hover:underline"
                      >
                        View <ExternalLink size={13} />
                      </a>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-[#71817b] mt-2">
                    Connected: {new Date(linkedin.connectedAt).toLocaleDateString()}
                  </p>
                  {linkedin.data?.skills && linkedin.data.skills.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1">
                      {linkedin.data.skills.map((skill: string, idx: number) => (
                        <span key={idx} className="bg-[#eef4f1] text-[#0a66c2] text-[10px] font-semibold px-2 py-0.5 rounded">
                          {skill}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="rounded-lg border border-[#e7eeea] p-4 bg-white text-xs space-y-2">
                  <div className="flex items-center gap-2 text-[#187563] font-semibold">
                    <CheckCircle2 size={16} /> URL Verified with Student Identity
                  </div>
                  <p className="text-[#657770] text-[11px] leading-relaxed">
                    Where authorized LinkedIn member APIs are connected, positions, education, and credentials are automatically compared with college records in the Verification Matrix.
                  </p>
                </div>

                {/* AI LinkedIn OCR */}
                <div className="rounded-lg border border-[#e7eeea] p-4 bg-[#f8f9fc]">
                  <div className="flex items-center justify-between mb-3">
                    <span className="flex items-center gap-2 text-sm font-semibold text-[#0a66c2]">
                      <Sparkles size={16} /> Scan LinkedIn Certificates
                    </span>
                    <div className="relative">
                      <Button 
                        disabled={uploadMutation.isPending || extractCertificatesMutation.isPending}
                        variant="outline" 
                        size="sm"
                        className="h-7 text-xs border-[#0a66c2] text-[#0a66c2] hover:bg-[#eef0ff]"
                      >
                        {uploadMutation.isPending || extractCertificatesMutation.isPending ? <Loader2 className="animate-spin mr-1.5" size={12}/> : null}
                        Upload Profile PDF / Image
                      </Button>
                      <input 
                        type="file" 
                        accept="image/*,application/pdf"
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                        onChange={handleLinkedInUpload}
                        disabled={uploadMutation.isPending || extractCertificatesMutation.isPending}
                      />
                    </div>
                  </div>
                  {liCertificates ? (
                    <div className="space-y-2 text-xs text-[#4b5563]">
                      <p className="font-semibold text-[#374151]">Extracted Certificates:</p>
                      <div className="max-h-32 overflow-y-auto space-y-2 pr-1">
                        {liCertificates.map((cert: any, i: number) => (
                          <div key={i} className="border border-[#e5e7eb] rounded p-2 bg-white">
                            <p className="font-semibold text-[#111827]">{cert.name}</p>
                            <div className="flex items-center justify-between mt-1 text-[10px] text-[#6b7280]">
                              <span>{cert.issuer}</span>
                              <span>{cert.date}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#6b7280]">
                      Since LinkedIn blocks direct scraping, upload a screenshot or PDF of your Certificates section to automatically verify them using AI OCR.
                    </p>
                  )}
                </div>
              </div>
            ) : (
              <div className="mt-6 py-6 text-center">
                <p className="text-sm text-[#71817b] max-w-sm mx-auto">
                  Not connected. Connect your LinkedIn profile to cross-reference educational institutions, degrees, and career timeline.
                </p>
              </div>
            )}
          </div>

          <div className="mt-6 border-t border-[#eceef2] pt-4">
            {linkedin ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => disconnectLinkedinMutation.mutate()}
                disabled={disconnectLinkedinMutation.isPending}
                className="w-full rounded-full border-[#f5c6c2] text-xs font-semibold text-[#b42318] hover:bg-[#fef3f2]"
              >
                {disconnectLinkedinMutation.isPending ? <Loader2 className="mr-1.5 animate-spin" size={14} /> : <Trash2 className="mr-1.5" size={14} />}
                Disconnect LinkedIn
              </Button>
            ) : (
              <Button
                onClick={handleLinkedInOAuth}
                disabled={liConnecting}
                className="w-full rounded-full bg-[#0a66c2] py-2.5 text-xs font-semibold text-white hover:bg-[#084e96]"
              >
                {liConnecting ? (
                  <Loader2 className="mr-1.5 animate-spin" size={14} />
                ) : (
                  <Linkedin className="mr-1.5" size={14} />
                )}
                Login with LinkedIn
              </Button>
            )}
          </div>
        </section>
      </div>

      {/* GitHub OAuth Setup Dialog (shown only when env vars aren't configured yet) */}
      <Dialog open={ghSetupOpen} onOpenChange={setGhSetupOpen}>
        <DialogContent className="sm:max-w-md bg-white border-[#dce7e1] text-[#14221f]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Github size={20} /> Configure GitHub OAuth Login
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64756e]">
              To let users sign in directly with GitHub instead of typing a username, create a GitHub OAuth App and add its credentials in Vercel.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1 text-xs text-[#4d615a]">
            <div className="rounded-xl border border-[#f2dca2] bg-[#fffaf0] p-3.5 text-[#705313]">
              <p className="font-semibold">Environment variables needed in Vercel</p>
              <p className="mt-1 leading-relaxed">
                Add <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">GITHUB_CLIENT_ID</code> and{" "}
                <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">GITHUB_CLIENT_SECRET</code>{" "}
                in Vercel → Project Settings → Environment Variables, then redeploy.
              </p>
            </div>
            <div className="space-y-2 rounded-xl border border-[#dce7e1] bg-[#f7f8f5] p-3.5">
              <p className="font-semibold text-[#14221f]">Authorization callback URL</p>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d6e2db] bg-white px-2.5 py-1.5">
                <code className="truncate font-mono text-[11px] text-[#135f52]">{callbackUrl}</code>
                <button
                  type="button"
                  onClick={handleCopyCallback}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-[#135f52] hover:bg-[#edf4f0]"
                >
                  {callbackCopied ? <Check size={12} /> : <Copy size={12} />}
                  {callbackCopied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <Button
              asChild
              variant="outline"
              className="w-full border-[#cbdad3] text-xs font-semibold text-[#135f52]"
            >
              <a
                href="https://github.com/settings/developers"
                target="_blank"
                rel="noreferrer"
              >
                Open GitHub Developer Settings <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* LinkedIn OAuth Setup Dialog (shown only when env vars aren't configured yet) */}
      <Dialog open={liSetupOpen} onOpenChange={setLiSetupOpen}>
        <DialogContent className="sm:max-w-md bg-white border-[#dce7e1] text-[#14221f]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Linkedin size={20} className="text-[#0a66c2]" /> Configure LinkedIn OAuth Login
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64756e]">
              Create a LinkedIn Developer App, enable <strong>Sign In with LinkedIn using OpenID Connect</strong>, and add its credentials in Vercel.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-1 text-xs text-[#4d615a]">
            <div className="rounded-xl border border-[#f2dca2] bg-[#fffaf0] p-3.5 text-[#705313]">
              <p className="font-semibold">Environment variables needed in Vercel</p>
              <p className="mt-1 leading-relaxed">
                Add <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">LINKEDIN_CLIENT_ID</code> and{" "}
                <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">LINKEDIN_CLIENT_SECRET</code>{" "}
                in Vercel → Project Settings → Environment Variables, then redeploy.
              </p>
            </div>
            <div className="space-y-2 rounded-xl border border-[#dce7e1] bg-[#f7f8f5] p-3.5">
              <p className="font-semibold text-[#14221f]">Authorized redirect URL</p>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d6e2db] bg-white px-2.5 py-1.5">
                <code className="truncate font-mono text-[11px] text-[#0a66c2]">{liCallbackUrl}</code>
                <button
                  type="button"
                  onClick={handleCopyLiCallback}
                  className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-[#0a66c2] hover:bg-[#eef5fc]"
                >
                  {liCallbackCopied ? <Check size={12} /> : <Copy size={12} />}
                  {liCallbackCopied ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
            <Button
              asChild
              variant="outline"
              className="w-full border-[#cbdad3] text-xs font-semibold text-[#0a66c2]"
            >
              <a
                href="https://www.linkedin.com/developers/apps"
                target="_blank"
                rel="noreferrer"
              >
                Open LinkedIn Developers <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
              </a>
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Auto-Resume Dialog */}
      <Dialog open={resumeModalOpen} onOpenChange={setResumeModalOpen}>
        <DialogContent className="sm:max-w-3xl bg-white max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="text-[#6366f1]" size={20} /> 
              AI Auto-Generated Resume
            </DialogTitle>
            <DialogDescription>
              This resume was intelligently structured by AI based on your connected GitHub repositories, LinkedIn profile, verified skills, and academic records.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-4 border border-[#e7eeea] rounded-xl p-6 bg-[#fafafa]">
            {generateResumeMutation.isPending ? (
              <div className="flex flex-col items-center justify-center py-12 text-[#71817b]">
                <Loader2 className="animate-spin text-[#6366f1] mb-3" size={32} />
                <p className="font-medium text-sm">Analyzing your digital footprints...</p>
                <p className="text-xs mt-1">Extracting skills, assessing projects, and drafting bullets.</p>
              </div>
            ) : resumeMarkdown ? (
              <pre className="whitespace-pre-wrap font-sans text-sm text-[#14221f]">
                {resumeMarkdown}
              </pre>
            ) : (
              <div className="py-8 text-center text-sm text-[#71817b]">
                No resume generated yet.
              </div>
            )}
          </div>
          <div className="flex justify-end gap-3 mt-2">
            <Button variant="outline" onClick={() => setResumeModalOpen(false)}>
              Close
            </Button>
            <Button 
              onClick={() => {
                navigator.clipboard.writeText(resumeMarkdown);
                toast.success("Resume copied to clipboard!");
              }}
              disabled={!resumeMarkdown || generateResumeMutation.isPending}
              className="bg-[#135f52] hover:bg-[#0d5146] text-white"
            >
              <FileText className="mr-2" size={15} /> Copy Markdown
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
