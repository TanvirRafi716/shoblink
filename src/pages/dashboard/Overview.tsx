import { memo, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Crown,
  Eye,
  Link2,
  MousePointerClick,
  Palette,
  Percent,
  Plus,
  QrCode,
  Sparkles,
  Users,
} from "lucide-react";
import { navigate, useApp } from "../../store";
import { api, type AnalyticsPayload } from "../../lib/api";
import { Button, Card, CardHeader, MonoLabel, cx } from "../../components/ui";
import { Sparkline } from "../../components/charts";
import { ProfilePhone } from "../../components/profile";

export interface StatItem {
  key: "views" | "clicks" | "visitors" | "ctr";
  label: string;
  value: string;
  delta: string;
  icon: typeof Eye;
  color: string;
  tint: string;
}

export const STATS: StatItem[] = [
  { key: "views", label: "Page views", value: "0", delta: "Live", icon: Eye, color: "#0F766E", tint: "" },
  { key: "clicks", label: "Total clicks", value: "0", delta: "Live", icon: MousePointerClick, color: "#2563EB", tint: "" },
  { key: "visitors", label: "Active links", value: "0", delta: "Live", icon: Users, color: "#14B8A6", tint: "" },
  { key: "ctr", label: "Click-through rate", value: "0%", delta: "Live", icon: Percent, color: "#0EA5E9", tint: "" },
];

function StatBody({ s, series }: { s: StatItem; series: number[] }) {
  const hasData = series.some((v) => v > 0);
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-ink-3">{s.label}</span>
        <span
          className="grid size-9 shrink-0 place-items-center rounded-xl"
          style={{ background: `${s.color}16`, color: s.color }}
        >
          <s.icon className="size-4" />
        </span>
      </div>
      <div className="mt-4 flex items-baseline justify-between gap-3">
        <p className="text-[32px] leading-none font-bold tracking-[-0.04em] text-ink tabular-nums">
          {s.value}
        </p>
        <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-ink-3">
          {s.delta}
        </span>
      </div>
      {hasData ? (
        <div className="-mx-1 mt-4">
          <Sparkline values={series} color={s.color} height={32} />
        </div>
      ) : (
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
          <div className="h-full w-8 rounded-full opacity-55" style={{ background: s.color }} />
        </div>
      )}
    </>
  );
}

const KPI_THEMES: Record<
  StatItem["key"],
  { bg: string; border: string; accent: string; c1: string; c2: string; c3: string }
> = {
  views: {
    bg: "linear-gradient(135deg, #F0FDFA 0%, #CCFBF1 58%, #99F6E4 100%)",
    border: "border-[#99F6E4]/80",
    accent: "#0F766E",
    c1: "#5EEAD4",
    c2: "#2DD4BF",
    c3: "#0D9488",
  },
  clicks: {
    bg: "linear-gradient(135deg, #F0F9FF 0%, #DBEAFE 58%, #BAE6FD 100%)",
    border: "border-[#BFDBFE]/85",
    accent: "#1D4ED8",
    c1: "#7DD3FC",
    c2: "#60A5FA",
    c3: "#2563EB",
  },
  visitors: {
    bg: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 58%, #FED7AA 100%)",
    border: "border-[#FED7AA]/85",
    accent: "#C2410C",
    c1: "#FDBA74",
    c2: "#FB923C",
    c3: "#EA580C",
  },
  ctr: {
    bg: "linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 58%, #C7D2FE 100%)",
    border: "border-[#C7D2FE]/85",
    accent: "#4338CA",
    c1: "#A5B4FC",
    c2: "#818CF8",
    c3: "#4F46E5",
  },
};

export const StatCard = memo(function StatCard({
  s,
  series,
}: {
  s: StatItem;
  series: number[];
}) {
  const t = KPI_THEMES[s.key] ?? KPI_THEMES.views;
  const hasData = series.some((v) => v > 0);
  return (
    <div
      className={cx(
        "group relative flex min-h-[118px] flex-col justify-between overflow-hidden rounded-[22px] border px-5 py-4 shadow-[0_6px_22px_-12px_rgba(16,48,90,0.2)] transition-transform duration-200 will-change-transform hover:-translate-y-0.5 [contain:layout_style]",
        t.border,
      )}
      style={{ background: t.bg }}
    >
      <CoastalWaveArt c1={t.c1} c2={t.c2} c3={t.c3} />
      <div className="relative z-10 flex items-center justify-between gap-2">
        <span className="text-[12.5px] font-semibold" style={{ color: t.accent }}>
          {s.label}
        </span>
        <span className="rounded-full bg-white/80 px-2 py-0.5 font-mono text-[10.5px] font-semibold text-ink-2">
          {s.delta}
        </span>
      </div>
      <div className="relative z-10 mt-3 flex items-end justify-between gap-3">
        <p className="text-[30px] leading-none font-bold tracking-[-0.04em] text-[#0A1424] tabular-nums">
          {s.value}
        </p>
        {hasData && (
          <div className="w-20">
            <Sparkline values={series} color={t.accent} height={24} />
          </div>
        )}
      </div>
    </div>
  );
});

export function KpiStrip({
  stats,
  seriesFor,
}: {
  stats: readonly StatItem[];
  seriesFor: (s: StatItem) => number[];
}) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {stats.map((s) => (
        <StatCard key={s.key} s={s} series={seriesFor(s)} />
      ))}
    </div>
  );
}

export const seriesValue = (
  key: StatItem["key"],
  d: { views: number; clicks: number; visitors: number },
) => (key === "ctr" ? (d.views > 0 ? d.clicks / d.views : 0) : d[key]);

function formatRelativeTime(iso: string) {
  const diff = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

/** Smooth monotone cubic path for Pulso dual trend lines */
function smoothLine(points: { x: number; y: number }[], minY: number, maxY: number) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const clamp = (v: number) => Math.max(minY, Math.min(maxY, v));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const m1 = (p1.y - p0.y) * (p2.y - p1.y) <= 0 ? 0 : (p2.y - p0.y) / 6;
    const m2 = (p2.y - p1.y) * (p3.y - p2.y) <= 0 ? 0 : (p3.y - p1.y) / 6;
    const c1x = p1.x + (p2.x - p1.x) / 3;
    const c1y = clamp(p1.y + m1);
    const c2x = p2.x - (p2.x - p1.x) / 3;
    const c2y = clamp(p2.y - m2);
    d += ` C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Signature Pulso Interactive Stacked-Capsule + Dual Bezier Activity Chart */
const PulsoActivityChart = memo(function PulsoActivityChart({
  days,
  mode,
}: {
  days: { label: string; short: string; views: number; clicks: number }[];
  mode: "both" | "views" | "clicks";
}) {
  const [hovered, setHovered] = useState<number | null>(null);
  const maxPills = 6;

  const totals = days.map((d) =>
    mode === "views" ? d.views : mode === "clicks" ? d.clicks : d.views + d.clicks,
  );
  const maxTotal = Math.max(1, ...totals);
  const maxSingle = Math.max(1, ...days.flatMap((d) => [d.views, d.clicks]));

  const hasViews = days.some((d) => d.views > 0);
  const hasClicks = days.some((d) => d.clicks > 0);

  // Exact geometry: SVG curves sit at z-0 BEHIND the capsules & badges so they NEVER slice through text!
  const vw = 700;
  const vh = 228;
  const colW = vw / Math.max(1, days.length);
  const topY = 88;
  const botY = 208;
  const spanY = botY - topY;

  const viewPts = days.map((d, i) => ({
    x: colW * i + colW / 2,
    y: d.views === 0 ? botY : botY - (d.views / maxSingle) * spanY,
  }));
  const clickPts = days.map((d, i) => ({
    x: colW * i + colW / 2,
    y: d.clicks === 0 ? botY : botY - (d.clicks / maxSingle) * spanY,
  }));

  const viewPath = smoothLine(viewPts, topY, botY);
  const clickPath = smoothLine(clickPts, topY, botY);
  const activeDay = hovered !== null ? days[hovered] : null;

  return (
    <div
      className="relative mt-5 select-none"
      onMouseLeave={() => setHovered(null)}
    >
      {/* Floating Pulso dark tooltip on hover */}
      {hovered !== null && activeDay && (
        <div
          className="pointer-events-none absolute top-0 z-30 w-44 rounded-2xl border border-white/10 bg-[#0A1424] px-3.5 py-2.5 text-white shadow-[0_18px_40px_-14px_rgba(10,20,36,0.6)] transition-[left] duration-150"
          style={{
            left: `clamp(8px, calc(${((hovered + 0.5) / days.length) * 100}% - 88px), calc(100% - 184px))`,
          }}
        >
          <p className="text-[11px] font-medium text-white/55">{activeDay.label}</p>
          <p className="mt-0.5 text-[16px] font-bold tracking-tight tabular-nums">
            {(activeDay.views + activeDay.clicks).toLocaleString()}{" "}
            <span className="text-[11px] font-normal text-white/60">events</span>
          </p>
          <div className="mt-2 space-y-1 border-t border-white/10 pt-1.5 text-[11.5px]">
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-white/75">
                <span className="size-2 rounded-full bg-[#2DD4BF]" /> Views
              </span>
              <span className="font-mono font-semibold tabular-nums">{activeDay.views}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="flex items-center gap-1.5 text-white/75">
                <span className="size-2 rounded-full bg-[#38BDF8]" /> Clicks
              </span>
              <span className="font-mono font-semibold tabular-nums">{activeDay.clicks}</span>
            </div>
          </div>
        </div>
      )}

      {/* Day labels row */}
      <div
        className="grid gap-2 text-center"
        style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
      >
        {days.map((d, i) => (
          <span
            key={d.label + i}
            className={cx(
              "text-[12px] font-medium transition-colors",
              hovered === i ? "font-semibold text-[#0A1424]" : "text-ink-3",
            )}
          >
            {d.short}
          </span>
        ))}
      </div>

      {/* Stacked Capsules + Sweeping Dual Bezier Curves */}
      <div className="relative mt-2 h-[228px]">
        <div
          className="relative z-10 grid h-full gap-2"
          style={{ gridTemplateColumns: `repeat(${days.length}, minmax(0, 1fr))` }}
        >
          {days.map((d, colIdx) => {
            const val = totals[colIdx];
            const filledCount =
              val === 0
                ? 1
                : Math.max(1, Math.min(maxPills, Math.ceil((val / maxTotal) * maxPills)));
            const isHovered = hovered === colIdx;
            const isPeak = val > 0 && val === maxTotal;

            return (
              <div
                key={`${d.label}-${colIdx}`}
                onMouseEnter={() => setHovered(colIdx)}
                onClick={() => setHovered(colIdx)}
                className="group flex h-full cursor-pointer flex-col items-center justify-end pb-1.5"
              >
                {/* Floating dark value pill cleanly above non-zero stacks (never touches curve) */}
                {val > 0 && (
                  <span
                    className={cx(
                      "mb-2 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold tabular-nums transition-transform duration-150",
                      isHovered
                        ? "scale-105 bg-[#0A1424] text-[#5EEAD4] shadow-md"
                        : "bg-[#0A1424] text-white",
                    )}
                  >
                    {val}
                  </span>
                )}

                {/* Stacked capsule blocks */}
                <div className="flex w-full max-w-[44px] flex-col-reverse gap-1.5">
                  {Array.from({ length: filledCount }).map((_, pillIdx) => {
                    const activeFill = isHovered || isPeak;
                    return (
                      <span
                        key={pillIdx}
                        style={{ animationDelay: `${colIdx * 40 + pillIdx * 30}ms` }}
                        className={cx(
                          "pulso-pill flex h-[20px] w-full items-center justify-center rounded-[8px] border transition-[background-color,border-color,transform] duration-150",
                          isHovered
                            ? "scale-[1.04] border-[#0D9488] bg-[#2DD4BF]/85 shadow-[0_4px_12px_-4px_rgba(20,184,166,0.55)]"
                            : activeFill && val > 0
                              ? "border-[#14B8A6]/45 bg-[#CCFBF1]/90"
                              : val > 0
                                ? "border-[#CBD5E1] bg-white/95"
                                : "border-[#E6ECF4] bg-[#F8FAFC]",
                        )}
                      >
                        {val === 0 && (
                          <span className="font-mono text-[10px] font-semibold text-ink-4">0</span>
                        )}
                      </span>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        {/* Sweeping Dual Bezier Trend Lines sit cleanly BEHIND capsules/badges (z-0) so text is 100% readable */}
        <svg
          viewBox={`0 0 ${vw} ${vh}`}
          preserveAspectRatio="none"
          className="pointer-events-none absolute inset-0 z-0 size-full overflow-visible"
          aria-hidden
        >
          {hasViews && (mode === "both" || mode === "views") && (
            <path
              key={`v-${mode}-${days.length}`}
              d={viewPath}
              fill="none"
              stroke="#14B8A6"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="pulso-line"
            />
          )}
          {hasClicks && (mode === "both" || mode === "clicks") && (
            <path
              key={`c-${mode}-${days.length}`}
              d={clickPath}
              fill="none"
              stroke="#38BDF8"
              strokeWidth="2.8"
              strokeLinecap="round"
              className="pulso-line"
            />
          )}
        </svg>
      </div>
    </div>
  );
});

/** Bold Pulso-style layered organic wave/ribbon SVG artwork (GPU-only, 0 lag) */
function CoastalWaveArt({
  c1,
  c2,
  c3,
}: {
  c1: string;
  c2: string;
  c3: string;
}) {
  return (
    <svg
      viewBox="0 0 180 120"
      className="pointer-events-none absolute top-0 right-0 h-full w-36 transition-transform duration-500 ease-out group-hover:scale-105 group-hover:translate-x-1"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden
    >
      <circle cx="148" cy="24" r="68" fill={c1} opacity="0.45" />
      <circle cx="164" cy="78" r="54" fill={c2} opacity="0.55" />
      <path
        d="M78 -10 C105 32, 95 72, 136 96 C158 109, 174 106, 190 98 L190 -10 Z"
        fill={c3}
        opacity="0.32"
      />
      <circle cx="136" cy="48" r="24" fill="none" stroke="#FFFFFF" strokeWidth="2.5" opacity="0.55" />
      <circle cx="136" cy="48" r="38" fill="none" stroke="#FFFFFF" strokeWidth="1.8" opacity="0.35" />
    </svg>
  );
}

export default function Overview() {
  const { profile, links, showBranding, isPro, toast } = useApp();
  const [chartMode, setChartMode] = useState<"both" | "views" | "clicks">("both");
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(() =>
    api.getCachedAnalytics(7),
  );

  useEffect(() => {
    let active = true;
    let lastLoaded = 0;
    const load = (force = false) => {
      const now = Date.now();
      if (!force && now - lastLoaded < 10_000) return;
      lastLoaded = now;
      api
        .getAnalytics(7)
        .then((res) => {
          if (active) setAnalytics(res);
        })
        .catch(() => {
          if (active) setAnalytics(null);
        });
    };
    load(true);
    const onFocus = () => load(false);
    window.addEventListener("focus", onFocus);
    return () => {
      active = false;
      window.removeEventListener("focus", onFocus);
    };
  }, []);

  const localTotalClicks = useMemo(
    () => links.reduce((sum, l) => sum + (l.clicks || 0), 0),
    [links],
  );

  const totalViews = analytics?.totalViews ?? 0;
  const todayViews = analytics?.todayViews ?? 0;
  const totalClicks = analytics?.totalClicks ?? localTotalClicks;
  const activeLinksCount = links.filter((l) => l.enabled).length;
  const ctr =
    analytics?.ctr ?? (totalViews > 0 ? Number(((totalClicks / totalViews) * 100).toFixed(1)) : 0);

  // Build 7-day stacked capsule dataset (real data from API, graceful fallback for local preview)
  const weekDays = useMemo(() => {
    if (analytics?.series?.length) {
      return analytics.series.slice(-7).map((d) => ({
        label: d.label,
        short: d.label.split(" ")[0] === d.label ? d.label.slice(0, 3) : d.label,
        views: d.views,
        clicks: d.clicks,
      }));
    }
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    return Array.from({ length: 7 }, (_, i) => {
      const dt = new Date();
      dt.setDate(dt.getDate() - (6 - i));
      return {
        label: dt.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }),
        short: dayNames[dt.getDay()],
        views: 0,
        clicks: 0,
      };
    });
  }, [analytics]);

  const checklist = [
    { label: "Upload a profile photo", done: !!profile.avatar, to: "appearance" },
    { label: "Write a short bio", done: profile.bio.trim().length > 10, to: "appearance" },
    { label: "Add at least 3 links", done: links.length >= 3, to: "links" },
    { label: "Connect social icons", done: profile.socials.length >= 3, to: "appearance" },
    {
      label: "Feature your best link",
      done: links.some((l) => l.featured && l.enabled),
      to: "links",
    },
    {
      label: "Personalize your theme",
      done: profile.themeId !== "aurora" || profile.bgMode !== "theme",
      to: "appearance",
    },
    { label: "Share your page", done: totalViews > 0 || totalClicks > 0, to: "my-page" },
  ];
  const done = checklist.filter((c) => c.done).length;
  const pct = Math.round((done / checklist.length) * 100);
  const recentActivity = analytics?.recentActivity ?? [];

  return (
    <div>
      {/* Pulso Top 4 Sleek Horizontal Coastal Bento Cards */}
      <div className="grid gap-3.5 sm:grid-cols-2 xl:grid-cols-4">
        {/* 1. Coastal Mint-Teal Views Card */}
        <div
          className="pulso-in pulso-in-1 group relative flex min-h-[114px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#99F6E4]/80 px-5 py-4 shadow-[0_6px_22px_-12px_rgba(13,148,136,0.28)] transition-transform duration-200 will-change-transform hover:-translate-y-0.5 [contain:layout_style]"
          style={{
            background: "linear-gradient(135deg, #F0FDFA 0%, #CCFBF1 58%, #99F6E4 100%)",
          }}
        >
          <CoastalWaveArt c1="#5EEAD4" c2="#2DD4BF" c3="#0D9488" />
          <div className="relative z-10">
            <p className="text-[28px] leading-none font-bold tracking-[-0.04em] text-[#0A1424] tabular-nums">
              {totalViews.toLocaleString()}
            </p>
            <p className="mt-1 text-[12.5px] font-semibold text-[#0F766E]">Page views</p>
          </div>
          <p className="relative z-10 mt-3 text-[11.5px] font-medium text-[#0F766E]/80">
            {todayViews.toLocaleString()} today · 7d live
          </p>
        </div>

        {/* 2. Coastal Sky-Ocean Clicks Card */}
        <div
          className="pulso-in pulso-in-2 group relative flex min-h-[114px] flex-col justify-between overflow-hidden rounded-[22px] border border-[#BFDBFE]/85 px-5 py-4 shadow-[0_6px_22px_-12px_rgba(37,99,235,0.25)] transition-transform duration-200 will-change-transform hover:-translate-y-0.5 [contain:layout_style]"
          style={{
            background: "linear-gradient(135deg, #F0F9FF 0%, #DBEAFE 58%, #BAE6FD 100%)",
          }}
        >
          <CoastalWaveArt c1="#7DD3FC" c2="#60A5FA" c3="#2563EB" />
          <div className="relative z-10">
            <p className="text-[28px] leading-none font-bold tracking-[-0.04em] text-[#0A1424] tabular-nums">
              {totalClicks.toLocaleString()}
            </p>
            <p className="mt-1 text-[12.5px] font-semibold text-[#1D4ED8]">Total clicks</p>
          </div>
          <p className="relative z-10 mt-3 text-[11.5px] font-medium text-[#1D4ED8]/80">
            {ctr}% click-through rate
          </p>
        </div>

        {/* 3. Coastal Warm Peach Active Links Card */}
        <button
          type="button"
          onClick={() => navigate("/dashboard/links?add=1")}
          className="pulso-in pulso-in-3 group relative flex min-h-[114px] items-center justify-between gap-3 overflow-hidden rounded-[22px] border border-[#FED7AA]/85 px-5 py-4 text-left shadow-[0_6px_22px_-12px_rgba(234,88,12,0.22)] transition-transform duration-200 will-change-transform hover:-translate-y-0.5 [contain:layout_style] cursor-pointer"
          style={{
            background: "linear-gradient(135deg, #FFF7ED 0%, #FFEDD5 58%, #FED7AA 100%)",
          }}
        >
          <CoastalWaveArt c1="#FDBA74" c2="#FB923C" c3="#EA580C" />
          <div className="relative z-10">
            <p className="text-[28px] leading-none font-bold tracking-[-0.04em] text-[#0A1424] tabular-nums">
              {activeLinksCount}
              <span className="ml-1 text-[14px] font-semibold text-[#C2410C]/65">/{links.length}</span>
            </p>
            <p className="mt-1 text-[12.5px] font-semibold text-[#C2410C]">Active links</p>
            <p className="mt-2 text-[11.5px] font-medium text-[#C2410C]/80">+ Add new link</p>
          </div>
          <span className="relative z-10 grid size-10 shrink-0 place-items-center rounded-full bg-white/90 text-[#EA580C] shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:rotate-90 group-hover:bg-[#EA580C] group-hover:text-white">
            <Plus className="size-5" />
          </span>
        </button>

        {/* 4. Coastal Aurora Go Pro / Pro Active Card */}
        <div
          className="pulso-in pulso-in-4 group relative flex min-h-[114px] flex-col justify-between overflow-hidden rounded-[22px] px-5 py-4 text-white shadow-[0_14px_34px_-16px_rgba(10,20,36,0.55)] transition-transform duration-200 will-change-transform hover:-translate-y-0.5 [contain:layout_style]"
          style={{
            background: isPro
              ? "radial-gradient(220px 140px at 95% 15%, rgba(45, 212, 191, 0.5), transparent 65%), radial-gradient(180px 140px at 15% 100%, rgba(56, 189, 248, 0.35), transparent 65%), #0A1424"
              : "linear-gradient(125deg, #0A1424 0%, #0F4C5C 48%, #0D9488 100%)",
          }}
        >
          <CoastalWaveArt c1="#2DD4BF" c2="#38BDF8" c3="#818CF8" />
          <div className="relative z-10 flex items-center justify-between gap-2">
            <div>
              <p className="text-[16px] leading-tight font-bold tracking-[-0.02em]">
                {isPro ? "Shob Link Pro" : "Go Pro"}
              </p>
              <p className="mt-0.5 text-[11.5px] text-white/75">
                {isPro ? "All blocks & themes active" : "Unlock all themes & blocks"}
              </p>
            </div>
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-white/15">
              {isPro ? (
                <Sparkles className="size-4 text-[#5EEAD4]" />
              ) : (
                <Crown className="size-4 text-[#FDE047]" />
              )}
            </span>
          </div>
          <div className="relative z-10 mt-3 flex items-center justify-between gap-2">
            <span className="font-mono text-[10.5px] font-semibold tracking-wide text-[#5EEAD4] uppercase">
              {isPro ? "Active plan" : "Coupon ready"}
            </span>
            <button
              type="button"
              onClick={() => navigate(isPro ? "/dashboard/appearance" : "/dashboard/upgrade")}
              className="rounded-full bg-white px-3.5 py-1 text-[11.5px] font-bold text-[#0A1424] transition hover:bg-white/95 active:scale-95 cursor-pointer"
            >
              {isPro ? "Customize" : "Upgrade"}
            </button>
          </div>
        </div>
      </div>

      {/* Main Bento Body */}
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1fr)_336px]">
        {/* Left: Pulso Stacked-Capsule Chart + Activity & Quick Actions */}
        <div className="min-w-0 space-y-5">
          <Card className="pulso-in pulso-in-5 p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-[17px] font-semibold tracking-[-0.02em] text-ink">
                  Weekly activity
                </h2>
                <p className="mt-0.5 text-[12.5px] text-ink-3">
                  Hover or tap any day to inspect views & clicks
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="hidden items-center gap-3 text-[12px] font-medium text-ink-3 sm:flex">
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#14B8A6]" /> Views
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="size-2.5 rounded-full bg-[#38BDF8]" /> Clicks
                  </span>
                </div>
                <div className="inline-flex rounded-full border border-[#E4EAF2] bg-[#F4F7FB] p-0.5">
                  {(
                    [
                      { id: "both", label: "All" },
                      { id: "views", label: "Views" },
                      { id: "clicks", label: "Clicks" },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setChartMode(t.id)}
                      className={cx(
                        "rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors cursor-pointer",
                        chartMode === t.id
                          ? "bg-[#0A1424] text-white shadow-xs"
                          : "text-ink-3 hover:text-ink",
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <PulsoActivityChart days={weekDays} mode={chartMode} />
          </Card>

          <div className="pulso-in pulso-in-6 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <Card>
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <CardHeader title="Recent activity" />
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3 uppercase">
                  <span className="size-1.5 animate-pulse rounded-full bg-[#14B8A6]" /> Live
                </span>
              </div>
              {recentActivity.length === 0 ? (
                <div className="px-5 py-10 text-center text-sm text-ink-3">
                  No link clicks yet. Share your Shob Link to start seeing real-time clicks here.
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {recentActivity.map((a) => (
                    <li key={a.id} className="flex items-center gap-3 px-5 py-3.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#F1F5F9] text-ink-2">
                        <MousePointerClick className="size-3.5" />
                      </span>
                      <p className="min-w-0 flex-1 truncate text-[13.5px]">
                        <span className="font-medium text-ink">Visitor</span>{" "}
                        <span className="text-ink-3">clicked “{a.title}”</span>
                      </p>
                      <span className="shrink-0 font-mono text-[11px] text-ink-4">
                        {formatRelativeTime(a.clickedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card>
              <div className="border-b border-line px-5 py-4">
                <CardHeader title="Quick actions" />
              </div>
              <ul className="p-2">
                {[
                  {
                    icon: Link2,
                    label: "Add a link",
                    fn: () => navigate("/dashboard/links?add=1"),
                  },
                  {
                    icon: Palette,
                    label: "Customize theme",
                    fn: () => navigate("/dashboard/appearance"),
                  },
                  {
                    icon: QrCode,
                    label: "Download QR code",
                    fn: () => navigate("/dashboard/my-page"),
                  },
                  {
                    icon: BarChart3,
                    label: "Full analytics",
                    fn: () => navigate("/dashboard/analytics"),
                  },
                ].map((a) => (
                  <li key={a.label}>
                    <button
                      onClick={a.fn}
                      className="group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[13.5px] font-medium text-ink-2 transition hover:bg-[#F4F7FB] hover:text-ink cursor-pointer"
                    >
                      <a.icon className="size-4 text-ink-3 group-hover:text-[#0F766E]" />
                      {a.label}
                      <ArrowRight className="ml-auto size-4 -translate-x-1 text-ink-4 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        {/* Right: Live Phone Preview FIRST + Dark Live Link Card + Profile Strength */}
        <div className="space-y-5">
          <Card className="pulso-in pulso-in-5 overflow-hidden">
            <div className="relative flex justify-center overflow-hidden bg-[#EEF3F9] pt-6">
              <div className="-mb-28">
                <ProfilePhone
                  profile={profile}
                  links={links}
                  width={236}
                  showBranding={showBranding}
                  onLinkClick={(l) => toast(`Preview: “${l}”`)}
                />
              </div>
            </div>
            <div className="relative flex items-center justify-between gap-2 border-t border-line bg-white px-4 py-3">
              <div className="min-w-0">
                <MonoLabel>Live preview</MonoLabel>
                <p className="truncate text-xs font-semibold text-ink">@{profile.username}</p>
              </div>
              <Button size="sm" variant="dark" onClick={() => navigate("/dashboard/appearance")}>
                Edit <ArrowUpRight className="size-3.5" />
              </Button>
            </div>
          </Card>

          <div className="pulso-in pulso-in-6 rounded-[26px] bg-[#0A1424] p-5 text-white shadow-[0_18px_40px_-22px_rgba(10,20,36,0.65)] ring-1 ring-white/10">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 font-mono text-[10.5px] font-semibold text-[#5EEAD4]">
                <span className="size-1.5 animate-pulse rounded-full bg-[#2DD4BF]" /> LIVE PAGE
              </span>
              <button
                type="button"
                aria-label="Copy link"
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(`${window.location.origin}/${profile.username}`)
                    .catch(() => {});
                  toast("Profile link copied");
                }}
                className="grid size-8 place-items-center rounded-full bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white active:scale-95 cursor-pointer"
              >
                <Copy className="size-3.5" />
              </button>
            </div>
            <p className="mt-3 truncate font-mono text-[16px] font-semibold tracking-tight text-white">
              shoblink.me/{profile.username}
            </p>
            <div className="mt-4 flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(`/${profile.username}`)}
                className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-full bg-[#14B8A6] px-4 text-xs font-bold text-[#06201D] transition hover:bg-[#2DD4BF] active:scale-95 cursor-pointer"
              >
                Open live page <ArrowUpRight className="size-3.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate("/dashboard/my-page")}
                className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-white transition hover:bg-white/20 active:scale-95 cursor-pointer"
                aria-label="QR code"
              >
                <QrCode className="size-4" />
              </button>
            </div>
          </div>

          <Card className="pulso-in pulso-in-6 p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid size-8 place-items-center rounded-full bg-[#0A1424] text-[#2DD4BF]">
                  <Check className="size-4" strokeWidth={2.8} />
                </span>
                <div>
                  <h3 className="text-[15px] font-semibold tracking-tight text-ink">
                    Profile strength
                  </h3>
                  <p className="text-[12px] text-ink-3">
                    {done} of {checklist.length} completed
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-[#E8FAF5] px-2.5 py-1 font-mono text-xs font-bold text-[#0F766E] tabular-nums">
                {pct}%
              </span>
            </div>

            <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#14B8A6] to-[#38BDF8] transition-[width] duration-500 ease-out"
                style={{ width: `${pct}%` }}
              />
            </div>

            <ul className="mt-3.5 -mx-2 space-y-0.5">
              {checklist.map((c) => (
                <li key={c.label}>
                  <button
                    onClick={() => navigate(`/dashboard/${c.to}`)}
                    className="group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left transition hover:bg-[#F4F7FB] cursor-pointer"
                  >
                    <span
                      className={cx(
                        "grid size-4 shrink-0 place-items-center rounded-full transition-colors",
                        c.done ? "bg-[#0F766E] text-white" : "border border-dashed border-ink-4",
                      )}
                    >
                      {c.done && <Check className="size-2.5" strokeWidth={3.5} />}
                    </span>
                    <span
                      className={cx(
                        "flex-1 text-[13px]",
                        c.done ? "text-ink-4 line-through" : "font-medium text-ink",
                      )}
                    >
                      {c.label}
                    </span>
                    {!c.done && (
                      <ArrowRight className="size-3.5 text-ink-4 opacity-0 transition group-hover:opacity-100" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

export function ProgressRing({ pct, size = 68 }: { pct: number; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#E7E6E1" strokeWidth="5" fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#191827"
          strokeWidth="5"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (pct / 100) * c}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute inset-0 grid place-items-center text-sm font-semibold tabular-nums">
        {pct}%
      </span>
    </div>
  );
}
