import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Copy, Check, ExternalLink, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  GOOGLE_CLIENT_ID,
  isGoogleConfigured,
  loadGoogleIdentityScript,
  parseGoogleCredential,
  storeGoogleSession,
  type GoogleUser,
} from "@/lib/googleAuth";

function GoogleIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
      />
    </svg>
  );
}

interface GoogleSignInButtonProps {
  label?: string;
  className?: string;
  fullWidth?: boolean;
  onSuccess?: (user: GoogleUser) => void;
}

export default function GoogleSignInButton({
  label = "Sign in",
  className = "",
  fullWidth = false,
  onSuccess,
}: GoogleSignInButtonProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [gisReady, setGisReady] = useState(false);
  const [copied, setCopied] = useState(false);
  const renderedBtnRef = useRef<HTMLDivElement | null>(null);

  const origin =
    typeof window !== "undefined" ? window.location.origin : "https://career-os-1.vercel.app";

  const configured = isGoogleConfigured();

  useEffect(() => {
    if (!modalOpen || !configured) return;

    let cancelled = false;
    setLoading(true);
    setGisReady(false);

    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            try {
              if (!response.credential) {
                throw new Error("No credential returned by Google.");
              }
              const user = parseGoogleCredential(response.credential);
              storeGoogleSession(user, response.credential);
              toast.success(`Signed in as ${user.fullName}`);
              setModalOpen(false);
              onSuccess?.(user);
            } catch (err: any) {
              toast.error(err?.message || "Google sign-in failed.");
            }
          },
          cancel_on_tap_outside: true,
        });

        if (renderedBtnRef.current) {
          renderedBtnRef.current.innerHTML = "";
          window.google.accounts.id.renderButton(renderedBtnRef.current, {
            type: "standard",
            theme: "outline",
            size: "large",
            shape: "pill",
            text: "continue_with",
            width: 300,
          });
        }

        setGisReady(true);
      })
      .catch((err) => {
        toast.error(err?.message || "Could not load Google Sign-In.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [modalOpen, configured, onSuccess]);

  const handleCopyOrigin = () => {
    navigator.clipboard?.writeText(origin);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const isAndroidApp =
    typeof window !== "undefined" &&
    (navigator.userAgent.includes("CareerOSApp") ||
      Boolean((window as any).CareerOSAndroid?.startGoogleLogin));

  const handleTrigger = () => {
    if (isAndroidApp) {
      const bridge = (window as any).CareerOSAndroid;
      if (bridge?.startGoogleLogin) {
        bridge.startGoogleLogin();
        return;
      }
      window.location.href = `${origin}/google-app-auth`;
      return;
    }
    setModalOpen(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleTrigger}
        className={`inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-[#cbdad3] bg-white px-4 py-2 text-sm font-semibold text-[#14221f] shadow-xs transition hover:border-[#9eb9ad] hover:bg-[#f6faf7] ${
          fullWidth ? "w-full" : ""
        } ${className}`}
      >
        <GoogleIcon className="h-4 w-4 shrink-0" />
        <span>{label}</span>
      </button>

      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="sm:max-w-md border-[#dce7e1] bg-white text-[#14221f]">
          <DialogHeader className="text-center sm:text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl border border-[#dce7e1] bg-[#f7f8f5] shadow-xs">
              <GoogleIcon className="h-6 w-6" />
            </div>
            <DialogTitle className="font-display text-xl font-bold text-[#14221f]">
              Continue with Google
            </DialogTitle>
            <DialogDescription className="text-xs text-[#64756e]">
              Sign in securely with your Google account — no passwords or static demo users.
            </DialogDescription>
          </DialogHeader>

          {configured ? (
            <div className="flex flex-col items-center gap-4 py-4">
              {loading && (
                <div className="flex items-center gap-2 text-xs text-[#64756e]">
                  <Loader2 className="h-4 w-4 animate-spin text-[#135f52]" />
                  <span>Loading Google Sign-In...</span>
                </div>
              )}
              <div
                ref={renderedBtnRef}
                className={`flex min-h-[44px] items-center justify-center ${gisReady ? "opacity-100" : "opacity-0"}`}
              />
              <p className="text-center text-[11px] text-[#7a8983]">
                Career OS only reads your basic Google profile (name, email, and avatar).
              </p>
            </div>
          ) : (
            <div className="space-y-4 py-2 text-xs text-[#4d615a]">
              <div className="rounded-xl border border-[#f2dca2] bg-[#fffaf0] p-3.5 text-[#705313]">
                <p className="font-semibold">Google OAuth Client ID not configured yet</p>
                <p className="mt-1 leading-relaxed">
                  Add <code className="rounded bg-white/80 px-1.5 py-0.5 font-mono text-[11px]">VITE_GOOGLE_CLIENT_ID</code> in Vercel → Project Settings → Environment Variables, then redeploy.
                </p>
              </div>

              <div className="space-y-2 rounded-xl border border-[#dce7e1] bg-[#f7f8f5] p-3.5">
                <p className="font-semibold text-[#14221f]">Authorized JavaScript origin</p>
                <div className="flex items-center justify-between gap-2 rounded-lg border border-[#d6e2db] bg-white px-2.5 py-1.5">
                  <code className="truncate font-mono text-[11px] text-[#135f52]">{origin}</code>
                  <button
                    type="button"
                    onClick={handleCopyOrigin}
                    className="inline-flex shrink-0 items-center gap-1 rounded px-2 py-1 text-[11px] font-semibold text-[#135f52] hover:bg-[#edf4f0]"
                  >
                    {copied ? <Check size={12} /> : <Copy size={12} />}
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <Button
                asChild
                variant="outline"
                className="w-full border-[#cbdad3] text-xs font-semibold text-[#135f52]"
              >
                <a
                  href="https://console.cloud.google.com/apis/credentials"
                  target="_blank"
                  rel="noreferrer"
                >
                  Open Google Cloud Credentials <ExternalLink className="ml-1.5 h-3.5 w-3.5" />
                </a>
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
