import { memo, useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Copy,
  Eye,
  Link2,
  MousePointerClick,
  Palette,
  Percent,
  Plus,
  QrCode,
  Users,
} from "lucide-react";
import { navigate, useApp } from "../../store";
import { api, type AnalyticsPayload } from "../../lib/api";
import { Button, Card, CardHeader, MonoLabel, Select, Tabs, cx } from "../../components/ui";
import { AreaTrend, Sparkline } from "../../components/charts";
import { ProfilePhone } from "../../components/profile";
import { UrlPill } from "./Dashboard";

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
  { key: "views", label: "Page views", value: "0", delta: "Live", icon: Eye, color: "#7257F5", tint: "" },
  { key: "clicks", label: "Total clicks", value: "0", delta: "Live", icon: MousePointerClick, color: "#FF7B73", tint: "" },
  { key: "visitors", label: "Active links", value: "0", delta: "Live", icon: Users, color: "#477BFF", tint: "" },
  { key: "ctr", label: "Click-through rate", value: "0%", delta: "Live", icon: Percent, color: "#1FB985", tint: "" },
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
        <p className="text-[34px] leading-none font-bold tracking-[-0.04em] text-ink tabular-nums">
          {s.value}
        </p>
        <span className="rounded-full bg-[#F1F5F9] px-2.5 py-0.5 text-[11px] font-semibold text-ink-3">
          {s.delta}
        </span>
      </div>
      {hasData ? (
        <div className="-mx-1 mt-4">
          <Sparkline values={series} color={s.color} height={34} />
        </div>
      ) : (
        <div className="mt-5 h-1.5 w-full overflow-hidden rounded-full bg-[#EEF3F8]">
          <div className="h-full w-8 rounded-full opacity-55" style={{ background: s.color }} />
        </div>
      )}
    </>
  );
}

export const StatCard = memo(function StatCard({
  s,
  series,
}: {
  s: StatItem;
  series: number[];
}) {
  return (
    <div className="dash-card rounded-[26px] border border-white/95 bg-white/92 p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.98),0_2px_6px_-2px_rgba(16,48,90,0.06),0_14px_34px_-22px_rgba(16,48,90,0.2)] transition-transform duration-150 will-change-transform hover:-translate-y-0.5 [contain:layout_style]">
      <StatBody s={s} series={series} />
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

export default function Overview() {
  const { profile, links, showBranding, toast } = useApp();
  const [metric, setMetric] = useState<"views" | "clicks" | "visitors">("clicks");
  const [range, setRange] = useState<"7" | "30" | "90">("30");
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(null);

  useEffect(() => {
    let active = true;
    let lastLoaded = 0;
    const load = (force = false) => {
      const now = Date.now();
      if (!force && now - lastLoaded < 10_000) return;
      lastLoaded = now;
      api
        .getAnalytics(Number(range) as 7 | 30 | 90)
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
  }, [range]);

  const localTotalClicks = useMemo(
    () => links.reduce((sum, l) => sum + (l.clicks || 0), 0),
    [links],
  );

  const totalViews = analytics?.totalViews ?? 0;
  const todayViews = analytics?.todayViews ?? 0;
  const totalClicks = analytics?.totalClicks ?? localTotalClicks;
  const activeLinksCount = links.filter((l) => l.enabled).length;
  const ctr = analytics?.ctr ?? (totalViews > 0 ? Number(((totalClicks / totalViews) * 100).toFixed(1)) : 0);

  const liveStats: StatItem[] = [
    { key: "views", label: "Page views", value: totalViews.toLocaleString(), delta: `${range}d`, icon: Eye, color: "#7257F5", tint: "" },
    { key: "clicks", label: "Total clicks", value: totalClicks.toLocaleString(), delta: "All time", icon: MousePointerClick, color: "#FF7B73", tint: "" },
    { key: "visitors", label: "Active links", value: activeLinksCount.toLocaleString(), delta: `${links.length} total`, icon: Users, color: "#477BFF", tint: "" },
    { key: "ctr", label: "Click-through rate", value: `${ctr}%`, delta: `${range}d`, icon: Percent, color: "#1FB985", tint: "" },
  ];

  const data = useMemo(() => {
    if (analytics?.series?.length) return analytics.series;
    return Array.from({ length: Number(range) }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() - (Number(range) - 1 - i));
      return {
        label: d.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        views: 0,
        clicks: 0,
        visitors: 0,
      };
    });
  }, [analytics, range]);

  const spark = data.slice(-14);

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
  const first = profile.name.split(" ")[0] || "there";
  const metricColor = { views: "#7257F5", clicks: "#FF7B73", visitors: "#477BFF" }[metric];
  const trendSeries = useMemo(
    () => [{ key: metric, color: metricColor, name: metric }],
    [metric, metricColor],
  );
  const recentActivity = analytics?.recentActivity ?? [];

  return (
    <div>
      {/* Signature Aurora Welcome Banner matching Home.tsx */}
      <div
        className="relative mb-7 overflow-hidden rounded-[26px] p-6 text-white ring-1 ring-inset ring-white/12 shadow-[0_2px_10px_-2px_rgba(10,20,36,0.28),0_22px_50px_-24px_rgba(10,20,36,0.55)] sm:p-7"
        style={{
          background:
            "radial-gradient(520px 260px at 88% 12%, rgba(20, 184, 166, 0.42), transparent 65%), radial-gradient(460px 260px at 12% 100%, rgba(56, 189, 248, 0.34), transparent 65%), #0A1424",
        }}
      >
        <div className="relative z-10 flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-white/12 bg-white/8 px-2.5 py-0.5 font-mono text-[11px] text-white/80">
              <span className="size-1.5 rounded-full bg-[#2DD4BF]" />
              shoblink.me/{profile.username}
            </span>
            <h1 className="text-[28px] leading-tight font-bold tracking-[-0.035em] sm:text-[34px]">
              Hello, {first}
            </h1>
            <p className="mt-1 text-sm text-white/70">
              Your page has <span className="font-semibold text-white">{todayViews.toLocaleString()} views</span> today and{" "}
              <span className="font-semibold text-white">{totalClicks.toLocaleString()} total clicks</span>.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <Button
              variant="ghost"
              className="border border-white/15 bg-white/10 text-white hover:bg-white/20 hover:text-white"
              onClick={() => navigate("/dashboard/appearance")}
            >
              <Palette className="size-4" /> Customize
            </Button>
            <Button variant="white" onClick={() => navigate("/dashboard/links?add=1")}>
              <Plus className="size-4" /> Add link
            </Button>
          </div>
        </div>
      </div>

      <UrlPill className="mb-4 md:hidden" compact />

      <KpiStrip stats={liveStats} seriesFor={(s) => spark.map((d) => seriesValue(s.key, d))} />

      <div className="mt-6 grid gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          <Card className="p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardHeader title="Performance" subtitle="Real daily views and link clicks" />
              <div className="flex flex-wrap items-center gap-2">
                <Tabs
                  size="sm"
                  value={metric}
                  onChange={setMetric}
                  items={[
                    { value: "clicks", label: "Clicks" },
                    { value: "views", label: "Views" },
                  ]}
                />
                <Select<"7" | "30" | "90">
                  value={range}
                  onChange={setRange}
                  className="w-36"
                  options={[
                    { value: "7", label: "Last 7 days" },
                    { value: "30", label: "Last 30 days" },
                    { value: "90", label: "Last 90 days" },
                  ]}
                />
              </div>
            </div>
            <div className="mt-6">
              <AreaTrend
                data={data}
                series={trendSeries}
                height={280}
              />
            </div>
          </Card>

          <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
            <Card>
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <CardHeader title="Recent activity" />
                <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3 uppercase">
                  <span className="size-1.5 rounded-full bg-mint" /> Live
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
                      <span className="relative grid size-8 shrink-0 place-items-center rounded-full border border-line text-ink-2">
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
                    label: "Change theme",
                    fn: () => navigate("/dashboard/appearance"),
                  },
                  {
                    icon: QrCode,
                    label: "Download QR code",
                    fn: () => navigate("/dashboard/my-page"),
                  },
                  {
                    icon: BarChart3,
                    label: "View insights",
                    fn: () => navigate("/dashboard/analytics"),
                  },
                ].map((a) => (
                  <li key={a.label}>
                    <button
                      onClick={a.fn}
                      className="group flex h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-[14px] text-ink-2 transition hover:bg-paper hover:text-ink"
                    >
                      <a.icon className="size-4 text-ink-3 group-hover:text-brand-500" />
                      {a.label}
                      <ArrowRight className="ml-auto size-4 -translate-x-1 text-ink-4 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="relative flex justify-center overflow-hidden bg-lilac pt-7">
              <div className="-mb-28">
                <ProfilePhone
                  profile={profile}
                  links={links}
                  width={240}
                  showBranding={showBranding}
                  onLinkClick={(l) => toast(`Preview: “${l}”`)}
                />
              </div>
            </div>
            <div className="relative flex items-center gap-2 border-t border-line bg-white p-3">
              <div className="min-w-0 flex-1 pl-1">
                <MonoLabel>Your page</MonoLabel>
                <p className="truncate text-sm font-medium">shoblink.me/{profile.username}</p>
              </div>
              <button
                aria-label="Copy link"
                onClick={() => {
                  navigator.clipboard
                    ?.writeText(`${window.location.origin}/${profile.username}`)
                    .catch(() => {});
                  toast("Profile link copied");
                }}
                className="grid size-8 shrink-0 place-items-center rounded-full bg-black/[.05] text-ink transition hover:bg-black/[.08]"
              >
                <Copy className="size-3.5" />
              </button>
              <Button size="sm" variant="dark" onClick={() => navigate(`/${profile.username}`)}>
                Open <ArrowUpRight className="size-3.5" />
              </Button>
            </div>
          </Card>

          <Card className="p-5">
            <div className="flex items-end justify-between">
              <CardHeader
                title="Profile strength"
                subtitle={`${done} of ${checklist.length} steps`}
              />
              <span className="text-2xl font-semibold tracking-tight tabular-nums">{pct}%</span>
            </div>
            <div className="mt-4 flex gap-1">
              {checklist.map((c) => (
                <span
                  key={c.label}
                  className={cx("h-1.5 flex-1 rounded-full", c.done ? "bg-ink" : "bg-line")}
                />
              ))}
            </div>
            <ul className="mt-4 -mx-2">
              {checklist.map((c) => (
                <li key={c.label}>
                  <button
                    onClick={() => navigate(`/dashboard/${c.to}`)}
                    className="group flex w-full items-center gap-3 rounded-lg px-2 py-1.5 text-left transition hover:bg-paper"
                  >
                    <span
                      className={cx(
                        "grid size-4 shrink-0 place-items-center rounded-full",
                        c.done ? "bg-ink text-white" : "border border-dashed border-ink-4",
                      )}
                    >
                      {c.done && <Check className="size-2.5" strokeWidth={3.5} />}
                    </span>
                    <span
                      className={cx(
                        "flex-1 text-[13.5px]",
                        c.done ? "text-ink-4 line-through" : "text-ink",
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
