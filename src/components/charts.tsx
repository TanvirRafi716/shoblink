import { memo, useId, type ReactNode } from "react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export const fmt = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K`
      : `${n}`;

const useSafeId = () => useId().replace(/[^a-zA-Z0-9]/g, "");

type TipEntry = {
  name?: string | number;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: { color?: string };
};

function ChartTip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: readonly TipEntry[];
  label?: ReactNode;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border border-white/10 bg-ink px-3.5 py-2.5 text-white shadow-xl">
      {label && <p className="mb-1.5 text-[11px] font-semibold text-white/55">{label}</p>}
      {payload.map((p) => (
        <p
          key={String(p.dataKey ?? p.name)}
          className="flex items-center gap-2 text-[13px] font-semibold"
        >
          <span
            className="size-2 rounded-full"
            style={{ background: p.color ?? p.payload?.color }}
          />
          <span className="text-white/70 capitalize">{p.name}</span>
          <span className="ml-auto pl-3 tabular-nums">
            {typeof p.value === "number" ? p.value.toLocaleString() : p.value}
          </span>
        </p>
      ))}
    </div>
  );
}

const axisTick = { fill: "#8E8BA6", fontSize: 12, fontWeight: 500 };

type Row = { label: string } & Record<string, string | number>;

export const AreaTrend = memo(function AreaTrend({
  data,
  series,
  height = 260,
  axis = true,
}: {
  data: Row[];
  series: { key: string; color: string; name: string }[];
  height?: number;
  axis?: boolean;
}) {
  const id = useSafeId();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 10, right: 6, left: axis ? -14 : 0, bottom: 0 }}>
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`${id}${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.35} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>
        {axis && <CartesianGrid vertical={false} stroke="#EEEBF7" strokeDasharray="4 4" />}
        {axis && (
          <XAxis
            dataKey="label"
            tickLine={false}
            axisLine={false}
            tick={axisTick}
            minTickGap={28}
            tickMargin={10}
          />
        )}
        {axis && (
          <YAxis tickLine={false} axisLine={false} tick={axisTick} tickFormatter={fmt} width={48} />
        )}
        <Tooltip
          isAnimationActive={false}
          content={(p) => (
            <ChartTip
              active={p.active}
              payload={p.payload as readonly TipEntry[]}
              label={p.label as ReactNode}
            />
          )}
          cursor={{ stroke: "#B19FFC", strokeWidth: 1.5, strokeDasharray: "4 4" }}
        />
        {series.map((s) => (
          <Area
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2.5}
            fill={`url(#${id}${s.key})`}
            activeDot={{ r: 5, strokeWidth: 3, stroke: "#fff" }}
            isAnimationActive={false}
          />
        ))}
      </AreaChart>
    </ResponsiveContainer>
  );
});

export const BarTrend = memo(function BarTrend({
  data,
  dataKey,
  name,
  height = 240,
  colors = ["#7257F5", "#477BFF"],
}: {
  data: Row[];
  dataKey: string;
  name: string;
  height?: number;
  colors?: [string, string];
}) {
  const id = useSafeId();
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart
        data={data}
        margin={{ top: 10, right: 6, left: -14, bottom: 0 }}
        barCategoryGap="22%"
      >
        <defs>
          <linearGradient id={`${id}bar`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="100%" stopColor={colors[1]} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} stroke="#EEEBF7" strokeDasharray="4 4" />
        <XAxis
          dataKey="label"
          tickLine={false}
          axisLine={false}
          tick={axisTick}
          minTickGap={20}
          tickMargin={10}
        />
        <YAxis tickLine={false} axisLine={false} tick={axisTick} tickFormatter={fmt} width={48} />
        <Tooltip
          isAnimationActive={false}
          content={(p) => (
            <ChartTip
              active={p.active}
              payload={p.payload as readonly TipEntry[]}
              label={p.label as ReactNode}
            />
          )}
          cursor={{ fill: "rgba(114,87,245,.07)", radius: 8 }}
        />
        <Bar
          dataKey={dataKey}
          name={name}
          fill={`url(#${id}bar)`}
          radius={[7, 7, 3, 3]}
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
});

export const Donut = memo(function Donut({
  data,
  size = 180,
  thickness = 22,
  center,
}: {
  data: { name: string; value: number; color: string }[];
  size?: number;
  thickness?: number;
  center?: ReactNode;
}) {
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={size / 2 - thickness}
            outerRadius={size / 2}
            paddingAngle={2.5}
            cornerRadius={6}
            stroke="none"
            startAngle={90}
            endAngle={-270}
            isAnimationActive={false}
          >
            {data.map((d) => (
              <Cell key={d.name} fill={d.color} />
            ))}
          </Pie>
          <Tooltip
            isAnimationActive={false}
            content={(p) => (
              <ChartTip
                active={p.active}
                payload={(p.payload as readonly TipEntry[])?.map((x) => ({
                  ...x,
                  value: `${x.value}%`,
                }))}
              />
            )}
          />
        </PieChart>
      </ResponsiveContainer>
      {center && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          {center}
        </div>
      )}
    </div>
  );
});

/** Zero-overhead pure inline SVG sparkline (no ResizeObserver or Recharts mount lag) */
export const Sparkline = memo(function Sparkline({
  values,
  color,
  height = 36,
}: {
  values: number[];
  color: string;
  height?: number;
}) {
  const id = useSafeId();
  if (!values.length) return null;
  const w = 160;
  const h = height;
  const max = Math.max(...values, 1);
  const min = Math.min(...values, 0);
  const span = max - min || 1;
  const step = values.length > 1 ? w / (values.length - 1) : w;

  const pts = values.map((v, i) => {
    const x = i * step;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  const line = pts.join(" ");
  const area = `0,${h} ${line} ${w},${h}`;

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      preserveAspectRatio="none"
      className="block w-full overflow-visible"
      style={{ height }}
      aria-hidden
    >
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity={0.28} />
          <stop offset="100%" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <polygon points={area} fill={`url(#${id}s)`} />
      <polyline
        points={line}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
});
