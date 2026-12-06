import { memo, useId, useState, type ReactNode } from "react";

export const fmt = (n: number) =>
  n >= 1_000_000
    ? `${(n / 1_000_000).toFixed(1)}M`
    : n >= 1000
      ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}K`
      : `${n}`;

const useSafeId = () => useId().replace(/[^a-zA-Z0-9]/g, "");

type Row = { label: string } & Record<string, string | number>;

function smoothPath(points: { x: number; y: number }[], minY: number, maxY: number) {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2 < points.length ? i + 2 : i + 1];
    const m1 = (p1.y - p0.y) * (p2.y - p1.y) <= 0 ? 0 : (p2.y - p0.y) / 6;
    const m2 = (p2.y - p1.y) * (p3.y - p2.y) <= 0 ? 0 : (p3.y - p1.y) / 6;
    const cp1x = p1.x + (p2.x - p1.x) / 3;
    const cp1y = clampY(p1.y + m1);
    const cp2x = p2.x - (p2.x - p1.x) / 3;
    const cp2y = clampY(p2.y - m2);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Crisp zero-dependency AreaTrend — HTML labels (never stretched!) + smooth SVG plot */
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
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const vw = 600;
  const vh = 200;
  const padT = 8;
  const padB = 6;
  const plotH = vh - padT - padB;

  const maxVal = Math.max(
    1,
    ...data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0)),
  );
  const niceMax = maxVal <= 4 ? Math.ceil(maxVal) : Math.ceil(maxVal / 4) * 4;
  const yTicks = [1, 0.75, 0.5, 0.25, 0];

  const xFor = (i: number) =>
    data.length <= 1 ? vw / 2 : (i / (data.length - 1)) * vw;
  const yFor = (v: number) => padT + plotH - (Math.max(0, v) / niceMax) * plotH;

  const xLabels = useMemoLabels(data, 6);
  const activeRow = hoverIdx !== null ? data[hoverIdx] : null;
  const activePct = hoverIdx !== null && data.length > 1 ? (hoverIdx / (data.length - 1)) * 100 : 50;

  return (
    <div
      className="relative flex w-full flex-col select-none"
      style={{ height }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <div className="relative flex min-h-0 flex-1 items-stretch gap-3">
        {/* Crisp native HTML Y-axis labels */}
        {axis && (
          <div className="flex w-9 shrink-0 flex-col justify-between py-1 text-right font-mono text-[11px] font-medium text-ink-3 tabular-nums">
            {yTicks.map((t) => (
              <span key={t}>{fmt(Math.round(niceMax * t))}</span>
            ))}
          </div>
        )}

        {/* Plot area */}
        <div className="relative min-w-0 flex-1">
          <svg
            viewBox={`0 0 ${vw} ${vh}`}
            preserveAspectRatio="none"
            className="block size-full overflow-visible"
          >
            <defs>
              {series.map((s) => (
                <linearGradient key={s.key} id={`${id}${s.key}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={s.color} stopOpacity={0.28} />
                  <stop offset="100%" stopColor={s.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>

            {axis &&
              yTicks.map((t) => {
                const y = padT + plotH * (1 - t);
                return (
                  <line
                    key={t}
                    x1={0}
                    x2={vw}
                    y1={y}
                    y2={y}
                    stroke="#E6ECF4"
                    strokeDasharray="4 4"
                    vectorEffect="non-scaling-stroke"
                  />
                );
              })}

            {series.map((s) => {
              const pts = data.map((row, i) => ({
                x: xFor(i),
                y: yFor(Number(row[s.key]) || 0),
              }));
              if (!pts.length) return null;
              const line = smoothPath(pts, padT, padT + plotH);
              const area = `${line} L ${pts[pts.length - 1].x.toFixed(1)} ${(padT + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(padT + plotH).toFixed(1)} Z`;
              return (
                <g key={s.key}>
                  <path d={area} fill={`url(#${id}${s.key})`} />
                  <path
                    d={line}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    vectorEffect="non-scaling-stroke"
                  />
                </g>
              );
            })}

            {hoverIdx !== null && (
              <line
                x1={xFor(hoverIdx)}
                x2={xFor(hoverIdx)}
                y1={padT}
                y2={padT + plotH}
                stroke="#94A3B8"
                strokeWidth="1.2"
                strokeDasharray="4 4"
                vectorEffect="non-scaling-stroke"
              />
            )}

            {/* Hit columns */}
            {data.map((_, i) => {
              const colW = data.length > 0 ? vw / data.length : vw;
              const x = Math.max(0, xFor(i) - colW / 2);
              return (
                <rect
                  key={`hit-${i}`}
                  x={x}
                  y={0}
                  width={Math.max(6, colW)}
                  height={vh}
                  fill="transparent"
                  onMouseEnter={() => setHoverIdx(i)}
                />
              );
            })}
          </svg>

          {/* Crisp non-stretched hover dot */}
          {hoverIdx !== null &&
            activeRow &&
            series.map((s) => {
              const val = Number(activeRow[s.key]) || 0;
              const topPct = ((yFor(val) / vh) * 100).toFixed(2);
              return (
                <span
                  key={`dot-${s.key}`}
                  className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-sm"
                  style={{ left: `${activePct}%`, top: `${topPct}%`, background: s.color }}
                />
              );
            })}

          {hoverIdx !== null && activeRow && (
            <div
              className="pointer-events-none absolute top-1 z-20 rounded-xl border border-white/10 bg-[#0A1424] px-3 py-2 text-white shadow-xl"
              style={{
                left: `clamp(4px, calc(${activePct}% - 68px), calc(100% - 148px))`,
              }}
            >
              <p className="mb-1 text-[11px] font-semibold text-white/60">{activeRow.label}</p>
              {series.map((s) => (
                <p key={s.key} className="flex items-center gap-2 text-[12.5px] font-semibold">
                  <span className="size-2 rounded-full" style={{ background: s.color }} />
                  <span className="text-white/75 capitalize">{s.name}</span>
                  <span className="ml-auto pl-3 font-mono tabular-nums">
                    {(Number(activeRow[s.key]) || 0).toLocaleString()}
                  </span>
                </p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Crisp native HTML X-axis date labels */}
      {axis && (
        <div className="mt-2.5 flex justify-between pl-12 text-[11.5px] font-medium text-ink-3">
          {xLabels.map((lbl, idx) => (
            <span key={`${lbl}-${idx}`} className="truncate">
              {lbl}
            </span>
          ))}
        </div>
      )}
    </div>
  );
});

function useMemoLabels(data: Row[], maxCount: number) {
  if (data.length <= maxCount) return data.map((d) => d.label);
  const out: string[] = [];
  for (let i = 0; i < maxCount; i++) {
    const idx = Math.round((i / (maxCount - 1)) * (data.length - 1));
    out.push(data[idx].label);
  }
  return out;
}

/** Crisp zero-dependency BarTrend — HTML labels (never stretched!) + smooth bars */
export const BarTrend = memo(function BarTrend({
  data,
  dataKey,
  name,
  height = 240,
  colors = ["#0F766E", "#38BDF8"],
}: {
  data: Row[];
  dataKey: string;
  name: string;
  height?: number;
  colors?: [string, string];
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const maxVal = Math.max(1, ...data.map((r) => Number(r[dataKey]) || 0));
  const niceMax = maxVal <= 4 ? Math.ceil(maxVal) : Math.ceil(maxVal / 4) * 4;
  const yTicks = [1, 0.75, 0.5, 0.25, 0];
  const xLabels = useMemoLabels(data, 6);
  const activeRow = hoverIdx !== null ? data[hoverIdx] : null;
  const activePct = hoverIdx !== null && data.length > 0 ? ((hoverIdx + 0.5) / data.length) * 100 : 50;

  return (
    <div
      className="relative flex w-full flex-col select-none"
      style={{ height }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <div className="relative flex min-h-0 flex-1 items-stretch gap-3">
        <div className="flex w-9 shrink-0 flex-col justify-between py-1 text-right font-mono text-[11px] font-medium text-ink-3 tabular-nums">
          {yTicks.map((t) => (
            <span key={t}>{fmt(Math.round(niceMax * t))}</span>
          ))}
        </div>

        <div className="relative flex min-w-0 flex-1 items-end gap-1.5 border-b border-[#E6ECF4] pb-px">
          {/* Horizontal subtle dashed guides */}
          <div className="pointer-events-none absolute inset-0 flex flex-col justify-between">
            {yTicks.slice(0, 4).map((t) => (
              <span key={t} className="block w-full border-t border-dashed border-[#E6ECF4]" />
            ))}
          </div>

          {data.map((row, i) => {
            const val = Math.max(0, Number(row[dataKey]) || 0);
            const pct = (val / niceMax) * 100;
            return (
              <div
                key={`${row.label}-${i}`}
                onMouseEnter={() => setHoverIdx(i)}
                className="relative z-10 flex h-full flex-1 items-end justify-center rounded-t-lg transition-colors hover:bg-[#0F766E]/[.06]"
              >
                {val > 0 && (
                  <span
                    className="block w-full max-w-[26px] rounded-t-md transition-[height] duration-300"
                    style={{
                      height: `${Math.max(4, pct)}%`,
                      background: `linear-gradient(180deg, ${colors[0]} 0%, ${colors[1]} 100%)`,
                    }}
                  />
                )}
              </div>
            );
          })}

          {hoverIdx !== null && activeRow && (
            <div
              className="pointer-events-none absolute top-1 z-20 rounded-xl border border-white/10 bg-[#0A1424] px-3 py-2 text-white shadow-xl"
              style={{
                left: `clamp(4px, calc(${activePct}% - 68px), calc(100% - 148px))`,
              }}
            >
              <p className="mb-1 text-[11px] font-semibold text-white/60">{activeRow.label}</p>
              <p className="flex items-center gap-2 text-[12.5px] font-semibold">
                <span className="size-2 rounded-full" style={{ background: colors[0] }} />
                <span className="text-white/75 capitalize">{name}</span>
                <span className="ml-auto pl-3 font-mono tabular-nums">
                  {(Number(activeRow[dataKey]) || 0).toLocaleString()}
                </span>
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="mt-2.5 flex justify-between pl-12 text-[11.5px] font-medium text-ink-3">
        {xLabels.map((lbl, idx) => (
          <span key={`${lbl}-${idx}`} className="truncate">
            {lbl}
          </span>
        ))}
      </div>
    </div>
  );
});

/** Zero-dependency crisp SVG Donut */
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
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const total = data.reduce((sum, d) => sum + Math.max(0, d.value), 0) || 1;
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        {data.map((d, i) => {
          const frac = Math.max(0, d.value) / total;
          const dash = Math.max(0, frac * c - (data.length > 1 ? 3 : 0));
          const dashOffset = -offset;
          offset += frac * c;
          return (
            <circle
              key={d.name}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="none"
              stroke={d.color}
              strokeWidth={hoverIdx === i ? thickness + 2 : thickness}
              strokeDasharray={`${dash} ${c}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
              className="transition-[stroke-width] duration-150 cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
              onMouseLeave={() => setHoverIdx(null)}
            />
          );
        })}
      </svg>
      {center && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
          {hoverIdx !== null && data[hoverIdx] ? (
            <div>
              <p className="text-lg font-bold tabular-nums text-ink">{data[hoverIdx].value}%</p>
              <p className="text-[11px] font-medium text-ink-3">{data[hoverIdx].name}</p>
            </div>
          ) : (
            center
          )}
        </div>
      )}
    </div>
  );
});

/** Zero-overhead pure inline SVG sparkline */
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
