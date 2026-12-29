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
    <div className="min-h-screen bg-[#f7f8f5] text-[#14221f] flex items-center justify-center px-5 py-10">
      <div className="w-full max-w-sm rounded-2xl border border-[#dce7e1] bg-white p-7 text-center panel-shadow">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-[#dce7e1] bg-[#f7f8f5] p-2">
          <BrandLogo className="h-10 w-auto" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#14221f]">
          Sign in to Career OS
        </h1>
        <p className="mt-2 text-xs leading-relaxed text-[#64756e]">
          {deepLink
            ? "Account verified! Returning you to the Career OS app..."
            : "Select a Google account from your device to continue to Career OS."}
        </p>

        {error && (
          <div className="mt-4 rounded-xl border border-[#f5c6c2] bg-[#fdf0ef] p-3 text-xs text-[#a33f3f]">
            {error}
          </div>
        )}

        {deepLink ? (
          <div className="mt-6 space-y-3">
            <Button
              asChild
              className="w-full rounded-full bg-[#135f52] py-2.5 text-sm font-semibold text-white hover:bg-[#0d5146]"
            >
              <a href={deepLink}>
                Open Career OS App <ExternalLink className="ml-2 h-4 w-4" />
              </a>
            </Button>
            <p className="text-[11px] text-[#7a8983]">
              Tap the button above if the app didn&apos;t reopen automatically.
            </p>
          </div>
        ) : (
          <div className="mt-6 flex min-h-[48px] flex-col items-center justify-center gap-3">
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[#64756e]">
                <Loader2 className="h-4 w-4 animate-spin text-[#135f52]" />
                <span>Loading Google accounts...</span>
              </div>
            )}
            <div ref={btnRef} className="flex justify-center" />
          </div>
        )}

        <div className="mt-6 border-t border-[#edf2ef] pt-4">
          <a
            href="careeros://auth/cancel"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#64756e] hover:text-[#135f52]"
          >
            <ArrowLeft size={13} /> Back to Career OS App
          </a>
        </div>
      </div>
    </div>
  );
}
