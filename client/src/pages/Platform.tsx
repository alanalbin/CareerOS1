import { Button } from "@/components/ui/button";
import { useAuth } from "@/_core/hooks/useAuth";
import GoogleSignInButton from "@/components/GoogleSignInButton";
import OrgAuthGate from "@/components/OrgAuthGate";
import ThemeToggle from "@/components/ThemeToggle";
import BrandLogo from "@/components/BrandLogo";
import { clearOrgSession, getOrgSession, type OrgSession } from "@/lib/orgAuth";
import { trpc } from "@/lib/trpc";
import { startLogin } from "@/const";
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Activity, BarChart3, Bell, BookOpen, BriefcaseBusiness,
  Check, CheckCircle2, ChevronDown, ChevronRight, CircleHelp, Cog, Download, FileCheck2,
  FileText, Github, GraduationCap, Home, LayoutDashboard, LockKeyhole, LogOut,
  Menu, MoreHorizontal, MoreVertical, Network, Play, Plus, Radar, Search, ShieldCheck,
  Sparkles, Target, Upload, UsersRound, X, Loader2, AlertCircle, RefreshCw, Eye, Zap
} from "lucide-react";
import { useEffect, useMemo, useState, useRef } from "react";
import { Link, useLocation } from "wouter";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import StudentProfilesView from "@/components/StudentProfilesView";
import StudentPrivacyView from "@/components/StudentPrivacyView";

type Role = "student" | "college" | "recruiter";

const navByRole = {
  student: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "evidence", label: "Evidence", icon: FileCheck2 },
    { id: "profiles", label: "Profiles", icon: Github },
    { id: "privacy", label: "Privacy", icon: LockKeyhole },
    { id: "roadmap", label: "Roadmap", icon: Target },
    { id: "passport", label: "Passport", icon: ShieldCheck },
  ],
  college: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "evidence", label: "Review Queue", icon: FileCheck2 },
    { id: "heatmap", label: "Skill Heatmap", icon: Radar },
    { id: "roster", label: "Students", icon: UsersRound },
  ],
  recruiter: [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "jobs", label: "Roles", icon: BriefcaseBusiness },
    { id: "candidates", label: "Candidates", icon: Search },
    { id: "saved", label: "Shortlist", icon: CheckCircle2 },
  ],
} as const;

function FluxLogoMark({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" fill="none" className={className} aria-hidden="true">
      <path d="M12.5 4L16 11.5L10 15L5 9.5L8.5 5.5L12.5 4Z" fill="#dcf86f" />
      <path d="M23.5 11L27 16.5L21 22.5L17.5 17L23.5 11Z" fill="#dcf86f" />
      <path d="M13 17L17.5 22L12.5 28L7 22.5L13 17Z" fill="#c3bdf9" />
    </svg>
  );
}

function FluxBubbleCluster({
  items,
}: {
  items: [
    { label: string; value: number; unit?: string },
    { label: string; value: number; unit?: string },
    { label: string; value: number; unit?: string }
  ];
}) {
  const [a, b, c] = items;
  return (
    <div className="relative mx-auto my-2 h-[215px] w-full max-w-[290px] select-none">
      {/* Large Lavender Bubble (top-left) */}
      <div
        className="bubble-light-ink absolute left-[4%] top-[8%] grid h-[142px] w-[142px] place-items-center rounded-full bg-[#c3bdf9] text-center text-[#18191b] shadow-sm transition-transform hover:scale-105"
      >
        <div className="px-2">
          <p className="font-display text-3xl font-semibold leading-none tracking-tight">{a.value}%</p>
          <p className="mt-1 text-[11px] font-medium opacity-75">{a.label}</p>
        </div>
      </div>
      {/* Medium Charcoal Bubble (middle-right) */}
      <div
        className="absolute right-[4%] top-[18%] grid h-[112px] w-[112px] place-items-center rounded-full bg-[#18191b] text-center text-white shadow-md ring-[4px] ring-white transition-transform hover:scale-105 dark:ring-[#1b1c20]"
      >
        <div className="px-2">
          <p className="font-display text-2xl font-semibold leading-none tracking-tight">{b.value}%</p>
          <p className="mt-1 text-[11px] font-medium text-white/70">{b.label}</p>
        </div>
      </div>
      {/* Small Acid-Lime Bubble (bottom-center) */}
      <div
        className="bubble-light-ink absolute bottom-[4%] left-[31%] grid h-[86px] w-[86px] place-items-center rounded-full bg-[#dcf86f] text-center text-[#18191b] shadow-sm ring-[4px] ring-white transition-transform hover:scale-105 dark:ring-[#1b1c20]"
      >
        <div className="px-1">
          <p className="font-display text-xl font-bold leading-none tracking-tight">{c.value}%</p>
          <p className="mt-0.5 text-[10px] font-semibold opacity-80">{c.label}</p>
        </div>
      </div>
    </div>
  );
}

function FluxDotMatrix({ values }: { values: number[] }) {
  const rows = 8;
  const cols = values.slice(0, 10);
  return (
    <div className="mt-4 flex items-end justify-between gap-1.5 sm:gap-2" aria-label="Dot matrix index chart">
      {cols.map((val, colIdx) => {
        const clamped = Math.max(0, Math.min(100, Math.round(val)));
        const activeRows = clamped === 0 ? 1 : Math.max(2, Math.round((clamped / 100) * rows));
        return (
          <div key={colIdx} className="flex flex-1 flex-col-reverse items-center gap-1.5">
            {Array.from({ length: rows }).map((_, rIdx) => {
              const isLit = rIdx < activeRows;
              const isPeak = isLit && rIdx >= rows - 2;
              return (
                <span
                  key={rIdx}
                  className={`h-2 w-2 rounded-full sm:h-2.5 sm:w-2.5 transition-all ${
                    isPeak
                      ? "bg-[#9c94f0]"
                      : isLit
                      ? colIdx % 3 === 0
                        ? "bg-[#b4adf7]"
                        : "bg-[#c9c4fa]"
                      : "bg-[#f0effc] dark:bg-[#272830]"
                  }`}
                />
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

function FluxHatchedBarChart({
  title,
  statLeft,
  statRight,
  chipLabel,
  items,
  emptyText,
}: {
  title: string;
  statLeft: { value: string; label: string };
  statRight: { value: string; label: string };
  chipLabel: string;
  items: { label: string; value: number }[];
  emptyText?: string;
}) {
  const peakIdx = items.reduce(
    (best, cur, idx, arr) => (cur.value > (arr[best]?.value ?? -1) ? idx : best),
    0
  );
  const secondIdx = peakIdx < items.length - 1 ? peakIdx + 1 : Math.max(0, peakIdx - 1);

  return (
    <section className="bento-card-obsidian min-w-0 w-full overflow-hidden p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-white">
            <Sparkles size={13} />
          </span>
          <h3 className="font-display text-sm sm:text-base font-semibold text-white truncate">{title}</h3>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-white/85">
          {chipLabel} <ChevronDown size={12} />
        </span>
      </div>

      {/* 2 Side-by-Side Summary Stats with Colored Vertical Bars */}
      <div className="mt-4 flex flex-wrap items-center gap-6">
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-1 rounded-full bg-[#dcf86f]" />
          <div>
            <p className="font-display text-xl sm:text-2xl font-semibold leading-none text-white">{statLeft.value}</p>
            <p className="mt-1 text-[11px] text-white/55">{statLeft.label}</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="h-9 w-1 rounded-full bg-[#c3bdf9]" />
          <div>
            <p className="font-display text-xl sm:text-2xl font-semibold leading-none text-white">{statRight.value}</p>
            <p className="mt-1 text-[11px] text-white/55">{statRight.label}</p>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-white/15 py-10 text-center text-xs text-white/55">
          {emptyText || "Connect sources to view live capability analysis."}
        </div>
      ) : (
        <div
          className="mt-6 grid items-end gap-2 sm:gap-2.5"
          style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        >
          {items.map((item, idx) => {
            const pct = Math.max(0, Math.min(100, Math.round(item.value)));
            const barH = pct === 0 ? 22 : Math.max(26, Math.round(pct));
            const isLime = idx === peakIdx && pct > 0;
            const isLavender = idx === secondIdx && items.length > 1 && idx !== peakIdx && items[peakIdx]?.value > 0;
            return (
              <div key={item.label} className="flex min-w-0 flex-col items-center gap-2">
                <div className="flex h-32 w-full items-end justify-center gap-1">
                  {isLime ? (
                    <div
                      className="w-full max-w-[18px] sm:max-w-[22px] rounded-full bg-[#dcf86f] transition-all duration-500"
                      style={{ height: `${barH}%` }}
                      title={`${item.label}: ${pct}%`}
                    />
                  ) : isLavender ? (
                    <div
                      className="w-full max-w-[18px] sm:max-w-[22px] rounded-full bg-[#c3bdf9] transition-all duration-500"
                      style={{ height: `${Math.max(30, barH)}%` }}
                      title={`${item.label}: ${pct}%`}
                    />
                  ) : (
                    <div
                      className="bar-hatched w-full max-w-[28px] rounded-t-xl transition-all duration-500"
                      style={{ height: `${barH}%` }}
                      title={`${item.label}: ${pct}%`}
                    />
                  )}
                </div>
                <span
                  className={`w-full truncate text-center text-[10px] font-medium ${
                    isLime ? "text-[#dcf86f]" : isLavender ? "text-[#c3bdf9]" : "text-white/50"
                  }`}
                >
                  {item.label}{isLime ? " ↗" : ""}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

function PastelLogoMark({ className = "h-9 w-9" }: { className?: string }) {
  return (
    <span className={`grid place-items-center rounded-full bg-[#141926] text-white shadow-sm ${className}`}>
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
        <circle cx="12" cy="12" r="7" stroke="white" strokeWidth="3.2" />
        <circle cx="12" cy="12" r="2.2" fill="#d7eafa" />
      </svg>
    </span>
  );
}

function PastelTriBarChart({ values }: { values: number[] }) {
  const cols = values.slice(0, 5);
  return (
    <div className="mt-4 grid h-24 grid-cols-5 items-end gap-2">
      {cols.map((raw, i) => {
        const total = Math.max(36, Math.min(100, Math.round(raw || 28 + i * 10)));
        const solidH = Math.max(16, Math.round(total * 0.36));
        const hatchH = Math.max(14, Math.round(total * 0.32));
        const dotH = Math.max(14, total - solidH - hatchH);
        return (
          <div key={i} className="flex h-full flex-col justify-end gap-1">
            <div className="bar-stipple-lavender w-full rounded-t-md" style={{ height: `${dotH}%` }} />
            <div className="bar-hatch-lavender w-full rounded-[4px]" style={{ height: `${hatchH}%` }} />
            <div className="bar-grad-navy w-full rounded-md" style={{ height: `${solidH}%` }} />
          </div>
        );
      })}
    </div>
  );
}

function PastelSolidBarChart({ values }: { values: number[] }) {
  const cols = values.slice(0, 5);
  return (
    <div className="mt-4 grid h-24 grid-cols-5 items-end gap-2">
      {cols.map((raw, i) => {
        const pct = Math.max(22, Math.min(100, Math.round(raw || 24 + (i % 3) * 20)));
        return (
          <div
            key={i}
            className="bar-grad-navy w-full rounded-t-lg rounded-b-[4px] transition-all duration-500"
            style={{ height: `${pct}%` }}
          />
        );
      })}
    </div>
  );
}

function PastelDualBarChart({ values }: { values: number[] }) {
  const cols = values.slice(0, 5);
  return (
    <div className="mt-4 grid h-24 grid-cols-5 items-end gap-2">
      {cols.map((raw, i) => {
        const total = Math.max(34, Math.min(100, Math.round(raw || 32 + i * 11)));
        const solidH = Math.max(16, Math.round(total * 0.42));
        const hatchH = Math.max(16, total - solidH);
        return (
          <div key={i} className="flex h-full flex-col justify-end gap-1">
            <div className="bar-hatch-pink w-full rounded-t-md" style={{ height: `${hatchH}%` }} />
            <div className="bar-grad-pink w-full rounded-md" style={{ height: `${solidH}%` }} />
          </div>
        );
      })}
    </div>
  );
}

function AtmosProgressRing({ percent, label = "Overall" }: { percent: number; label?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const r = 34;
  const circ = 2 * Math.PI * r;
  const offset = circ - (clamped / 100) * circ;
  return (
    <div className="relative grid h-[82px] w-[82px] shrink-0 place-items-center">
      <svg className="h-full w-full -rotate-90" viewBox="0 0 80 80" aria-label={`${clamped}% ${label}`}>
        <circle cx="40" cy="40" r={r} fill="none" stroke="rgba(255,255,255,0.18)" strokeWidth="2.5" />
        <circle
          cx="40"
          cy="40"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.95)"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{ transition: "stroke-dashoffset 500ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center text-white">
        <span className="font-display text-sm font-semibold leading-none">{clamped}%</span>
        <span className="mt-0.5 text-[8px] leading-tight text-white/75">{label}</span>
      </div>
    </div>
  );
}

function ThisWeekStrip() {
  const now = new Date();
  const jsDay = now.getDay(); // 0=Sun..6=Sat
  const mondayOffset = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(now);
  monday.setDate(now.getDate() + mondayOffset);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const dayLabels = ["M", "T", "W", "T", "F", "S", "S"];
  const days = dayLabels.map((lbl, idx) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + idx);
    const isToday = d.toDateString() === now.toDateString();
    return { lbl, num: d.getDate(), isToday, key: d.toISOString() };
  });

  const rangeText = `${monday.toLocaleDateString("en-US", { month: "short", day: "numeric" })}–${sunday.getDate()}`;

  return (
    <section className="px-1">
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="font-semibold text-[#1e293b]">This week</span>
        <span className="font-medium text-[#475569]">{rangeText}</span>
      </div>
      <div className="grid grid-cols-7 gap-1 items-center">
        {days.map((d) => (
          <div
            key={d.key}
            className={`flex flex-col items-center justify-center py-2.5 transition ${
              d.isToday
                ? "week-pill-active"
                : "text-[#334155]"
            }`}
          >
            <span className={`text-[10px] font-medium ${d.isToday ? "text-[#475569]" : "text-[#64748b]"}`}>
              {d.lbl}
            </span>
            <span className="font-display mt-0.5 text-sm font-semibold text-[#0f172a]">
              {d.num}
            </span>
            <span className={`mt-1 h-1 w-1 rounded-full ${d.isToday ? "bg-[#3b5bfd]" : "bg-[#94a3b8]/45"}`} />
          </div>
        ))}
      </div>
    </section>
  );
}

function resolvePriorityDestination(item: { title?: string; reason?: string; skill?: string }): {
  label: string;
  tab?: string;
  route?: string;
} {
  const hay = `${item.title || ""} ${item.reason || ""} ${item.skill || ""}`.toLowerCase();
  if (hay.includes("github") || hay.includes("linkedin") || hay.includes("repo") || hay.includes("profile")) {
    return { label: "Profiles", tab: "profiles" };
  }
  if (hay.includes("evidence") || hay.includes("certificate") || hay.includes("resume") || hay.includes("upload") || hay.includes("ocr") || hay.includes("document")) {
    return { label: "Evidence", tab: "evidence" };
  }
  if (hay.includes("verification matrix") || hay.includes("matrix") || hay.includes("cross-source") || hay.includes("discrepanc")) {
    return { label: "Matrix", route: "/student/profile-data" };
  }
  if (hay.includes("privacy") || hay.includes("consent")) {
    return { label: "Privacy", tab: "privacy" };
  }
  if (hay.includes("passport")) {
    return { label: "Passport", tab: "passport" };
  }
  return { label: "Roadmap", tab: "roadmap" };
}

function SwipePriorityStep({
  item,
  onNavigate,
}: {
  item: { title: string; reason?: string; time?: string; skill?: string };
  onNavigate: (dest: { tab?: string; route?: string }) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const startXRef = useRef<number | null>(null);
  const startYRef = useRef<number | null>(null);
  const draggingHorizontalRef = useRef(false);
  const pointerIdRef = useRef<number | null>(null);

  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [completing, setCompleting] = useState(false);

  const dest = resolvePriorityDestination(item);
  const getThreshold = () => Math.max(76, Math.min(130, (trackRef.current?.offsetWidth ?? 280) * 0.34));
  const triggered = dragX >= getThreshold();

  const triggerOpen = () => {
    const width = trackRef.current?.offsetWidth ?? 300;
    setCompleting(true);
    setDragging(false);
    setDragX(width);
    window.setTimeout(() => {
      onNavigate(dest);
    }, 150);
  };

  const reset = () => {
    setDragging(false);
    setDragX(0);
    startXRef.current = null;
    startYRef.current = null;
    draggingHorizontalRef.current = false;
    pointerIdRef.current = null;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (completing) return;
    if (e.pointerType === "mouse" && e.button !== 0) return;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    draggingHorizontalRef.current = false;
    pointerIdRef.current = e.pointerId;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (completing || startXRef.current === null || startYRef.current === null) return;
    if (pointerIdRef.current !== e.pointerId) return;

    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;

    if (!draggingHorizontalRef.current) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) {
        // Vertical scroll wins — release gesture immediately so scrolling stays smooth
        startXRef.current = null;
        startYRef.current = null;
        return;
      }
      if (dx > 8 && dx > Math.abs(dy)) {
        draggingHorizontalRef.current = true;
        setDragging(true);
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {}
      } else {
        return;
      }
    }

    const maxSlide = (trackRef.current?.offsetWidth ?? 300) * 0.85;
    setDragX(Math.max(0, Math.min(maxSlide, dx)));
  };

  const handlePointerUp = () => {
    if (completing || startXRef.current === null) return;
    const wasTap = !draggingHorizontalRef.current && dragX < 6;
    if (wasTap || dragX >= getThreshold()) {
      triggerOpen();
      return;
    }
    reset();
  };

  const progress = Math.max(0, Math.min(1, dragX / getThreshold()));

  return (
    <div
      ref={trackRef}
      className="relative overflow-hidden rounded-[22px] bg-[#dbeafe]"
    >
      {/* Revealed Soft Sky Action Layer Under the Message */}
      <div
        className="pointer-events-none absolute inset-0 flex items-center justify-between px-4 text-[#0f172a]"
        style={{ opacity: dragX > 4 ? Math.min(1, 0.35 + progress * 0.65) : 0 }}
        aria-hidden="true"
      >
        <span className="inline-flex items-center gap-1.5 text-xs font-bold">
          <ArrowRight size={14} className={triggered ? "translate-x-0.5 transition-transform" : ""} />
          <span>{triggered ? `Open ${dest.label}` : `Swipe to ${dest.label}`}</span>
        </span>
      </div>

      {/* Foreground Frosted Swipeable Message Card */}
      <div
        role="button"
        tabIndex={0}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={reset}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            triggerOpen();
          }
        }}
        style={{
          transform: `translate3d(${dragX}px, 0, 0)`,
          transition: dragging ? "none" : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
          touchAction: "pan-y",
        }}
        className="relative z-10 flex min-w-0 cursor-grab select-none items-center gap-3 rounded-[22px] border border-white/80 bg-white/90 p-3.5 active:cursor-grabbing"
        aria-label={`${item.title}. Swipe right to open ${dest.label}`}
      >
        <span
          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full transition-colors ${
            triggered ? "bg-[#3b5bfd] text-white" : "bg-[#0a0a0c] text-white"
          }`}
        >
          <ArrowRight size={13} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#0f172a] break-words">{item.title}</p>
          <p className="truncate text-[11px] text-[#64748b]">{item.reason}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-0.5">
          {item.time && <span className="text-[10px] font-medium text-[#64748b]">{item.time}</span>}
          <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-[#0f172a]/55">
            Swipe <ChevronRight size={9} />
          </span>
        </div>
      </div>
    </div>
  );
}

function CapsuleMeter({ percent, total = 8, heightClass = "h-8 sm:h-9" }: { percent: number; total?: number; heightClass?: string }) {
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const filled = clamped === 0 ? 0 : Math.max(1, Math.round((clamped / 100) * total));
  return (
    <div className="grid grid-cols-8 gap-1.5 sm:gap-2" aria-label={`${clamped}% meter`}>
      {Array.from({ length: total }).map((_, idx) => (
        <span
          key={idx}
          className={`${heightClass} w-full transition-all duration-300 ${
            idx < filled ? "meter-bar-filled" : "meter-bar-empty"
          }`}
        />
      ))}
    </div>
  );
}

function ConstellationGlow() {
  return (
    <svg
      viewBox="0 0 180 180"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute -right-6 -top-2 h-44 w-44 opacity-90"
    >
      <defs>
        <radialGradient id="bentoEmeraldGlow" cx="55%" cy="45%" r="55%">
          <stop offset="0%" stopColor="#1e8e68" stopOpacity="0.58" />
          <stop offset="55%" stopColor="#124e3b" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#0c0e11" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="105" cy="86" r="78" fill="url(#bentoEmeraldGlow)" />
      <path d="M68 48L108 72L92 118L138 102L146 62" stroke="#ebff85" strokeOpacity="0.4" strokeWidth="1" />
      <path d="M108 72L146 62" stroke="#4ade80" strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="68" cy="48" r="2.5" fill="#ebff85" />
      <circle cx="108" cy="72" r="3" fill="#4ade80" />
      <circle cx="92" cy="118" r="2.2" fill="#ebff85" />
      <circle cx="138" cy="102" r="2.8" fill="#4ade80" />
      <circle cx="146" cy="62" r="2" fill="#ffffff" />
    </svg>
  );
}

function BentoBarChart({
  title,
  legendPrimary,
  legendSecondary,
  chipLabel,
  items,
  emptyText,
}: {
  title: string;
  legendPrimary: string;
  legendSecondary: string;
  chipLabel: string;
  items: { label: string; value: number }[];
  emptyText?: string;
}) {
  const maxVal = Math.max(100, ...items.map((i) => i.value));
  const peakIdx = items.reduce((best, cur, idx, arr) => (cur.value > (arr[best]?.value ?? -1) ? idx : best), 0);
  const peakValue = items[peakIdx]?.value ?? 0;

  return (
    <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-3 min-w-0">
          <div className="flex items-center gap-2 min-w-0">
            <BarChart3 size={16} className="shrink-0 text-[#111315]" />
            <h3 className="font-display text-sm sm:text-base font-semibold text-[#111315] truncate">{title}</h3>
          </div>
          <div className="hidden sm:flex items-center gap-3 text-[11px] font-medium text-[#667085]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#111315] dark:bg-[#ebff85]" />
              {legendPrimary}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-[#dce970]" />
              {legendSecondary}
            </span>
          </div>
        </div>
        <span className="shrink-0 rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-3 py-1 text-[11px] font-medium text-[#344054]">
          {chipLabel}
        </span>
      </div>

      {items.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-dashed border-[#d8dde6] py-10 text-center text-xs text-[#667085]">
          {emptyText || "Connect sources to see live capability trends."}
        </div>
      ) : (
        <div className="mt-6 flex items-end gap-2 sm:gap-3">
          {/* Y Axis */}
          <div className="hidden sm:flex h-40 flex-col justify-between pb-6 pr-1 text-[10px] font-medium text-[#98a2b3]">
            <span>100</span>
            <span>75</span>
            <span>50</span>
            <span>25</span>
          </div>
          {/* Bars */}
          <div className="grid min-w-0 flex-1 items-end gap-2 sm:gap-3" style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
            {items.map((item, idx) => {
              const pct = Math.max(0, Math.min(100, Math.round(item.value)));
              const barPct = pct === 0 ? 10 : Math.max(18, Math.round((pct / maxVal) * 100));
              const isPeak = idx === peakIdx && peakValue > 0;
              return (
                <div key={item.label} className="flex min-w-0 flex-col items-center gap-2">
                  <div className="relative flex h-36 sm:h-40 w-full items-end justify-center">
                    {isPeak && (
                      <span
                        className="absolute -top-6 z-10 whitespace-nowrap rounded-full bg-[#0c0e11] px-2 py-0.5 text-[10px] font-bold text-white shadow-sm dark:bg-[#ebff85] dark:text-[#111315]"
                      >
                        {pct}%
                      </span>
                    )}
                    <div
                      className={`w-full max-w-[26px] sm:max-w-[30px] rounded-t-full transition-all duration-500 ${
                        pct === 0
                          ? "bg-[#e6e9ef] dark:bg-[#232a34]"
                          : isPeak
                          ? "bg-[#111315] dark:bg-[#ebff85]"
                          : "bg-[#1b1f25] dark:bg-[#d6e86b]/85"
                      }`}
                      style={{ height: `${barPct}%` }}
                      title={`${item.label}: ${pct}%`}
                    />
                  </div>
                  <span className="w-full truncate text-center text-[10px] font-medium text-[#667085]">
                    {item.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}

function scoreRing(score: number, label: string, accent = "var(--ring-accent)") {
  return (
    <div className="flex items-center gap-3">
      <div
        className="relative grid h-16 w-16 shrink-0 place-items-center rounded-full transition-transform hover:scale-105"
        style={{
          background: `conic-gradient(${accent} 0deg ${score * 3.6}deg, var(--ring-track) ${score * 3.6}deg 360deg)`,
        }}
      >
        <div className="grid h-12 w-12 place-items-center rounded-full bg-white shadow-inner">
          <span className="font-display text-lg font-semibold text-[#14221f]">{score}</span>
        </div>
      </div>
      <div className="min-w-0">
        <p className="text-xs text-[#7a8983]">{label}</p>
        <p className="mt-0.5 text-xs font-semibold text-[#31574d]">out of 100</p>
      </div>
    </div>
  );
}

function StatusPill({ status }: { status: string }) {
  const map: Record<string, string> = {
    verified: "bg-[#e5f1ec] text-[#176b5a] border border-[#c4ded4]",
    VERIFIED: "bg-[#e5f1ec] text-[#176b5a] border border-[#c4ded4]",
    pending: "bg-[#fff4dc] text-[#8b671f] border border-[#fae2ae]",
    PENDING: "bg-[#fff4dc] text-[#8b671f] border border-[#fae2ae]",
    rejected: "bg-[#fce9e7] text-[#a33f3f] border border-[#f5c6c2]",
    REJECTED: "bg-[#fce9e7] text-[#a33f3f] border border-[#f5c6c2]",
    draft: "bg-[#eef2f0] text-[#64756e] border border-[#d6e0db]",
    DRAFT: "bg-[#eef2f0] text-[#64756e] border border-[#d6e0db]",
  };
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${map[status] ?? map.draft}`}>
      {status.toLowerCase()}
    </span>
  );
}

function Metric({ label, value, note }: { label: string; value: string | number; note: string }) {
  return (
    <div className="min-w-0 border-t border-[#dce7e1] pt-3.5 first:border-t-0 first:pt-0 sm:border-t-0 sm:pt-0 lg:border-l lg:pl-4 lg:first:border-l-0 lg:first:pl-0 transition hover:translate-x-0.5">
      <p className="eyebrow break-words">{label}</p>
      <p className="mt-1.5 sm:mt-2 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#14221f]">{value}</p>
      <p className="mt-1 text-xs text-[#7a8983] break-words">{note}</p>
    </div>
  );
}

export default function Platform({ role }: { role: Role }) {
  const [active, setActive] = useState<string>(() => {
    if (typeof window !== "undefined") {
      const tab = new URLSearchParams(window.location.search).get("tab");
      if (tab && navByRole[role].some((item) => item.id === tab)) {
        return tab;
      }
    }
    return navByRole[role][0].id;
  });
  const [mobileNav, setMobileNav] = useState(false);
  const { user, isAuthenticated, logout } = useAuth();
  const orgRole = role === "college" ? "COLLEGE_ADMIN" : role === "recruiter" ? "RECRUITER" : null;
  const [orgSession, setOrgSession] = useState<OrgSession | null>(() =>
    orgRole ? getOrgSession(orgRole) : null
  );

  useEffect(() => {
    if (!orgRole) {
      setOrgSession(null);
      return;
    }
    const sync = () => setOrgSession(getOrgSession(orgRole));
    sync();
    window.addEventListener("careeros:org-auth-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:org-auth-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [orgRole]);

  const utils = trpc.useUtils();

  const title =
    role === "student"
      ? "Student Workspace"
      : role === "college"
      ? "College Placement Intelligence"
      : "Recruiter Workspace";

  const subtitle =
    role === "student"
      ? "Build an undeniable career signal backed by verified artifacts."
      : role === "college"
      ? "Institutional placement readiness and departmental capability tracking."
      : "Find verified candidate capabilities with deterministic consent controls.";

  const [searchTerm, setSearchTerm] = useState("");
  const displayName =
    role === "student"
      ? user?.fullName || "Student Account"
      : orgSession?.name || (role === "college" ? "College Admin" : "Recruiter");
  const displayEmail =
    role === "student"
      ? user?.email || "Sign in to sync"
      : orgSession?.email || (role === "college" ? "College portal" : "Recruiter portal");
  const displayAvatar = role === "student" ? user?.avatarUrl : null;
  const displayInitial = displayName.charAt(0).toUpperCase();

  return (
    <div className="atmos-bg flex min-h-screen w-full max-w-full overflow-x-clip text-[#0f172a]">
      {/* Mobile Slide-Out Drawer Backdrop */}
      {mobileNav && (
        <div
          className="fixed inset-0 z-40 bg-[#020617]/50 backdrop-blur-[2px] lg:hidden"
          onClick={() => setMobileNav(false)}
          aria-hidden="true"
        />
      )}

      {/* Mobile Frosted Slide-Out Sheet */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] max-w-[82vw] flex-col rounded-r-[32px] border-r border-white/60 bg-white/95 px-5 py-7 text-[#0f172a] shadow-2xl transition-transform duration-200 lg:hidden ${
          mobileNav ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0a0a0c] text-white">
              <Sparkles size={16} />
            </span>
            <span className="font-display text-lg font-semibold tracking-tight text-[#0f172a]">
              Career OS
            </span>
          </Link>
          <button
            className="grid h-9 w-9 place-items-center rounded-full bg-[#f1f5f9] text-[#0f172a]"
            onClick={() => setMobileNav(false)}
            aria-label="Close menu"
          >
            <X size={16} />
          </button>
        </div>

        <nav className="mt-8 space-y-1.5" aria-label="Mobile workspace navigation">
          {navByRole[role].map((item) => {
            const Icon = item.icon;
            const isActive = active === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setActive(item.id);
                  setMobileNav(false);
                }}
                className={`flex w-full items-center gap-3 rounded-full px-4 py-3 text-left text-sm transition ${
                  isActive
                    ? "bg-[#0a0a0c] font-semibold text-white shadow-md"
                    : "text-[#475569] hover:bg-[#f1f5f9] hover:text-[#0f172a]"
                }`}
              >
                <Icon size={17} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
          <Link
            href="/"
            onClick={() => setMobileNav(false)}
            className="flex w-full items-center gap-3 rounded-full px-4 py-3 text-left text-sm text-[#64748b] hover:bg-[#f1f5f9]"
          >
            <Home size={17} />
            <span>Switch Portal</span>
          </Link>
        </nav>

        <div className="mt-auto space-y-3 border-t border-[#e2e8f0] pt-4">
          <div className="flex items-center gap-3">
            {displayAvatar ? (
              <img src={displayAvatar} alt={displayName} className="h-9 w-9 shrink-0 rounded-full object-cover" referrerPolicy="no-referrer" />
            ) : (
              <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0a0a0c] text-xs font-bold text-white">
                {displayInitial}
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-[#0f172a]">{displayName}</p>
              <p className="truncate text-[10px] text-[#64748b]">{displayEmail}</p>
            </div>
          </div>
          {(role === "student" ? isAuthenticated && user : orgSession && orgRole) && (
            <button
              type="button"
              onClick={() => {
                if (role === "student") logout();
                else if (orgRole) clearOrgSession(orgRole);
                setMobileNav(false);
                toast.success("Signed out");
              }}
              className="flex w-full items-center justify-center gap-2 rounded-full bg-[#f1f5f9] py-2.5 text-xs font-semibold text-[#0f172a]"
            >
              <LogOut size={14} />
              <span>Sign out</span>
            </button>
          )}
        </div>
      </aside>

      {/* Desktop Translucent Icon Rail */}
      <aside className="hidden lg:flex w-[80px] shrink-0 flex-col items-center justify-between border-r border-white/25 bg-white/20 py-6 sticky top-0 h-screen">
        <div className="flex flex-col items-center gap-6">
          <Link href="/" title="Career OS Home" aria-label="Career OS Home" className="grid h-10 w-10 place-items-center rounded-full bg-[#0a0a0c] text-white shadow-md">
            <Sparkles size={17} />
          </Link>
          <nav className="flex flex-col items-center gap-2" aria-label="Workspace navigation">
            {navByRole[role].map((item) => {
              const Icon = item.icon;
              const isActive = active === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActive(item.id)}
                  title={item.label}
                  aria-label={item.label}
                  className={`grid h-11 w-11 place-items-center rounded-full transition ${
                    isActive
                      ? "bg-[#0a0a0c] text-white shadow-lg dark:bg-white dark:text-[#0a0a0c]"
                      : "text-white/80 hover:bg-white/20 hover:text-white"
                  }`}
                >
                  <Icon size={18} />
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex flex-col items-center gap-2">
          <Link href="/" title="Portals" aria-label="Portals" className="grid h-10 w-10 place-items-center rounded-full text-white/80 hover:bg-white/20">
            <Home size={17} />
          </Link>
          {(role === "student" ? isAuthenticated && user : orgSession && orgRole) && (
            <button
              type="button"
              onClick={() => {
                if (role === "student") logout();
                else if (orgRole) clearOrgSession(orgRole);
                toast.success("Signed out");
              }}
              title="Sign out"
              aria-label="Sign out"
              className="grid h-10 w-10 place-items-center rounded-full text-white/80 hover:bg-white/20"
            >
              <LogOut size={17} />
            </button>
          )}
        </div>
      </aside>

      {/* Main Serene Atmospheric Content Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-x-hidden">
        {/* Native Single-Row App Bar (only shown on sub-tabs on mobile, hidden on Overview so Today leads cleanly!) */}
        {active !== "overview" && (
          <header
            className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 pb-1 lg:hidden"
            style={{ paddingTop: "calc(var(--safe-top, env(safe-area-inset-top, 0px)) + 14px)" }}
          >
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                className="glass-icon-btn grid h-10 w-10 shrink-0 place-items-center"
                onClick={() => setActive("overview")}
                aria-label="Back to Today"
              >
                <ArrowLeft size={17} />
              </button>
              <p className="truncate font-display text-lg font-medium text-white">
                {navByRole[role].find((n) => n.id === active)?.label ?? title}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <ThemeToggle className="glass-icon-btn h-10 w-10" />
              <button
                type="button"
                className="glass-icon-btn grid h-10 w-10 place-items-center"
                onClick={() => setMobileNav(true)}
                aria-label="Open menu"
              >
                <Menu size={17} />
              </button>
            </div>
          </header>
        )}

        {/* Mobile Overview Minimal Floating Controls (sits flush beside Today, zero wasted top bar!) */}
        {active === "overview" && (
          <div
            className="mx-auto flex w-full max-w-5xl items-center justify-end gap-2 px-5 pb-0 lg:hidden"
            style={{ paddingTop: "calc(var(--safe-top, env(safe-area-inset-top, 0px)) + 8px)" }}
          >
            <ThemeToggle className="glass-icon-btn h-8 w-8" />
            <button
              type="button"
              className="glass-icon-btn grid h-8 w-8 place-items-center"
              onClick={() => setMobileNav(true)}
              aria-label="Open menu"
            >
              <Menu size={15} />
            </button>
          </div>
        )}

        {/* Desktop Minimal Controls */}
        <header className="mx-auto hidden lg:flex w-full max-w-5xl items-center justify-between gap-3 px-7 pt-5 pb-1">
          <div className="min-w-0">
            <p className="truncate font-display text-sm font-semibold text-white">
              {navByRole[role].find((n) => n.id === active)?.label ?? title}
            </p>
            <p className="truncate text-[10px] text-white/75">{displayEmail}</p>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <ThemeToggle className="glass-icon-btn h-10 w-10" />
            <button
              type="button"
              onClick={() => setActive(role === "student" ? "profiles" : role === "college" ? "evidence" : "candidates")}
              className="glass-icon-btn grid h-10 w-10 place-items-center"
              aria-label="Quick settings"
            >
              <Cog size={16} />
            </button>
          </div>
        </header>

        <main
          className="mx-auto min-w-0 w-full max-w-5xl flex-1 overflow-x-hidden px-5 py-2 sm:px-7 sm:py-5"
          style={{ paddingBottom: "calc(var(--safe-bottom, env(safe-area-inset-bottom, 0px)) + 20px)" }}
        >
          {role === "student" && <StudentWorkspace active={active} setActive={setActive} />}
          {role === "college" && (
            orgSession ? (
              <CollegeWorkspace active={active} setActive={setActive} session={orgSession} />
            ) : (
              <OrgAuthGate role="COLLEGE_ADMIN" onAuthenticated={setOrgSession} />
            )
          )}
          {role === "recruiter" && (
            orgSession ? (
              <RecruiterWorkspace active={active} setActive={setActive} session={orgSession} />
            ) : (
              <OrgAuthGate role="RECRUITER" onAuthenticated={setOrgSession} />
            )
          )}
        </main>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT WORKSPACE                                                         */
/* ========================================================================= */
function StudentWorkspace({ active, setActive }: { active: string; setActive: (tab: string) => void }) {
  const { isAuthenticated, user } = useAuth();
  const [, setLocation] = useLocation();
  const dashboardQuery = trpc.student.getDashboardData.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  useEffect(() => {
    const sync = () => {
      if (isAuthenticated) dashboardQuery.refetch();
    };
    window.addEventListener("careeros:registry-change", sync);
    window.addEventListener("careeros:analysis-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:registry-change", sync);
      window.removeEventListener("careeros:analysis-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [isAuthenticated, dashboardQuery]);
  const recalculateMutation = trpc.student.recalculateReadiness.useMutation({
    onSuccess: (res) => {
      toast.success(`Career Readiness Score updated to ${res.breakdown.overallScore}/100`);
      dashboardQuery.refetch();
    },
  });

  if (!isAuthenticated || !user) {
    return (
      <div className="atmos-hero-card mx-auto my-8 max-w-md p-7 text-center animate-in text-[#0f172a]">
        <div className="mx-auto mb-4 grid h-12 w-12 place-items-center rounded-full bg-[#0a0a0c] text-white">
          <LockKeyhole size={21} />
        </div>
        <h2 className="font-display text-2xl font-medium tracking-tight text-[#0f172a]">
          Student Sign In
        </h2>
        <p className="mt-2 text-xs leading-relaxed text-[#475569]">
          Continue with your Google account to view your live readiness score, focus steps, roadmap, and employability passport.
        </p>
        <div className="mt-6 space-y-2.5">
          <GoogleSignInButton label="Continue with Google" fullWidth className="!bg-[#0a0a0c] !text-white !border-[#0a0a0c] py-3" />
          <Link
            href="/"
            className="inline-flex w-full items-center justify-center rounded-full bg-white/80 py-2.5 text-xs font-semibold text-[#0f172a]"
          >
            Back to Portals
          </Link>
        </div>
      </div>
    );
  }

  const data = dashboardQuery.data;
  const profile = data?.profile;
  const score = profile?.employabilityScore ?? 0;

  if (dashboardQuery.isLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="animate-spin text-[#135f52]" size={32} />
      </div>
    );
  }

  if (active === "evidence") return <StudentEvidenceView data={data} refetch={dashboardQuery.refetch} />;
  if (active === "profiles") return <StudentProfilesView />;
  if (active === "privacy") return <StudentPrivacyView />;
  if (active === "roadmap") return <StudentRoadmapView data={data} refetch={dashboardQuery.refetch} />;
  if (active === "passport") return <StudentPassportView data={data} refetch={dashboardQuery.refetch} />;

  const analysis = data?.analysis;
  const checks: any[] = analysis?.checks || [];
  const analyzedCount = analysis?.analyzedCount ?? 0;
  const totalChecks = analysis?.totalChecks ?? 4;
  const overallStatus = analysis?.overallStatus ?? "not_started";
  const priorityActions: any[] = data?.recommendations?.recommendedActions || [];
  const approvalStatus: string = data?.approvalStatus || "PENDING";

  const firstName = profile?.name ? profile.name.split(" ")[0] : null;
  const profileCompletion = profile?.profileCompletion ?? 0;
  const placementReadiness = profile?.placementReadiness ?? 0;
  const techScore = data?.assessment?.technicalScore ?? 0;
  const evidScore = data?.assessment?.evidenceStrengthScore ?? 0;
  const impactScore = data?.assessment?.problemSolvingScore ?? 0;
  const idScore = data?.assessment?.academicScore ?? 0;
  const todayLabel = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  const capabilityBars = [
    { label: "Tech", value: techScore },
    { label: "Evid.", value: evidScore },
    { label: "Impact", value: impactScore },
    { label: "ID", value: idScore },
    { label: "Fit", value: placementReadiness },
    { label: "Sync", value: profileCompletion },
    { label: "Score", value: score },
  ];
  const dotMatrixValues = [techScore, evidScore, impactScore, idScore, placementReadiness, profileCompletion, score, evidScore, techScore];

  const verifiedCount = profile?.verifiedEvidence ?? 0;
  const totalCount = profile?.totalEvidence ?? 0;
  const pipelineRows = [
    {
      name: "Technical",
      cls: "pastel-lavender",
      cells: [
        { k: "Score", v: `${techScore}%` },
        { k: "Fit", v: `${placementReadiness}%` },
        { k: "Target", v: "80%" },
      ],
    },
    {
      name: "Evidence",
      cls: "pastel-sky",
      cells: [
        { k: "Strength", v: `${evidScore}%` },
        { k: "Verified", v: `${verifiedCount}` },
        { k: "Total", v: `${totalCount}` },
      ],
    },
    {
      name: "Impact",
      cls: "pastel-pink",
      cells: [
        { k: "Signal", v: `${impactScore}%` },
        { k: "Linked", v: `${analyzedCount}/${totalChecks}` },
        { k: "Sync", v: `${profileCompletion}%` },
      ],
    },
    {
      name: "Identity",
      cls: "pastel-mint",
      cells: [
        { k: "Match", v: `${idScore}%` },
        { k: "Status", v: approvalStatus === "APPROVED" ? "Live" : approvalStatus === "REJECTED" ? "Denied" : "Pending" },
        { k: "Overall", v: `${score}%` },
      ],
    },
  ];
  const platformInsights = [
    { name: "GitHub", pct: techScore, icon: Github, tab: "profiles" },
    { name: "LinkedIn", pct: checks.find((c) => c.id === "linkedin")?.status === "analyzed" ? 100 : 12, icon: ShieldCheck, tab: "profiles" },
    { name: "Evidence", pct: evidScore, icon: FileCheck2, tab: "evidence" },
    { name: "Identity", pct: idScore, icon: GraduationCap, tab: "passport" },
  ];

  const dateShort = new Date().toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
  const primaryAction = priorityActions[0] || null;
  const secondaryActions = priorityActions.slice(1);
  const primaryDest = primaryAction ? resolvePriorityDestination(primaryAction) : { label: "Profiles", tab: "profiles" };

  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl lg:max-w-4xl animate-in space-y-4 pb-6">
      {/* Atmospheric "Today" Greeting + Circular Progress Ring */}
      <div className="flex items-center justify-between gap-4 px-1 pt-1">
        <div className="min-w-0">
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
            Today
          </h2>
          <p className="mt-0.5 text-sm font-normal text-white/75">
            {dateShort}
          </p>
        </div>
        <AtmosProgressRing percent={score} label="Overall progress" />
      </div>

      {/* Frosted Overall Progress Strip */}
      <div className="glass-strip flex items-center justify-between gap-3 px-4 py-3 text-xs">
        <div className="flex items-center gap-2.5 text-[#0f172a] dark:text-white">
          <span className="h-3.5 w-3.5 rounded-full border-2 border-current border-t-transparent" />
          <span className="font-medium">Overall progress</span>
        </div>
        <span className="font-display text-xs font-bold text-[#0f172a] dark:text-white">
          {score}% · {analyzedCount}/{totalChecks}
        </span>
      </div>

      {/* HERO FROSTED FOCUS CARD (exact centerpiece of reference) */}
      <section className="atmos-hero-card relative overflow-hidden p-6 sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs font-medium text-[#64748b]">Today&apos;s focus</span>
          {user?.avatarUrl ? (
            <img
              src={user.avatarUrl}
              alt={user.fullName}
              className="h-9 w-9 rounded-full object-cover ring-2 ring-white shadow-sm"
              referrerPolicy="no-referrer"
            />
          ) : (
            <span className="grid h-9 w-9 place-items-center rounded-full bg-[#0a0a0c] text-xs font-bold text-white">
              {firstName ? firstName.charAt(0).toUpperCase() : "C"}
            </span>
          )}
        </div>

        <h3 className="font-display mt-5 text-[1.75rem] sm:text-3xl font-medium leading-[1.15] tracking-[-0.025em] text-[#0f172a] break-words">
          {primaryAction ? primaryAction.title : "All Career Sources Verified"}
        </h3>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#475569] break-words">
          {primaryAction
            ? primaryAction.reason
            : "Your Google, GitHub, LinkedIn, and evidence records are synced. Run a fresh AI scan anytime to update your readiness."}
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (primaryAction) {
                if (primaryDest.route) setLocation(primaryDest.route);
                else if (primaryDest.tab) setActive(primaryDest.tab);
              } else {
                recalculateMutation.mutate();
              }
            }}
            disabled={recalculateMutation.isPending}
            className="hero-cta-pill inline-flex w-full sm:w-auto items-center justify-center gap-2.5 px-6 py-3.5 text-sm font-medium"
          >
            <span className="grid h-5 w-5 place-items-center rounded-full bg-white text-[#0a0a0c]">
              {recalculateMutation.isPending ? (
                <Loader2 size={11} className="animate-spin" />
              ) : (
                <Play size={10} className="fill-current ml-0.5" />
              )}
            </span>
            <span>{primaryAction ? `Start step · ${primaryAction.time || "1 min"}` : "Run AI Analysis"}</span>
          </button>

          {!primaryAction && (
            <span className="text-xs font-medium text-[#64748b]">
              {approvalStatus === "APPROVED" ? "Approved by college" : "Pending review"}
            </span>
          )}
        </div>
      </section>

      {/* "Next Up" Swipeable Priority Steps */}
      <div className="space-y-2.5 pt-1">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-semibold text-[#475569]">Next Up</span>
          <span className="text-[11px] font-medium text-[#64748b]">Swipe right to open</span>
        </div>
        {secondaryActions.length > 0 ? (
          <div className="space-y-2">
            {secondaryActions.slice(0, 3).map((item: any) => (
              <SwipePriorityStep
                key={item.title}
                item={item}
                onNavigate={(dest) => {
                  if (dest.route) setLocation(dest.route);
                  else if (dest.tab) setActive(dest.tab);
                }}
              />
            ))}
          </div>
        ) : primaryAction ? (
          <SwipePriorityStep
            item={primaryAction}
            onNavigate={(dest) => {
              if (dest.route) setLocation(dest.route);
              else if (dest.tab) setActive(dest.tab);
            }}
          />
        ) : (
          <div className="glass-card px-4 py-3 text-xs text-[#475569]">
            All priority steps complete — keep adding verified evidence.
          </div>
        )}
      </div>

      {/* Signature "This week" 7-Day Elevated Pill Strip */}
      <div className="pt-2">
        <ThisWeekStrip />
      </div>

      {/* Compact Signals & Evidence Row */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 pt-1">
        <section className="glass-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#0f172a]/8">
            <span className="text-xs font-semibold text-[#0f172a]">Signal Pillars</span>
            <Link href="/student/profile-data" className="text-[11px] font-semibold text-[#334155] hover:underline">
              Matrix ↗
            </Link>
          </div>
          <div className="mt-3.5 grid grid-cols-2 gap-3 text-xs">
            {[
              ["Technical", techScore],
              ["Evidence", evidScore],
              ["Impact", impactScore],
              ["Identity", idScore],
            ].map(([lbl, val]) => (
              <div key={lbl as string}>
                <div className="mb-1 flex justify-between">
                  <span className="text-[#475569]">{lbl}</span>
                  <span className="font-display font-bold text-[#0f172a]">{val}%</span>
                </div>
                <div className="data-bar">
                  <span style={{ width: `${val}%` }} />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="glass-card p-5">
          <div className="flex items-center justify-between pb-3 border-b border-[#0f172a]/8">
            <span className="text-xs font-semibold text-[#0f172a]">Recent Evidence</span>
            <button type="button" onClick={() => setActive("evidence")} className="text-[11px] font-semibold text-[#334155] hover:underline">
              All ({totalCount})
            </button>
          </div>
          {data?.evidence && data.evidence.length > 0 ? (
            <div className="mt-2 divide-y divide-[#0f172a]/6">
              {data.evidence.slice(0, 3).map((item: any) => (
                <div key={item.id} className="flex items-center justify-between gap-2 py-2.5 first:pt-1">
                  <p className="min-w-0 truncate text-xs font-medium text-[#0f172a]">{item.title}</p>
                  <span className="shrink-0">
                    <StatusPill status={item.verificationStatus} />
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-5 text-center text-xs text-[#64748b]">
              No evidence yet. Tap Evidence to add your first artifact.
            </p>
          )}
        </section>
      </div>

      {/* Signature Centered Floating Prompt Pill ("I want to become...") */}
      <div className="flex justify-center pt-2">
        <button
          type="button"
          onClick={() => setActive("roadmap")}
          className="floating-prompt-pill inline-flex items-center gap-2 px-6 py-3 text-xs font-medium transition hover:scale-[1.02]"
        >
          <Sparkles size={13} className="text-[#3b5bfd]" />
          <span>{profile?.targetRole ? `I want to become · ${profile.targetRole}` : "I want to become..."}</span>
        </button>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT EVIDENCE LIBRARY & OCR UPLOAD                                     */
/* ========================================================================= */
function StudentEvidenceView({ data, refetch }: { data: any; refetch: () => void }) {
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [source, setSource] = useState("Manual upload");
  const [sourceUrl, setSourceUrl] = useState("");
  const [description, setDescription] = useState("");
  const [type, setType] = useState<"PROJECT" | "CERTIFICATE" | "INTERNSHIP" | "ACHIEVEMENT">("PROJECT");

  // OCR Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [ocrModalOpen, setOcrModalOpen] = useState(false);
  const [extractedSkills, setExtractedSkills] = useState<string[]>([]);
  const [selectedSkills, setSelectedSkills] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const addEvidenceMutation = trpc.student.addEvidence.useMutation({
    onSuccess: () => {
      toast.success("Evidence saved successfully as pending review");
      setAddModalOpen(false);
      refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const uploadDocMutation = trpc.documents.upload.useMutation({
    onSuccess: (res) => {
      setIsUploading(false);
      const detected = res.ocr?.structuredFields?.detectedSkills || [];
      if (detected.length > 0) {
        setExtractedSkills(detected);
        setSelectedSkills(detected);
        setOcrModalOpen(true);
      } else {
        toast.success("Document uploaded and stored successfully.");
      }
      refetch();
    },
    onError: (err) => {
      setIsUploading(false);
      toast.error(err.message || "Failed to process document");
    },
  });

  const confirmSkillsMutation = trpc.student.confirmExtractedSkills.useMutation({
    onSuccess: (res) => {
      toast.success(`${res.count} skills confirmed and added to your profile.`);
      setOcrModalOpen(false);
      refetch();
    },
  });

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    toast.info("Uploading document to PaddleOCR pipeline...");

    const reader = new FileReader();
    reader.onload = () => {
      const base64 = reader.result as string;
      uploadDocMutation.mutate({
        fileName: file.name,
        mimeType: file.type || "application/pdf",
        fileBase64: base64,
        documentType: file.name.toLowerCase().includes("resume") ? "RESUME" : "CERTIFICATE",
      });
    };
    reader.readAsDataURL(file);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    addEvidenceMutation.mutate({
      title,
      type,
      source,
      sourceUrl,
      description,
    });
  };

  const evidenceList = data?.evidence || [];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Evidence</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {evidenceList.length} claims
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Back every skill with a verified project, certificate, or OCR document.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setAddModalOpen(true)}
            className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
          >
            <Plus size={14} /> Add Claim
          </button>
          <label className="inline-flex flex-1 sm:flex-none cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#e6e9ef] bg-white px-4 py-2.5 text-xs font-semibold text-[#111315] transition hover:border-[#cfd5de]">
            {isUploading ? <Loader2 className="animate-spin" size={14} /> : <Upload size={14} />}
            Upload OCR
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.png,.jpg,.jpeg,.txt"
              className="hidden"
              onChange={handleFileUpload}
              disabled={isUploading}
            />
          </label>
        </div>
      </div>

      {/* Evidence Bento List */}
      <div className="bento-card overflow-hidden">
        <div className="hidden grid-cols-[1.5fr_.8fr_.8fr_1fr_auto] gap-4 border-b border-[#eceef2] bg-[#f8f9fb] px-5 py-3 text-[10px] font-bold uppercase tracking-[.14em] text-[#667085] md:grid">
          <span>Evidence Title</span>
          <span>Source</span>
          <span>Type</span>
          <span>Demonstrated Skills</span>
          <span>Status</span>
        </div>
        {evidenceList.length > 0 ? (
          evidenceList.map((item: any) => (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 border-b border-[#eceef2] px-4 sm:px-5 py-4 last:border-0 md:grid-cols-[1.5fr_.8fr_.8fr_1fr_auto] md:items-center md:gap-4"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                  {item.source === "GitHub" ? <Github size={16} /> : <FileCheck2 size={16} />}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111315] break-words">{item.title}</p>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#344054] hover:underline"
                    >
                      View source <ArrowUpRight size={11} />
                    </a>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#667085] md:block">
                <span className="rounded-full bg-[#f5f6f8] px-2.5 py-0.5 text-[11px] font-medium text-[#344054] md:bg-transparent md:p-0">
                  {item.source}
                </span>
                <span className="rounded-full bg-[#f5f6f8] px-2.5 py-0.5 text-[11px] font-medium text-[#344054] md:hidden">
                  {item.type}
                </span>
              </div>
              <div className="hidden text-xs text-[#667085] md:block">{item.type}</div>
              <div className="flex flex-wrap gap-1.5">
                {item.skills && item.skills.length > 0 ? (
                  item.skills.map((s: string) => (
                    <span key={s} className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-2.5 py-0.5 text-[11px] font-medium text-[#344054]">
                      {s}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#98a2b3]">General claim</span>
                )}
              </div>
              <div>
                <StatusPill status={item.verificationStatus} />
              </div>
            </div>
          ))
        ) : (
          <div className="p-10 sm:p-12 text-center">
            <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
              <FileCheck2 size={22} />
            </span>
            <p className="text-sm font-semibold text-[#111315]">No evidence added yet</p>
            <p className="mt-1 text-xs text-[#667085]">
              Upload a certificate or add a project claim above to boost your readiness score.
            </p>
          </div>
        )}
      </div>

      {/* Add Evidence Dialog */}
      <Dialog open={addModalOpen} onOpenChange={setAddModalOpen}>
        <DialogContent className="sm:max-w-md bg-white">
          <DialogHeader>
            <DialogTitle>Add Evidence Record</DialogTitle>
            <DialogDescription>Submit an artifact or project for institutional review.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddSubmit} className="space-y-4">
            <div className="space-y-1">
              <Label className="text-xs">Title</Label>
              <Input
                required
                placeholder="e.g. Distributed Task Queue"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-xs">Type</Label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as any)}
                  className="w-full rounded-md border border-[#cbdad3] p-2 text-xs"
                >
                  <option value="PROJECT">Project</option>
                  <option value="CERTIFICATE">Certificate</option>
                  <option value="INTERNSHIP">Internship</option>
                  <option value="ACHIEVEMENT">Achievement</option>
                </select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Source</Label>
                <Input
                  required
                  placeholder="GitHub, Coursera, etc."
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Source URL (Optional)</Label>
              <Input
                placeholder="https://github.com/username/repo"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Description</Label>
              <textarea
                className="w-full rounded-md border border-[#cbdad3] p-2 text-xs"
                rows={3}
                placeholder="Summarize engineering decisions, technologies used, and outcomes."
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <Button
              type="submit"
              disabled={addEvidenceMutation.isPending}
              className="w-full rounded-full bg-[#0c0e11] font-semibold text-white hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
            >
              Save Evidence Record
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* OCR Skills Confirmation Dialog */}
      <Dialog open={ocrModalOpen} onOpenChange={setOcrModalOpen}>
        <DialogContent className="sm:max-w-lg bg-white">
          <DialogHeader>
            <DialogTitle>PaddleOCR Detected Skills</DialogTitle>
            <DialogDescription>
              Review the skills detected from your document. Confirm to add them as verified capabilities.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div className="flex flex-wrap gap-2">
              {extractedSkills.map((sk) => {
                const isSelected = selectedSkills.includes(sk);
                return (
                  <button
                    key={sk}
                    type="button"
                    onClick={() => {
                      setSelectedSkills((prev) =>
                        isSelected ? prev.filter((s) => s !== sk) : [...prev, sk]
                      );
                    }}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                      isSelected
                        ? "bento-pill-active"
                        : "bento-pill"
                    }`}
                  >
                    {sk} {isSelected ? "✓" : "+"}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" className="rounded-full" onClick={() => setOcrModalOpen(false)}>
                Dismiss
              </Button>
              <Button
                onClick={() => confirmSkillsMutation.mutate({ skills: selectedSkills })}
                disabled={confirmSkillsMutation.isPending || selectedSkills.length === 0}
                className="rounded-full bg-[#0c0e11] font-semibold text-white dark:bg-[#ebff85] dark:text-[#111315]"
              >
                Confirm {selectedSkills.length} Skills
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT ROADMAP VIEW                                                      */
/* ========================================================================= */
function StudentRoadmapView({ data, refetch }: { data: any; refetch: () => void }) {
  const [freshRec, setFreshRec] = useState<{
    recommendedRoles: string[];
    primaryRoleFitScore: number;
    skillGaps: string[];
    improvementActions: { title: string; skill?: string; time?: string; reason?: string }[];
    learningPriorities: string[];
    readinessSummary: string;
  } | null>(null);

  const generateRecsMutation = trpc.ai.generateRecommendations.useMutation({
    onSuccess: (result) => {
      if (result.success && result.data) {
        setFreshRec(result.data);
        toast.success("Career recommendations generated.");
        refetch();
      } else {
        toast.error(result.error || "AI service is not configured yet.");
      }
    },
    onError: (err) => toast.error(err.message || "Failed to generate recommendations"),
  });

  const savedRec = data?.recommendations;
  const tasks = freshRec?.improvementActions ?? savedRec?.recommendedActions ?? [];
  const skillGaps = freshRec?.skillGaps ?? savedRec?.missingSkills ?? [];
  const readinessSummary = freshRec?.readinessSummary ?? savedRec?.reasoning ?? null;
  const primaryRoleFitScore = freshRec?.primaryRoleFitScore ?? savedRec?.matchScore ?? null;
  const learningPriorities = freshRec?.learningPriorities ?? [];
  const recommendedRoles = freshRec?.recommendedRoles ?? [];

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Career</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              <Sparkles size={13} /> Roadmap
            </span>
          </h2>
          <p className="mt-1.5 max-w-2xl text-xs text-[#667085]">
            Targeted, evidence-generating actions prioritized by your target role requirements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => generateRecsMutation.mutate({})}
          disabled={generateRecsMutation.isPending}
          className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
        >
          {generateRecsMutation.isPending ? (
            <Loader2 className="animate-spin" size={14} />
          ) : (
            <Sparkles size={14} />
          )}
          {freshRec || savedRec ? "Refresh with AI" : "Generate Roadmap"}
        </button>
      </div>

      {readinessSummary && (
        <div className="bento-card-lime p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#111315]/70">
              AI Readiness Summary
            </span>
            {primaryRoleFitScore !== null && (
              <span className="rounded-full bg-[#111315] px-3 py-0.5 text-[11px] font-semibold text-[#ebff85]">
                {primaryRoleFitScore}% role fit
              </span>
            )}
          </div>
          <p className="mt-2.5 text-sm leading-6 text-[#111315]">{readinessSummary}</p>
          {recommendedRoles.length > 0 && (
            <div className="mt-3.5 flex flex-wrap gap-1.5">
              {recommendedRoles.map((role: string) => (
                <span key={role} className="rounded-full bg-black/10 px-3 py-1 text-[11px] font-semibold text-[#111315]">
                  {role}
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,.8fr)]">
        <section className="bento-card min-w-0 w-full overflow-hidden p-4 sm:p-6">
          <div className="flex items-center justify-between gap-2 border-b border-[#eceef2] pb-3">
            <h3 className="font-display text-base font-semibold text-[#111315]">
              Recommended Actions
            </h3>
            <span className="rounded-full bg-[#f5f6f8] px-2.5 py-0.5 text-[11px] font-semibold text-[#344054]">
              {tasks.length} steps
            </span>
          </div>
          <div className="divide-y divide-[#eceef2]">
            {tasks.length > 0 ? tasks.map((task: { title: string; skill?: string; time?: string; reason?: string }) => (
              <div key={task.title} className="flex min-w-0 items-start gap-3 py-4">
                <div className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#0c0e11] text-[#ebff85]">
                  <Check size={13} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-semibold text-[#111315] break-words">{task.title}</p>
                    {task.skill && (
                      <span className="rounded-full bg-[#ebff85] px-2.5 py-0.5 text-[10px] font-semibold text-[#111315]">
                        {task.skill}
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-[#667085] break-words">{task.reason}</p>
                  {task.time && (
                    <p className="mt-1.5 text-[11px] font-semibold text-[#344054]">Est. effort: {task.time}</p>
                  )}
                </div>
              </div>
            )) : <p className="py-8 text-center text-xs text-[#667085]">No recommendations yet — tap &quot;Generate Roadmap&quot; above.</p>}
          </div>
        </section>

        <aside className="min-w-0 space-y-4">
          <div className="bento-card-obsidian relative overflow-hidden p-5">
            <ConstellationGlow />
            <div className="relative z-10">
              <p className="text-[11px] font-semibold text-[#ebff85]">Career OS Principle</p>
              <h3 className="mt-1.5 font-display text-lg font-semibold text-white">Activity vs. Evidence</h3>
              <p className="mt-2 text-xs leading-relaxed text-white/70">
                A roadmap step counts when it produces an inspectable artifact a reviewer or recruiter can verify.
              </p>
            </div>
          </div>

          {skillGaps.length > 0 && (
            <div className="bento-card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#667085]">Skill Gaps</p>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {skillGaps.map((skill: string) => (
                  <span key={skill} className="rounded-full border border-[#e6e9ef] bg-[#f5f6f8] px-3 py-1 text-[11px] font-semibold text-[#111315]">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          )}

          {learningPriorities.length > 0 && (
            <div className="bento-card p-5">
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#667085]">Learning Priorities</p>
              <ul className="mt-3 space-y-2 text-xs text-[#344054]">
                {learningPriorities.map((item: string) => (
                  <li key={item} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#111315] dark:bg-[#ebff85]" />
                    <span className="break-words">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* STUDENT PASSPORT VIEW                                                     */
/* ========================================================================= */
function StudentPassportView({ data, refetch }: { data: any; refetch: () => void }) {
  const profile = data?.profile;
  const isConsented = profile?.recruiterVisibility === "CONSENTED" || profile?.recruiterVisibility === "PUBLIC";

  const consentMutation = trpc.student.updateConsent.useMutation({
    onSuccess: (res) => {
      toast.success(
        res.recruiterVisibility === "CONSENTED"
          ? "Recruiter sharing enabled with privacy safeguards"
          : "Profile hidden from recruiter candidate searches"
      );
      refetch();
    },
  });

  return (
    <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div className="min-w-0">
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Employability</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              <ShieldCheck size={13} /> Passport
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            A verified passport of demonstrated capabilities. Private academic details stay confidential.
          </p>
        </div>
        <button
          type="button"
          onClick={() => toast.success("Employability Passport exported as PDF")}
          className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
        >
          <Download size={14} /> Export Passport
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,.75fr)]">
        <section className="bento-card min-w-0 w-full overflow-hidden">
          <div className="bento-card-obsidian relative overflow-hidden rounded-b-none border-0 p-5 sm:p-7">
            <ConstellationGlow />
            <div className="relative z-10 flex items-start justify-between gap-3">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ebff85]/15 px-2.5 py-0.5 text-[10px] font-semibold text-[#ebff85]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#ebff85]" /> Verified Passport
                </span>
                <h3 className="mt-2.5 font-display text-xl sm:text-2xl font-bold text-white break-words">
                  {profile?.name || "Career OS Student"}
                </h3>
                <p className="mt-1 text-xs text-white/65 break-words">
                  {profile?.targetRole || "Connect profiles to detect role"}
                  {profile?.graduationYear ? ` · Class of ${profile.graduationYear}` : ""}
                </p>
              </div>
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-[#ebff85] text-[#111315]">
                <ShieldCheck size={22} />
              </span>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 sm:gap-4 p-4 sm:p-6 border-b border-[#eceef2]">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Readiness</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#111315]">
                {profile?.employabilityScore ?? 0}%
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Evidence</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#111315]">
                {profile?.verifiedEvidence ?? 0}
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Role Fit</p>
              <p className="mt-1 font-display text-xl sm:text-2xl font-semibold text-[#111315]">
                {profile?.placementReadiness ?? 0}%
              </p>
            </div>
          </div>

          <div className="p-4 sm:p-6 space-y-5">
            <div>
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-[#667085]">Readiness Meter</p>
              <CapsuleMeter percent={profile?.employabilityScore ?? 0} heightClass="h-6 sm:h-7" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Verified Capabilities</p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {data?.skills && data.skills.length > 0 ? (
                  data.skills.map((s: any) => (
                    <span
                      key={s.id}
                      className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-3 py-1 text-xs font-medium text-[#111315]"
                    >
                      {s.skillName}
                    </span>
                  ))
                ) : (
                  <span className="text-xs text-[#667085]">No verified skills confirmed yet.</span>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Consent Settings Aside */}
        <aside className="min-w-0 space-y-4">
          <section className="bento-card-lime p-5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#111315]/70">Recruiter Discovery</p>
                <h3 className="mt-1 font-display text-lg font-bold text-[#111315]">Consent Toggle</h3>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isConsented}
                onClick={() => consentMutation.mutate({ consent: !isConsented })}
                disabled={consentMutation.isPending}
                className={`relative h-7 w-12 shrink-0 rounded-full transition ${
                  isConsented ? "bg-[#0c0e11]" : "bg-black/20"
                }`}
              >
                <span
                  className={`absolute top-1 h-5 w-5 rounded-full bg-white transition ${
                    isConsented ? "left-6" : "left-1"
                  }`}
                />
              </button>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#111315]/80">
              {isConsented
                ? "Your verified capabilities can be discovered by partner recruiters once approved by your college."
                : "Your profile is hidden from all external recruiter searches."}
            </p>
          </section>
        </aside>
      </div>
    </div>
  );
}

/* ========================================================================= */
/* COLLEGE WORKSPACE                                                         */
/* ========================================================================= */
function CollegeWorkspace({ active, setActive, session }: { active: string; setActive: (tab: string) => void; session: OrgSession }) {
  const overviewQuery = trpc.college.getOverview.useQuery();
  const pendingQuery = trpc.college.getPendingEvidence.useQuery();
  const studentsQuery = trpc.college.getStudents.useQuery();
  const heatmapQuery = trpc.college.getSkillHeatmap.useQuery();

  const reviewMutation = trpc.college.reviewEvidence.useMutation({
    onSuccess: (_res, vars: any) => {
      toast.success(
        vars?.decision === "VERIFIED"
          ? "Student approved — now visible in Recruiter Workspace!"
          : "Student marked as rejected — hidden from Recruiter Workspace."
      );
      pendingQuery.refetch();
      studentsQuery.refetch();
      overviewQuery.refetch();
      heatmapQuery.refetch();
    },
  });

  useEffect(() => {
    const sync = () => {
      pendingQuery.refetch();
      studentsQuery.refetch();
      overviewQuery.refetch();
      heatmapQuery.refetch();
    };
    window.addEventListener("careeros:registry-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:registry-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [pendingQuery, studentsQuery, overviewQuery, heatmapQuery]);

  const overview = overviewQuery.data;

  if (active === "evidence") {
    const pendingList = pendingQuery.data || [];
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Review</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {pendingList.length} pending
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Approve student profiles to unlock visibility inside Recruiter Workspace.
          </p>
        </div>

        <div className="bento-card overflow-hidden">
          {pendingList.length > 0 ? (
            pendingList.map((item: any) => (
              <div
                key={item.id}
                className="flex min-w-0 flex-col gap-4 border-b border-[#eceef2] p-4 sm:p-5 last:border-0 md:flex-row md:items-center"
              >
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                  <FileCheck2 size={17} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[#111315] break-words">{item.title}</p>
                  <p className="mt-0.5 text-xs text-[#667085] break-words">
                    {item.studentName} ({item.studentEmail}) · {item.department} · {item.source}
                  </p>
                  {item.sourceUrl && (
                    <a
                      href={item.sourceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-[#111315] hover:underline"
                    >
                      Inspect Source <ArrowUpRight size={11} />
                    </a>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ evidenceId: item.id, decision: "VERIFIED" })}
                    disabled={reviewMutation.isPending}
                    className="rounded-full bg-[#0c0e11] px-4 py-2 text-xs font-semibold text-white transition hover:opacity-90 disabled:opacity-60 dark:bg-[#ebff85] dark:text-[#111315]"
                  >
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => reviewMutation.mutate({ evidenceId: item.id, decision: "REJECTED" })}
                    disabled={reviewMutation.isPending}
                    className="rounded-full border border-[#f5c6c2] bg-white px-4 py-2 text-xs font-semibold text-[#b42318] transition hover:bg-[#fef3f2] disabled:opacity-60"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 sm:p-12 text-center">
              <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <CheckCircle2 size={22} />
              </span>
              <p className="text-sm font-semibold text-[#111315]">Queue is all caught up</p>
              <p className="mt-1 text-xs text-[#667085]">No student submissions currently pending review.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "heatmap") {
    const heatmap = heatmapQuery.data || [];
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Skill</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              Heatmap
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Aggregated proficiency across registered departments from verified student artifacts.
          </p>
        </div>

        <div className="bento-card min-w-0 overflow-hidden p-4 sm:p-6">
          {heatmap.length > 0 ? (
            <div className="space-y-5">
              {heatmap.map((row) => (
                <div key={row.department} className="border-b border-[#eceef2] pb-5 last:border-0 last:pb-0">
                  <p className="text-sm font-semibold text-[#111315] break-words">{row.department}</p>
                  <div className="mt-3 grid grid-cols-2 gap-2 sm:gap-3 sm:grid-cols-6">
                    {row.skills.map((sk) => (
                      <div
                        key={sk.skill}
                        className={`rounded-2xl p-3 text-center border ${
                          sk.percentage >= 70
                            ? "bg-[#ebff85] border-black/5 text-[#111315]"
                            : sk.percentage >= 40
                            ? "bg-[#0c0e11] border-transparent text-white"
                            : "bg-[#f5f6f8] border-[#e6e9ef] text-[#344054]"
                        }`}
                      >
                        <p className="text-[11px] font-semibold truncate">{sk.skill}</p>
                        <p className="font-display mt-0.5 text-base font-bold">{sk.percentage}%</p>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-10 text-center text-xs text-[#667085]">
              No student capability data registered yet.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "roster") {
    const students = studentsQuery.data || [];
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Registered</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {students.length} students
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">Students currently enrolled under your institution.</p>
        </div>

        <div className="bento-card overflow-hidden">
          <div className="hidden grid-cols-[1.4fr_.8fr_.7fr_.8fr_auto] gap-4 border-b border-[#eceef2] bg-[#f8f9fb] px-5 py-3 text-[10px] font-bold uppercase tracking-[.14em] text-[#667085] md:grid">
            <span>Student</span>
            <span>Connected Sources</span>
            <span>Readiness</span>
            <span>Approval</span>
            <span>Action</span>
          </div>
          {students.length > 0 ? (
            students.map((s: any) => (
              <div
                key={s.id}
                className="grid grid-cols-1 gap-3 border-b border-[#eceef2] px-4 sm:px-5 py-4 last:border-0 md:grid-cols-[1.4fr_.8fr_.7fr_.8fr_auto] md:items-center"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {s.avatarUrl ? (
                    <img
                      src={s.avatarUrl}
                      alt={s.name}
                      className="h-9 w-9 shrink-0 rounded-full object-cover border border-[#e6e9ef]"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[#0c0e11] text-xs font-bold text-[#ebff85]">
                      {(s.name || "S").charAt(0).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-[#111315]">{s.name}</p>
                    <p className="truncate text-xs text-[#667085]">{s.email}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1">
                  <span className="rounded-full bg-[#f5f6f8] border border-[#e6e9ef] px-2.5 py-0.5 text-[10px] font-semibold text-[#111315]">
                    Google
                  </span>
                  {s.githubUsername && (
                    <span className="rounded-full bg-[#0c0e11] px-2.5 py-0.5 text-[10px] font-semibold text-white">
                      GitHub
                    </span>
                  )}
                  {s.linkedinConnected && (
                    <span className="rounded-full bg-[#e8f1f8] px-2.5 py-0.5 text-[10px] font-semibold text-[#0a66c2]">
                      LinkedIn
                    </span>
                  )}
                </div>
                <div className="font-display font-bold text-[#111315] text-sm">
                  {s.readinessScore || 0}%
                </div>
                <div>
                  <StatusPill
                    status={
                      s.approvalStatus === "APPROVED"
                        ? "VERIFIED"
                        : s.approvalStatus === "REJECTED"
                        ? "REJECTED"
                        : "PENDING"
                    }
                  />
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {s.approvalStatus !== "APPROVED" && (
                    <button
                      type="button"
                      onClick={() => reviewMutation.mutate({ evidenceId: s.id, decision: "VERIFIED" })}
                      disabled={reviewMutation.isPending}
                      className="rounded-full bg-[#0c0e11] px-3 py-1.5 text-[11px] font-semibold text-white hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
                    >
                      Approve
                    </button>
                  )}
                  {s.approvalStatus !== "REJECTED" && (
                    <button
                      type="button"
                      onClick={() => reviewMutation.mutate({ evidenceId: s.id, decision: "REJECTED" })}
                      disabled={reviewMutation.isPending}
                      className="rounded-full border border-[#f5c6c2] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#b42318] hover:bg-[#fef3f2]"
                    >
                      Reject
                    </button>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-10 text-center text-xs text-[#667085]">No students currently registered.</div>
          )}
        </div>
      </div>
    );
  }

  // Overview Tab
  const readyPct = overview?.metrics?.placementReadyPercent ?? 0;
  const verifiedPct = overview?.metrics?.evidenceVerifiedPercent ?? 0;
  const pendingCount = overview?.metrics?.pendingEvidenceCount ?? 0;
  const deptBars = (overview?.departmentStats || []).map((d) => ({
    label: d.department.split(" ")[0],
    value: d.avgReadiness,
  }));

  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl lg:max-w-4xl animate-in space-y-4 pb-6">
      <div className="flex items-center justify-between gap-4 px-1 pt-1">
        <div className="min-w-0">
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
            Campus
          </h2>
          <p className="mt-0.5 truncate text-sm text-white/75">
            {session.organization || overview?.collegeName || "Institution Intelligence"}
          </p>
        </div>
        <AtmosProgressRing percent={readyPct} label="Ready" />
      </div>

      <div className="glass-strip flex items-center justify-between gap-3 px-4 py-3 text-xs">
        <span className="font-medium text-[#0f172a] dark:text-white">Verified evidence</span>
        <span className="font-display font-bold text-[#0f172a] dark:text-white">
          {verifiedPct}% · {overview?.metrics?.totalStudents ?? 0} students
        </span>
      </div>

      <section className="atmos-hero-card p-6 sm:p-8">
        <span className="text-xs font-medium text-[#64748b]">Admin focus</span>
        <h3 className="font-display mt-4 text-[1.75rem] sm:text-3xl font-medium leading-[1.15] text-[#0f172a]">
          {pendingCount > 0 ? `${pendingCount} Student Review${pendingCount === 1 ? "" : "s"} Pending` : "All Student Profiles Reviewed"}
        </h3>
        <p className="mt-2.5 text-sm text-[#475569]">
          Approve registered students to unlock their verified capabilities in the Recruiter Workspace.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setActive("evidence")}
            className="hero-cta-pill inline-flex items-center gap-2 px-6 py-3 text-sm font-medium"
          >
            <Play size={11} className="fill-current" /> Open Review Queue
          </button>
          <button
            type="button"
            onClick={() => setActive("roster")}
            className="rounded-full bg-white/90 border border-[#e2e8f0] px-5 py-3 text-sm font-medium text-[#0f172a]"
          >
            View Roster
          </button>
        </div>
      </section>

      <div className="pt-1">
        <ThisWeekStrip />
      </div>

      <section className="glass-card p-5">
        <div className="flex items-center justify-between pb-3 border-b border-[#0f172a]/8">
          <h3 className="text-xs font-semibold text-[#0f172a]">Department Readiness</h3>
          <button type="button" onClick={() => setActive("heatmap")} className="text-[11px] font-semibold text-[#334155] hover:underline">
            Heatmap ↗
          </button>
        </div>
        {deptBars.length > 0 ? (
          <div className="mt-3.5 space-y-3 text-xs">
            {deptBars.map((d) => (
              <div key={d.label}>
                <div className="mb-1 flex justify-between">
                  <span className="font-medium text-[#0f172a]">{d.label}</span>
                  <span className="font-display font-bold text-[#0f172a]">{d.value}%</span>
                </div>
                <div className="data-bar"><span style={{ width: `${d.value}%` }} /></div>
              </div>
            ))}
          </div>
        ) : (
          <p className="py-6 text-center text-xs text-[#64748b]">
            Students appear here once they sign in with Google.
          </p>
        )}
      </section>
    </div>
  );
}

function Building2Icon() {
  return (
    <span className="mx-auto grid h-12 w-12 place-items-center rounded-xl bg-[#e6f1ec] text-[#135f52]">
      <BookOpen size={24} />
    </span>
  );
}

/* ========================================================================= */
/* RECRUITER WORKSPACE                                                       */
/* ========================================================================= */
function RecruiterWorkspace({ active, setActive, session }: { active: string; setActive: (tab: string) => void; session: OrgSession }) {
  const overviewQuery = trpc.recruiter.getOverview.useQuery();
  const jobsQuery = trpc.recruiter.getJobs.useQuery();
  const candidatesQuery = trpc.recruiter.searchCandidates.useQuery();

  const [jobModalOpen, setJobModalOpen] = useState(false);
  const [jobTitle, setJobTitle] = useState("");
  const [jobDesc, setJobDesc] = useState("");
  const [jobLocation, setJobLocation] = useState("");
  const [jobSkills, setJobSkills] = useState("");
  const [minReadiness, setMinReadiness] = useState(65);

  const [shortlist, setShortlist] = useState<string[]>([]);

  useEffect(() => {
    const sync = () => {
      overviewQuery.refetch();
      jobsQuery.refetch();
      candidatesQuery.refetch();
    };
    window.addEventListener("careeros:registry-change", sync);
    window.addEventListener("careeros:jobs-change", sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener("careeros:registry-change", sync);
      window.removeEventListener("careeros:jobs-change", sync);
      window.removeEventListener("storage", sync);
    };
  }, [overviewQuery, jobsQuery, candidatesQuery]);

  const createJobMutation = trpc.recruiter.createJob.useMutation({
    onSuccess: () => {
      toast.success("Job posting created successfully");
      setJobModalOpen(false);
      jobsQuery.refetch();
      overviewQuery.refetch();
    },
    onError: (err) => toast.error(err.message),
  });

  const handleCreateJob = (e: React.FormEvent) => {
    e.preventDefault();
    createJobMutation.mutate({
      title: jobTitle,
      description: jobDesc,
      location: jobLocation,
      requiredSkills: jobSkills.split(",").map((s) => s.trim()).filter(Boolean),
      minReadiness,
    });
  };

  const overview = overviewQuery.data;

  if (active === "jobs") {
    const jobs = jobsQuery.data || [];
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
              <span className="font-semibold">Open</span>{" "}
              <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
                {jobs.length} roles
              </span>
            </h2>
            <p className="mt-1.5 text-xs text-[#667085]">
              Define role requirements with verified signals before searching candidate pools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setJobModalOpen(true)}
            className="inline-flex w-full md:w-auto items-center justify-center gap-1.5 rounded-full bg-[#0c0e11] px-5 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:opacity-90 dark:bg-[#ebff85] dark:text-[#111315]"
          >
            <Plus size={14} /> Post New Role
          </button>
        </div>

        <div className="space-y-4">
          {jobs.length > 0 ? (
            jobs.map((job: any) => (
              <div key={job.id} className="bento-card min-w-0 overflow-hidden p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eceef2] pb-4">
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#667085]">
                      {job.employmentType.replace("_", " ")}
                    </p>
                    <h3 className="font-display mt-0.5 text-lg sm:text-xl font-bold text-[#111315] break-words">
                      {job.title}
                    </h3>
                  </div>
                  <StatusPill status={job.status} />
                </div>
                <div className="grid grid-cols-1 gap-4 py-4 md:grid-cols-3 text-xs">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Location</span>
                    <p className="font-semibold text-[#111315] mt-1">{job.location}</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Minimum Readiness</span>
                    <p className="font-semibold text-[#111315] mt-1">{job.minReadiness}%</p>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Experience</span>
                    <p className="font-semibold text-[#111315] mt-1">{job.experienceLevel.replace("_", " ")}</p>
                  </div>
                </div>
                <div className="border-t border-[#eceef2] pt-3">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Required Capabilities</span>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {job.requiredSkills.map((sk: string) => (
                      <span key={sk} className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-3 py-1 text-[11px] font-semibold text-[#111315]">
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))
          ) : (
            <div className="bento-card p-10 sm:p-12 text-center">
              <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#f5f6f8] text-[#111315]">
                <BriefcaseBusiness size={22} />
              </span>
              <p className="text-sm font-semibold text-[#111315]">No open roles yet</p>
              <p className="mt-1 text-xs text-[#667085]">Tap &quot;Post New Role&quot; above to create your first opening.</p>
            </div>
          )}
        </div>

        {/* Create Job Dialog */}
        <Dialog open={jobModalOpen} onOpenChange={setJobModalOpen}>
          <DialogContent className="sm:max-w-md bg-white">
            <DialogHeader>
              <DialogTitle>Post a New Role</DialogTitle>
              <DialogDescription>Define the demonstrated capabilities required for this opening.</DialogDescription>
            </DialogHeader>
            <form onSubmit={handleCreateJob} className="space-y-4">
              <div className="space-y-1">
                <Label className="text-xs">Job Title</Label>
                <Input
                  required
                  placeholder="e.g. Product Engineer"
                  value={jobTitle}
                  onChange={(e) => setJobTitle(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Location</Label>
                <Input
                  required
                  placeholder="e.g. Bengaluru · Hybrid"
                  value={jobLocation}
                  onChange={(e) => setJobLocation(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Required Skills (comma-separated)</Label>
                <Input
                  required
                  placeholder="React, TypeScript, Python, SQL"
                  value={jobSkills}
                  onChange={(e) => setJobSkills(e.target.value)}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Minimum Career Readiness Score (0-100)</Label>
                <Input
                  type="number"
                  min={0}
                  max={100}
                  value={minReadiness}
                  onChange={(e) => setMinReadiness(parseInt(e.target.value, 10))}
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Job Description</Label>
                <textarea
                  required
                  rows={3}
                  className="w-full rounded-md border border-[#cbdad3] p-2 text-xs"
                  placeholder="Outline responsibilities and technical expectations."
                  value={jobDesc}
                  onChange={(e) => setJobDesc(e.target.value)}
                />
              </div>
              <Button
                type="submit"
                disabled={createJobMutation.isPending}
                className="w-full rounded-full bg-[#0c0e11] font-semibold text-white dark:bg-[#ebff85] dark:text-[#111315]"
              >
                Post Job
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  if (active === "candidates") {
    const candidates = candidatesQuery.data || [];
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <div>
          <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
            <span className="font-semibold">Approved</span>{" "}
            <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
              {candidates.length} talent
            </span>
          </h2>
          <p className="mt-1.5 text-xs text-[#667085]">
            Showing only <strong>college-approved</strong> candidates with explicit recruiter sharing consent.
          </p>
        </div>

        <div className="space-y-3.5">
          {candidates.length > 0 ? (
            candidates.map((candidate: any) => {
              const isShortlisted = shortlist.includes(String(candidate.id));
              return (
                <div key={candidate.id} className="bento-card min-w-0 overflow-hidden p-4 sm:p-5">
                  <div className="flex min-w-0 flex-col gap-4 md:flex-row md:items-center">
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      {candidate.avatarUrl ? (
                        <img
                          src={candidate.avatarUrl}
                          alt={candidate.name}
                          className="h-11 w-11 shrink-0 rounded-full object-cover border border-[#e6e9ef]"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#0c0e11] font-bold text-[#ebff85]">
                          {(candidate.name || "C").split(" ").map((n: string) => n[0]).join("").slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-semibold text-[#111315] break-words">{candidate.name}</p>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#10b981]/15 px-2 py-0.5 text-[10px] font-semibold text-[#059669]">
                            <CheckCircle2 size={10} /> College Approved
                          </span>
                        </div>
                        <p className="text-xs text-[#667085] break-words">
                          {candidate.role} · {candidate.email}
                        </p>
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {(candidate.skills || []).map((sk: string) => (
                            <span key={sk} className="rounded-full border border-[#e6e9ef] bg-[#f8f9fb] px-2.5 py-0.5 text-[11px] font-medium text-[#344054]">
                              {sk}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-6 border-y border-[#eceef2] py-3 md:border-y-0 md:border-x md:px-6 md:py-0">
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Readiness</p>
                        <p className="mt-1 font-display text-xl font-bold text-[#111315]">
                          {candidate.readiness}%
                        </p>
                      </div>
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#667085]">Role Fit</p>
                        <p className="mt-1 font-display text-xl font-bold text-[#111315]">
                          {candidate.fit}%
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          const cid = String(candidate.id);
                          if (isShortlisted) {
                            setShortlist(shortlist.filter((id) => id !== cid));
                            toast.info("Candidate removed from shortlist");
                          } else {
                            setShortlist([...shortlist, cid]);
                            toast.success("Candidate added to shortlist");
                          }
                        }}
                        className={`w-full md:w-auto rounded-full px-4 py-2 text-xs font-semibold transition ${
                          isShortlisted
                            ? "bg-[#ebff85] text-[#111315]"
                            : "bg-[#0c0e11] text-white hover:opacity-90 dark:bg-white dark:text-[#111315]"
                        }`}
                      >
                        {isShortlisted ? "Shortlisted ✓" : "Shortlist"}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="bento-card p-10 sm:p-12 text-center text-xs text-[#667085]">
              No college-approved candidates yet. Approve pending students in College Workspace to make them discoverable here.
            </div>
          )}
        </div>
      </div>
    );
  }

  if (active === "saved") {
    return (
      <div className="mx-auto w-full min-w-0 max-w-7xl animate-in space-y-5">
        <h2 className="font-display text-[1.75rem] leading-[1.15] tracking-[-0.03em] sm:text-4xl text-[#111315]">
          <span className="font-semibold">Your</span>{" "}
          <span className="lime-pill inline-flex items-center gap-1 rounded-full bg-[#ebff85] px-3 py-0.5 text-sm sm:text-lg font-semibold text-[#111315] align-middle">
            {shortlist.length} saved
          </span>
        </h2>
        <div className="bento-card p-10 text-center">
          <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-[#0c0e11] text-[#ebff85]">
            <CheckCircle2 size={22} />
          </span>
          <h3 className="font-display text-lg font-bold text-[#111315]">
            {shortlist.length > 0 ? `${shortlist.length} candidate(s) shortlisted` : "Your shortlist is empty"}
          </h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs text-[#667085]">
            Use Candidates to save college-approved profiles based on verified capability.
          </p>
        </div>
      </div>
    );
  }

  // Overview Tab
  const openRoles = overview?.metrics?.openRoles ?? 0;
  const eligible = overview?.metrics?.eligibleCandidates ?? 0;
  const consented = overview?.metrics?.consentOnCount ?? 0;
  const poolRatio = consented > 0 ? Math.round((eligible / consented) * 100) : 0;

  return (
    <div className="mx-auto w-full min-w-0 max-w-2xl lg:max-w-4xl animate-in space-y-4 pb-6">
      <div className="flex items-center justify-between gap-4 px-1 pt-1">
        <div className="min-w-0">
          <h2 className="font-display text-3xl sm:text-4xl font-medium tracking-[-0.03em] text-white">
            Hiring
          </h2>
          <p className="mt-0.5 truncate text-sm text-white/75">
            {session.organization || overview?.companyName || "Recruiter Intelligence"}
          </p>
        </div>
        <AtmosProgressRing percent={poolRatio} label="Pool fit" />
      </div>

      <div className="glass-strip flex items-center justify-between gap-3 px-4 py-3 text-xs">
        <span className="font-medium text-[#0f172a] dark:text-white">College-approved pool</span>
        <span className="font-display font-bold text-[#0f172a] dark:text-white">
          {eligible} eligible · {openRoles} roles
        </span>
      </div>

      <section className="atmos-hero-card p-6 sm:p-8">
        <span className="text-xs font-medium text-[#64748b]">Talent focus</span>
        <h3 className="font-display mt-4 text-[1.75rem] sm:text-3xl font-medium leading-[1.15] text-[#0f172a]">
          {eligible > 0 ? `${eligible} Verified Candidate${eligible === 1 ? "" : "s"} Ready` : "Discover College-Approved Talent"}
        </h3>
        <p className="mt-2.5 text-sm text-[#475569]">
          Showing strictly college-approved students with explicit recruiter sharing consent.
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setActive("candidates")}
            className="hero-cta-pill inline-flex items-center gap-2 px-6 py-3 text-sm font-medium"
          >
            <Play size={11} className="fill-current" /> Browse Candidates
          </button>
          <button
            type="button"
            onClick={() => setActive("jobs")}
            className="rounded-full bg-white/90 border border-[#e2e8f0] px-5 py-3 text-sm font-medium text-[#0f172a]"
          >
            Post Role
          </button>
        </div>
      </section>

      <div className="pt-1">
        <ThisWeekStrip />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Consented", val: consented },
          { label: "Eligible", val: eligible },
          { label: "Open Roles", val: openRoles },
          { label: "Shortlisted", val: shortlist.length },
        ].map((c) => (
          <div key={c.label} className="glass-card p-4 text-center">
            <p className="font-display text-2xl font-bold text-[#0f172a]">{c.val}</p>
            <p className="text-[11px] text-[#64748b]">{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
