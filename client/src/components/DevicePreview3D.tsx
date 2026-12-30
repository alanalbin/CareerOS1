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
        className="atmos-hero-card overflow-hidden transition-transform duration-300 ease-out will-change-transform"
        style={{
          transform: prefersReducedMotion
            ? "none"
            : `rotateX(${rotate.x}deg) rotateY(${rotate.y}deg) translateZ(12px)`,
          transformStyle: "preserve-3d",
        }}
      >
        {/* Atmospheric Focus Preview */}
        <div className="atmos-bg p-6 text-white">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="font-display text-2xl font-medium">Today</p>
              <p className="text-xs text-white/75">Verified Career Focus</p>
            </div>
            <div className="grid h-14 w-14 place-items-center rounded-full border-2 border-white/85 bg-white/10 text-center">
              <span className="font-display text-xs font-bold leading-none">82%</span>
            </div>
          </div>

          <div className="mt-5 rounded-[26px] border border-white/90 bg-white/95 p-5 text-[#0f172a] shadow-xl">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium text-[#64748b]">Today&apos;s focus</span>
              <span className="inline-flex items-center gap-1 rounded-full bg-[#e0f2fe] px-2.5 py-0.5 text-[10px] font-semibold text-[#0369a1]">
                <ShieldCheck size={11} /> Live Verified
              </span>
            </div>
            <h3 className="font-display mt-3 text-xl font-medium leading-tight text-[#0f172a]">
              Strengthen Evidence Portfolio
            </h3>
            <p className="mt-1.5 text-xs text-[#475569]">
              Cross-verified with GitHub repositories, LinkedIn profile, and OCR documents.
            </p>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#0a0a0c] px-4 py-2 text-xs font-medium text-white">
                <Sparkles size={12} /> Start step · 2 min
              </span>
              <span className="text-[11px] text-[#64748b]">4/4 sources</span>
            </div>
          </div>
        </div>

        {/* Lower Clean Pillars */}
        <div className="bg-white/90 p-5 text-[#0f172a]">
          <div className="grid grid-cols-2 gap-3 text-xs">
            {[
              ["Project Portfolio", 92],
              ["Document Verification", 84],
              ["Academic Records", 80],
              ["Platform Depth", 76],
            ].map(([label, value]) => (
              <div key={label as string}>
                <div className="mb-1 flex justify-between">
                  <span className="truncate text-[#475569]">{label}</span>
                  <span className="font-display font-bold text-[#0f172a]">{value}%</span>
                </div>
                <div className="data-bar">
                  <span style={{ width: `${value}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
