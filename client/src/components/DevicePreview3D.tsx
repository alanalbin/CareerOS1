import { useRef, useEffect, useState } from "react";
import gsap from "gsap";
import { Sparkles, ShieldCheck, CheckCircle2, Award, ArrowUpRight } from "lucide-react";

interface DevicePreview3DProps {
  className?: string;
}

export default function DevicePreview3D({ className = "" }: DevicePreview3DProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [rotate, setRotate] = useState({ x: 0, y: 0 });
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setPrefersReducedMotion(mediaQuery.matches);

    const listener = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener("change", listener);
    return () => mediaQuery.removeEventListener("change", listener);
  }, []);

  useEffect(() => {
    if (prefersReducedMotion || !cardRef.current) return;

    // Smooth subtle entrance animation with GSAP
    gsap.fromTo(
      cardRef.current,
      {
        opacity: 0,
        y: 40,
        rotateX: 12,
        scale: 0.94,
      },
      {
        opacity: 1,
        y: 0,
        rotateX: 0,
        scale: 1,
        duration: 1.2,
        ease: "power3.out",
      }
    );
  }, [prefersReducedMotion]);

  // Subtle interactive 3D mouse parallax tilt
  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left - rect.width / 2;
    const y = e.clientY - rect.top - rect.height / 2;

    const rotX = -(y / (rect.height / 2)) * 8;
    const rotY = (x / (rect.width / 2)) * 8;

    setRotate({ x: rotX, y: rotY });
  };

  const handleMouseLeave = () => {
    setRotate({ x: 0, y: 0 });
  };

  return (
    <div
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={`relative w-full max-w-full overflow-hidden ${className}`}
      style={{ perspective: "1200px" }}
    >
      <div
        ref={cardRef}
        className="bento-card overflow-hidden transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: prefersReducedMotion
            ? "none"
            : `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg) translateZ(12px)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Top App Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[#eceef2] px-4 py-3.5 sm:px-6 sm:py-4 bg-[#f8f9fb]">
          <div className="flex min-w-0 items-center gap-2">
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#111315]" />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#ebff85] border border-black/10" />
            <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#d0d5dd]" />
            <span className="ml-1 truncate font-display text-xs font-semibold text-[#111315] whitespace-nowrap">
              Career OS · Bento Passport
            </span>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-[#ebff85] px-2.5 py-1 text-[10px] font-bold text-[#111315]">
            <ShieldCheck size={12} className="shrink-0" /> Live Verified
          </span>
        </div>

        {/* 3D Content Grid */}
        <div className="grid grid-cols-1 gap-0 md:grid-cols-[.9fr_1.1fr]">
          {/* Left: Score Card (Soft Lavender + Acid-Lime bubble accent) */}
          <div className="bento-card-lavender rounded-none border-b border-[#eceef2] p-6 md:border-b-0 md:border-r text-[#18191b]">
            <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#18191b]/70">Readiness Index</p>
            <div className="mt-4 flex items-start gap-2">
              <div className="font-display text-6xl font-bold tracking-tight text-[#18191b]">
                82<span className="text-2xl">%</span>
              </div>
              <span className="flux-badge-lime px-2.5 py-0.5 text-[10px]">
                +10%
              </span>
            </div>
            <div className="relative mt-5 h-24 w-full">
              <div className="absolute left-0 top-1 grid h-16 w-16 place-items-center rounded-full bg-[#18191b] text-xs font-bold text-white">
                Tech
              </div>
              <div className="absolute left-12 top-5 grid h-14 w-14 place-items-center rounded-full bg-[#dcf86f] text-[11px] font-bold text-[#18191b] ring-2 ring-[#c3bdf9]">
                Evid.
              </div>
            </div>
            <div className="mt-2">
              <span className="text-[11px] font-semibold text-[#18191b] bg-black/10 px-2.5 py-1 rounded-full">
                High Employability Tier
              </span>
            </div>
          </div>

          {/* Right: Real Verified Signals Breakdown */}
          <div className="p-6 bg-white flex flex-col justify-between">
            <div>
              <div className="mb-4 flex items-center justify-between">
                <span className="text-xs font-bold text-[#111315]">Credential Pillars</span>
                <span className="text-[11px] text-[#667085]">Live Weights</span>
              </div>
              <div className="space-y-3.5">
                {[
                  ["Project Portfolio", 92, "30%"],
                  ["Academic Performance", 84, "25%"],
                  ["Document Verification", 80, "25%"],
                  ["Platform Skill Depth", 72, "20%"],
                ].map(([label, value, weight]) => (
                  <div key={label as string}>
                    <div className="mb-1 flex justify-between text-xs">
                      <span className="text-[#344054] font-medium">{label}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] text-[#98a2b3]">{weight}</span>
                        <span className="font-bold text-[#111315]">{value}%</span>
                      </div>
                    </div>
                    <div className="h-2 w-full rounded-full bg-[#eceef2] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#111315] dark:bg-[#ebff85] transition-all duration-700"
                        style={{ width: `${value}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Bottom Insight Pill */}
            <div className="mt-5 rounded-xl border border-[#e1ece5] bg-[#f8faf8] p-3">
              <div className="flex items-center gap-2 text-xs text-[#31574d]">
                <Sparkles size={14} className="text-[#d29e38] shrink-0" />
                <p className="text-[11px] leading-relaxed">
                  Cross-verified with <strong>GitHub Repos</strong> and <strong>PaddleOCR Transcripts</strong>.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
