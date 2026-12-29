import { useEffect, useRef } from "react";

interface AnimatedBackgroundProps {
  className?: string;
}

export default function AnimatedBackground({ className = "" }: AnimatedBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const isCoarsePointer =
      typeof window !== "undefined" &&
      window.matchMedia &&
      window.matchMedia("(pointer: coarse)").matches;

    let animationId = 0;
    let width = 0;
    let height = 0;
    let inView = true;
    const mouse = { x: -9999, y: -9999, active: false };

    type Particle = {
      x: number;
      y: number;
      vx: number;
      vy: number;
      r: number;
      color: string;
    };

    const palette = [
      "rgba(19, 95, 82, 0.32)",
      "rgba(24, 117, 99, 0.26)",
      "rgba(210, 158, 56, 0.32)",
      "rgba(104, 129, 119, 0.24)",
    ];

    let particles: Particle[] = [];

    const resize = () => {
      const rect = canvas.parentElement?.getBoundingClientRect();
      width = Math.max(rect?.width ?? window.innerWidth, 1);
      height = Math.max(rect?.height ?? window.innerHeight, 1);
      const dpr = isCoarsePointer ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const isMobile = width < 640 || isCoarsePointer;
      const targetCount = isMobile
        ? 14
        : Math.min(Math.max(Math.floor((width * height) / 28000), 20), 46);
      particles = Array.from({ length: targetCount }, (_, i) => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.34,
        vy: (Math.random() - 0.5) * 0.34,
        r: 1.6 + Math.random() * 2.0,
        color: palette[i % palette.length],
      }));
    };

    const drawFrame = () => {
      if (!inView || document.hidden) {
        animationId = 0;
        return;
      }

      ctx.clearRect(0, 0, width, height);

      const linkDist = isCoarsePointer ? 110 : 135;
      const linkDistSq = linkDist * linkDist;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
          if (p.y < -10) p.y = height + 10;
          if (p.y > height + 10) p.y = -10;

          if (mouse.active && !isCoarsePointer) {
            const dx = mouse.x - p.x;
            const dy = mouse.y - p.y;
            const dist = Math.hypot(dx, dy);
            if (dist < 160 && dist > 1) {
              p.x -= (dx / dist) * 0.16;
              p.y -= (dy / dist) * 0.16;
            }
          }
        }

        // Draw connecting hairlines using squared distance (avoids Math.sqrt per pair)
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < linkDistSq) {
            const alpha = (1 - Math.sqrt(distSq) / linkDist) * 0.15;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `rgba(19, 95, 82, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Connect subtly to cursor (desktop only)
        if (mouse.active && !prefersReduced && !isCoarsePointer) {
          const mdx = p.x - mouse.x;
          const mdy = p.y - mouse.y;
          const mdist = Math.hypot(mdx, mdy);
          if (mdist < 155) {
            const alpha = (1 - mdist / 155) * 0.22;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = `rgba(210, 158, 56, ${alpha.toFixed(3)})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }

        // Draw node
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();
      }

      if (!prefersReduced) {
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    const startLoop = () => {
      if (!prefersReduced && !animationId && inView && !document.hidden) {
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    const handleMove = (e: PointerEvent) => {
      if (isCoarsePointer) return;
      const rect = canvas.getBoundingClientRect();
      mouse.x = e.clientX - rect.left;
      mouse.y = e.clientY - rect.top;
      mouse.active = mouse.x >= 0 && mouse.y >= 0 && mouse.x <= width && mouse.y <= height;
    };

    const handleLeave = () => {
      mouse.active = false;
    };

    const handleVisibility = () => {
      if (document.hidden) {
        window.cancelAnimationFrame(animationId);
        animationId = 0;
      } else {
        startLoop();
      }
    };

    const observer =
      typeof IntersectionObserver !== "undefined" && canvas.parentElement
        ? new IntersectionObserver(
            (entries) => {
              inView = entries.some((entry) => entry.isIntersecting);
              if (inView) {
                startLoop();
              } else if (animationId) {
                window.cancelAnimationFrame(animationId);
                animationId = 0;
              }
            },
            { threshold: 0.01 }
          )
        : null;

    resize();
    drawFrame();
    if (observer && canvas.parentElement) {
      observer.observe(canvas.parentElement);
    }

    window.addEventListener("resize", resize);
    if (!isCoarsePointer) {
      window.addEventListener("pointermove", handleMove, { passive: true });
      document.addEventListener("pointerleave", handleLeave);
    }
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      window.cancelAnimationFrame(animationId);
      observer?.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", handleMove);
      document.removeEventListener("pointerleave", handleLeave);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  return (
    <div
      className={`pointer-events-none absolute inset-0 overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      {/* Drifting soft ambient gradient orbs */}
      <div className="ambient-orb ambient-orb-emerald -left-24 -top-24 h-[420px] w-[420px]" />
      <div className="ambient-orb ambient-orb-gold -right-20 top-12 h-[380px] w-[380px]" />
      <div className="ambient-orb ambient-orb-teal bottom-[-140px] left-[32%] h-[440px] w-[440px]" />

      {/* Subtle animated light beam sweep */}
      <div className="ambient-sweep absolute inset-y-0 -left-1/3 w-1/3" />

      {/* Interactive subtle constellation canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}
