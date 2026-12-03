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
    // Monotone-safe tangents: flatten slope at local peaks/valleys (e.g. 0) so curve never overshoots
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

/** Zero-dependency smooth SVG AreaTrend (replaces ~450 kB Recharts bundle) */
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

  const vw = 680;
  const vh = height;
  const padL = axis ? 42 : 4;
  const padR = 10;
  const padT = 14;
  const padB = axis ? 28 : 6;
  const plotW = vw - padL - padR;
  const plotH = Math.max(40, vh - padT - padB);

  const maxVal = Math.max(
    1,
    ...data.flatMap((row) => series.map((s) => Number(row[s.key]) || 0)),
  );
  const niceMax = maxVal <= 4 ? Math.ceil(maxVal) : Math.ceil(maxVal / 4) * 4;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const xFor = (i: number) =>
    data.length <= 1 ? padL + plotW / 2 : padL + (i / (data.length - 1)) * plotW;
  const yFor = (v: number) => padT + plotH - (Math.max(0, v) / niceMax) * plotH;

  const labelStep = Math.max(1, Math.ceil(data.length / 7));
  const activeRow = hoverIdx !== null ? data[hoverIdx] : null;
  const activeX = hoverIdx !== null ? xFor(hoverIdx) : 0;

  return (
    <div
      className="relative w-full select-none"
      style={{ height }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <svg
        viewBox={`0 0 ${vw} ${vh}`}
        preserveAspectRatio="none"
        className="block size-full overflow-visible"
      >
        <defs>
          {series.map((s) => (
            <linearGradient key={s.key} id={`${id}${s.key}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={0.32} />
              <stop offset="100%" stopColor={s.color} stopOpacity={0} />
            </linearGradient>
          ))}
        </defs>

        {axis &&
          ticks.map((t) => {
            const y = padT + plotH * (1 - t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  x2={vw - padR}
                  y1={y}
                  y2={y}
                  stroke="#EEEBF7"
                  strokeDasharray="4 4"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fill="#8E8BA6"
                  fontSize="11"
                  fontWeight="500"
                >
                  {fmt(Math.round(niceMax * t))}
                </text>
              </g>
            );
          })}

        {axis &&
          data.map((row, i) => {
            if (i % labelStep !== 0 && i !== data.length - 1) return null;
            return (
              <text
                key={`${row.label}-${i}`}
                x={xFor(i)}
                y={vh - 6}
                textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"}
                fill="#8E8BA6"
                fontSize="11"
                fontWeight="500"
              >
                {row.label}
              </text>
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
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>
          );
        })}

        {hoverIdx !== null && activeRow && (
          <g pointerEvents="none">
            <line
              x1={activeX}
              x2={activeX}
              y1={padT}
              y2={padT + plotH}
              stroke="#B19FFC"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            {series.map((s) => (
              <circle
                key={s.key}
                cx={activeX}
                cy={yFor(Number(activeRow[s.key]) || 0)}
                r="5"
                fill={s.color}
                stroke="#fff"
                strokeWidth="2.5"
              />
            ))}
          </g>
        )}

        {/* Invisible hit columns for crisp 60fps hover */}
        {data.map((row, i) => {
          const colW = data.length > 0 ? plotW / data.length : plotW;
          const x = Math.max(padL, xFor(i) - colW / 2);
          return (
            <rect
              key={`hit-${i}`}
              x={x}
              y={padT}
              width={Math.max(6, colW)}
              height={plotH}
              fill="transparent"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
      </svg>

      {hoverIdx !== null && activeRow && (
        <div
          className="pointer-events-none absolute top-2 z-20 rounded-xl border border-white/10 bg-ink px-3 py-2 text-white shadow-xl"
          style={{
            left: `${Math.min(78, Math.max(6, (activeX / vw) * 100))}%`,
            transform: activeX / vw > 0.65 ? "translateX(-100%)" : "translateX(8px)",
          }}
        >
          <p className="mb-1 text-[11px] font-semibold text-white/60">{activeRow.label}</p>
          {series.map((s) => (
            <p key={s.key} className="flex items-center gap-2 text-[12.5px] font-semibold">
              <span className="size-2 rounded-full" style={{ background: s.color }} />
              <span className="text-white/75 capitalize">{s.name}</span>
              <span className="ml-auto pl-3 tabular-nums">
                {(Number(activeRow[s.key]) || 0).toLocaleString()}
              </span>
            </p>
          ))}
        </div>
      )}
    </div>
  );
});

/** Zero-dependency crisp SVG BarTrend */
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
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const vw = 540;
  const vh = height;
  const padL = 40;
  const padR = 8;
  const padT = 12;
  const padB = 26;
  const plotW = vw - padL - padR;
  const plotH = Math.max(40, vh - padT - padB);

  const maxVal = Math.max(1, ...data.map((r) => Number(r[dataKey]) || 0));
  const niceMax = maxVal <= 4 ? Math.ceil(maxVal) : Math.ceil(maxVal / 4) * 4;
  const ticks = [0, 0.25, 0.5, 0.75, 1];
  const slotW = data.length > 0 ? plotW / data.length : plotW;
  const barW = Math.max(4, Math.min(28, slotW * 0.65));
  const labelStep = Math.max(1, Math.ceil(data.length / 7));
  const activeRow = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div
      className="relative w-full select-none"
      style={{ height }}
      onMouseLeave={() => setHoverIdx(null)}
    >
      <svg viewBox={`0 0 ${vw} ${vh}`} preserveAspectRatio="none" className="block size-full">
        <defs>
          <linearGradient id={`${id}bar`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors[0]} />
            <stop offset="100%" stopColor={colors[1]} />
          </linearGradient>
        </defs>
        {ticks.map((t) => {
          const y = padT + plotH * (1 - t);
          return (
            <g key={t}>
              <line x1={padL} x2={vw - padR} y1={y} y2={y} stroke="#EEEBF7" strokeDasharray="4 4" />
              <text x={padL - 8} y={y + 4} textAnchor="end" fill="#8E8BA6" fontSize="11" fontWeight="500">
                {fmt(Math.round(niceMax * t))}
              </text>
            </g>
          );
        })}
        {data.map((row, i) => {
          const val = Math.max(0, Number(row[dataKey]) || 0);
          const h = (val / niceMax) * plotH;
          const cx = padL + slotW * i + slotW / 2;
          const x = cx - barW / 2;
          const y = padT + plotH - h;
          return (
            <g key={`${row.label}-${i}`} onMouseEnter={() => setHoverIdx(i)}>
              <rect x={padL + slotW * i} y={padT} width={slotW} height={plotH} fill="transparent" />
              {hoverIdx === i && (
                <rect
                  x={padL + slotW * i + 2}
                  y={padT}
                  width={Math.max(2, slotW - 4)}
                  height={plotH}
                  rx="6"
                  fill="rgba(114,87,245,.07)"
                />
              )}
              {h > 0 && (
                <rect x={x} y={y} width={barW} height={h} rx="5" fill={`url(#${id}bar)`} />
              )}
              {(i % labelStep === 0 || i === data.length - 1) && (
                <text x={cx} y={vh - 6} textAnchor="middle" fill="#8E8BA6" fontSize="11" fontWeight="500">
                  {row.label}
                </text>
              )}
            </g>
          );
        })}
      </svg>

      {hoverIdx !== null && activeRow && (
        <div
          className="pointer-events-none absolute top-2 z-20 rounded-xl border border-white/10 bg-ink px-3 py-2 text-white shadow-xl"
          style={{
            left: `${Math.min(76, Math.max(8, ((padL + slotW * hoverIdx) / vw) * 100))}%`,
          }}
        >
          <p className="mb-1 text-[11px] font-semibold text-white/60">{activeRow.label}</p>
          <p className="flex items-center gap-2 text-[12.5px] font-semibold">
            <span className="size-2 rounded-full" style={{ background: colors[0] }} />
            <span className="text-white/75 capitalize">{name}</span>
            <span className="ml-auto pl-3 tabular-nums">
              {(Number(activeRow[dataKey]) || 0).toLocaleString()}
            </span>
          </p>
        </div>
      )}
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
