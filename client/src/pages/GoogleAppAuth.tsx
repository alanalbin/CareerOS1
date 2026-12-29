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
    <div className="min-h-screen bg-[#f5f6f8] text-[#111315] flex items-center justify-center px-5 py-10">
      <div className="bento-card w-full max-w-sm p-7 text-center">
        <div
          className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#0c0e11] p-2.5"
          style={{ ["--logo-mark" as any]: "#ffffff", ["--logo-accent" as any]: "#ebff85" }}
        >
          <BrandLogo className="h-8 w-auto" />
        </div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#111315]">
          Sign in to Career OS
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#667085]">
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
            <Button
              asChild
              className="w-full rounded-full bg-[#0c0e11] py-2.5 text-sm font-semibold text-white hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
            >
              <a href={deepLink}>
                Open Career OS App <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <p className="text-[11px] text-[#667085]">
              Tap the button above if the app didn&apos;t reopen automatically.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex min-h-[48px] flex-col items-center justify-center gap-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#667085]">
                <Loader2 className="h-4 w-4 animate-spin text-[#111315]" />
                <span>Loading Google accounts...</span>
              </div>
            )}
            <div ref={btnRef} className="flex justify-center" />
          </div>
        )}

        <div className="mt-6 border-t border-[#eceef2] pt-4">
          <a
            href="careeros://auth/cancel"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#667085] hover:text-[#111315]"
          >
            <ArrowLeft size={13} /> Back to Career OS App
          </a>
        </div>
      </div>
    </div>
  );
}
