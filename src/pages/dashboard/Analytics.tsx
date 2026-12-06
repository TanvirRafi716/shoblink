import { useEffect, useMemo, useState } from "react";
import { Download, Eye, Monitor, MousePointerClick, Percent, Smartphone, Tablet, Users } from "lucide-react";
import { useApp } from "../../store";
import { api, type AnalyticsPayload } from "../../lib/api";
import { Button, Card, CardHeader, Select, Tabs } from "../../components/ui";
import { AreaTrend, BarTrend, Donut } from "../../components/charts";
import { PLATFORMS, PlatformIcon } from "../../components/icons";
import { KpiStrip, seriesValue, type StatItem } from "./Overview";
import { PageHeader } from "./Dashboard";

const SOURCE_COLORS = ["#0F766E", "#2563EB", "#EA580C", "#14B8A6", "#38BDF8"];

export default function Analytics() {
  const { links, toast } = useApp();
  const [range, setRange] = useState<"7" | "30" | "90">("30");
  const [linkSort, setLinkSort] = useState<"clicks" | "ctr">("clicks");
  const [analytics, setAnalytics] = useState<AnalyticsPayload | null>(() =>
    api.getCachedAnalytics(30),
  );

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
  const totalClicks = analytics?.totalClicks ?? localTotalClicks;
  const ctr = analytics?.ctr ?? (totalViews > 0 ? Number(((totalClicks / totalViews) * 100).toFixed(1)) : 0);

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

  const top = useMemo(() => {
    const rows = links.map((l) => ({
      ...l,
      ctr: totalViews > 0 ? Number(((l.clicks / totalViews) * 100).toFixed(1)) : 0,
    }));
    return rows.sort((a, b) => (linkSort === "clicks" ? b.clicks - a.clicks : b.ctr - a.ctr));
  }, [links, totalViews, linkSort]);

  const maxClicks = Math.max(1, ...top.map((t) => t.clicks));

  const stats: StatItem[] = [
    { key: "views", label: "Page views", value: totalViews.toLocaleString(), delta: `${range}d`, icon: Eye, color: "#0F766E", tint: "" },
    { key: "clicks", label: "Total clicks", value: totalClicks.toLocaleString(), delta: "All time", icon: MousePointerClick, color: "#2563EB", tint: "" },
    { key: "visitors", label: "Active links", value: links.filter((l) => l.enabled).length.toLocaleString(), delta: `${links.length} total`, icon: Users, color: "#EA580C", tint: "" },
    { key: "ctr", label: "Click-through rate", value: `${ctr}%`, delta: `${range}d`, icon: Percent, color: "#14B8A6", tint: "" },
  ];

  // Real device percentages
  const deviceMap = new Map((analytics?.devices ?? []).map((d) => [d.device, d.cnt]));
  const totalDev = Array.from(deviceMap.values()).reduce((a, b) => a + b, 0);
  const devices = [
    { name: "Mobile", color: "#0F766E", value: totalDev ? Math.round(((deviceMap.get("Mobile") ?? 0) / totalDev) * 100) : 0 },
    { name: "Desktop", color: "#2563EB", value: totalDev ? Math.round(((deviceMap.get("Desktop") ?? 0) / totalDev) * 100) : 0 },
    { name: "Tablet", color: "#EA580C", value: totalDev ? Math.round(((deviceMap.get("Tablet") ?? 0) / totalDev) * 100) : 0 },
  ];

  // Real traffic sources
  const rawSources = analytics?.sources ?? [];
  const totalSrc = rawSources.reduce((a, b) => a + b.cnt, 0);
  const trafficSources = rawSources.map((s, i) => ({
    name: s.referrer,
    value: totalSrc ? Math.round((s.cnt / totalSrc) * 100) : 0,
    color: SOURCE_COLORS[i % SOURCE_COLORS.length],
  }));

  const exportCsv = () => {
    const header = "Title,URL,Clicks,CTR(%)\n";
    const rows = top
      .map((l) => `"${l.title.replace(/"/g, '""')}","${l.url.replace(/"/g, '""')}",${l.clicks},${l.ctr}`)
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `shoblink-analytics-${range}d.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast("Analytics exported as CSV");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Analytics"
        sub="Real-time views and clicks from your public Shob Link page."
        actions={
          <>
            <Tabs
              value={range}
              onChange={setRange}
              items={[
                { value: "7", label: "7D" },
                { value: "30", label: "30D" },
                { value: "90", label: "90D" },
              ]}
            />
            <Button variant="secondary" onClick={exportCsv}>
              <Download className="size-4" /> Export CSV
            </Button>
          </>
        }
      />
      <div className="-mt-1">
        <KpiStrip
          stats={stats}
          seriesFor={(s) => data.slice(-14).map((d) => seriesValue(s.key, d))}
        />
      </div>

      <div className="grid gap-6 2xl:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Views over time" subtitle="Real daily page views" />
          <div className="mt-5">
            <AreaTrend
              data={data}
              series={[{ key: "views", color: "#0F766E", name: "Views" }]}
              height={280}
            />
          </div>
        </Card>
        <Card className="p-5 sm:p-6">
          <CardHeader title="Clicks over time" subtitle="Real link clicks per day" />
          <div className="mt-5">
            <BarTrend
              data={range === "90" ? data.filter((_, i) => i % 3 === 0) : data}
              dataKey="clicks"
              name="Clicks"
              height={280}
              colors={["#2563EB", "#38BDF8"]}
            />
          </div>
        </Card>
      </div>

      <Card className="p-5 sm:p-6">
        <CardHeader
          title="Link performance"
          subtitle={`${top.length} links tracked`}
          action={
            <Select<"clicks" | "ctr">
              value={linkSort}
              onChange={setLinkSort}
              className="w-40"
              options={[
                { value: "clicks", label: "Sort by clicks" },
                { value: "ctr", label: "Sort by CTR" },
              ]}
            />
          }
        />
        {top.length === 0 ? (
          <div className="py-10 text-center text-sm text-ink-3">
            Add your first link in the Links tab to track clicks.
          </div>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left">
              <thead>
                <tr className="font-mono text-[11px] tracking-[.06em] text-ink-3 uppercase">
                  <th className="pb-3 pl-2 font-normal">#</th>
                  <th className="pb-3 font-normal">Link</th>
                  <th className="w-[34%] pb-3 font-normal">Clicks</th>
                  <th className="pr-2 pb-3 text-right font-normal">CTR</th>
                </tr>
              </thead>
              <tbody>
                {top.map((l, i) => (
                  <tr key={l.id} className="border-t border-line">
                    <td className="py-3.5 pl-2 font-mono text-xs text-ink-4">
                      {String(i + 1).padStart(2, "0")}
                    </td>
                    <td className="py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className="grid size-9 shrink-0 place-items-center rounded-xl text-white"
                          style={{ background: PLATFORMS[l.platform].color }}
                        >
                          <PlatformIcon platform={l.platform} className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-ink">{l.title}</p>
                          <p className="truncate text-xs text-ink-3">{l.url}</p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 pr-4">
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line-2">
                          <div
                            className="h-full rounded-full bg-brand-500 transition-all duration-700"
                            style={{ width: `${(l.clicks / maxClicks) * 100}%` }}
                          />
                        </div>
                        <span className="w-14 text-right text-sm font-medium tabular-nums">
                          {l.clicks.toLocaleString()}
                        </span>
                      </div>
                    </td>
                    <td className="py-3.5 pr-2 text-right">
                      <span className="font-mono text-xs text-ink-2">{l.ctr}%</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-5 sm:p-6">
          <CardHeader title="Traffic sources" subtitle="Where visitors come from" />
          {trafficSources.length === 0 ? (
            <div className="py-12 text-center text-sm text-ink-3">
              No visitor referrers recorded yet.
            </div>
          ) : (
            <div className="mt-5 flex flex-col items-center gap-6 sm:flex-row">
              <Donut
                data={trafficSources}
                size={180}
                center={
                  <div>
                    <p className="text-2xl font-semibold tracking-tight">{trafficSources[0].value}%</p>
                    <p className="text-xs text-ink-3">{trafficSources[0].name}</p>
                  </div>
                }
              />
              <ul className="w-full space-y-2.5">
                {trafficSources.map((t) => (
                  <li key={t.name} className="flex items-center gap-2.5 text-sm">
                    <span className="size-2.5 rounded-full" style={{ background: t.color }} />
                    <span className="flex-1 text-ink-2">{t.name}</span>
                    <span className="font-mono text-xs tabular-nums">{t.value}%</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </Card>

        <Card className="p-5 sm:p-6">
          <CardHeader title="Devices" subtitle="How visitors browse your page" />
          <div className="mt-6 grid grid-cols-3 gap-3">
            {devices.map((d, i) => {
              const I = [Smartphone, Monitor, Tablet][i];
              return (
                <div key={d.name} className="rounded-2xl border border-line p-4">
                  <I className="size-4 text-ink-3" />
                  <p className="mt-6 text-2xl font-semibold tracking-tight tabular-nums">
                    {d.value}%
                  </p>
                  <p className="flex items-center gap-1.5 text-xs text-ink-3">
                    <span className="size-1.5 rounded-full" style={{ background: d.color }} />
                    {d.name}
                  </p>
                </div>
              );
            })}
          </div>
          <div className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full bg-line-2">
            {devices.map((d) => (
              <div
                key={d.name}
                style={{ width: `${d.value}%`, background: d.color }}
                className="h-full first:rounded-l-full last:rounded-r-full"
              />
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}
