import { useEffect, useRef, useState } from "react";
import { Loader2, ExternalLink, ArrowLeft } from "lucide-react";
import BrandLogo from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import {
  GOOGLE_CLIENT_ID,
  isGoogleConfigured,
  loadGoogleIdentityScript,
  parseGoogleCredential,
  storeGoogleSession,
} from "@/lib/googleAuth";

export default function GoogleAppAuth() {
  const btnRef = useRef<HTMLDivElement | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [deepLink, setDeepLink] = useState("");

  useEffect(() => {
    if (!isGoogleConfigured()) {
      setError("Google Sign-In is not configured yet.");
      setLoading(false);
      return;
    }

    let cancelled = false;
    loadGoogleIdentityScript()
      .then(() => {
        if (cancelled || !window.google?.accounts?.id) return;

        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: (response) => {
            try {
              if (!response.credential) {
                throw new Error("Google did not return a credential.");
              }
              const user = parseGoogleCredential(response.credential);
              storeGoogleSession(user, response.credential);

              const url = `careeros://auth/google#credential=${encodeURIComponent(
                response.credential
              )}`;
              setDeepLink(url);
              // Automatically hand the real signed Google credential back to the Career OS Android app
              window.location.href = url;
            } catch (err: any) {
              setError(err?.message || "Google sign-in failed.");
            }
          },
          auto_select: false,
          cancel_on_tap_outside: false,
        });

        if (btnRef.current) {
          btnRef.current.innerHTML = "";
          window.google.accounts.id.renderButton(btnRef.current, {
            type: "standard",
            theme: "outline",
            size: "large",
            shape: "pill",
            text: "continue_with",
            width: 300,
          });
        }
        setLoading(false);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err?.message || "Could not load Google Sign-In.");
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="atmos-bg min-h-screen flex items-center justify-center px-5 py-10">
      <div className="atmos-hero-card w-full max-w-sm p-7 text-center text-[#0f172a]">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[#0a0a0c] p-2.5 text-white">
          <BrandLogo className="h-7 w-auto" />
        </div>
        <h1 className="font-display text-2xl font-medium tracking-tight text-[#0f172a]">
          Sign in to Career OS
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#475569]">
          {deepLink
            ? "Account verified! Returning you to the Career OS app..."
            : "Select a Google account from your device to continue."}
        </p>

        {error && (
          <div className="mt-4 rounded-2xl border border-[#f5c6c2] bg-[#fef3f2] p-3 text-xs text-[#b42318]">
            {error}
          </div>
        )}

        {deepLink ? (
          <div className="mt-6 space-y-3">
            <Button asChild className="hero-cta-pill w-full py-3 text-sm font-medium">
              <a href={deepLink}>
                Open Career OS App <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <p className="text-[11px] text-[#64748b]">
              Tap the button above if the app didn&apos;t reopen automatically.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex min-h-[48px] flex-col items-center justify-center gap-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#475569]">
                <Loader2 className="h-4 w-4 animate-spin text-[#0f172a]" />
                <span>Loading Google accounts...</span>
              </div>
            )}
            <div ref={btnRef} className="flex justify-center" />
          </div>
        )}

        <div className="mt-6 border-t border-[#0f172a]/10 pt-4">
          <a
            href="careeros://auth/cancel"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#475569] hover:text-[#0f172a]"
          >
            <ArrowLeft size={13} /> Back to Career OS App
          </a>
        </div>
      </div>
    </div>
  );
}
