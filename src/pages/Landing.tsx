export { default } from "./home/Home";
import { CREATORS, creatorPage } from "../data/sample";

export function FakeQr({ size = 96, color = "#191827" }: { size?: number; color?: string }) {
  const n = 21;
  const cells: [number, number][] = [];
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const finder = (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
      if (finder) continue;
      if ((x * 7 + y * 13 + x * y) % 5 < 2) cells.push([x, y]);
    }
  const finder = (fx: number, fy: number) => (
    <g key={`${fx}${fy}`}>
      <rect x={fx} y={fy} width="7" height="7" rx="1.6" fill={color} />
      <rect x={fx + 1} y={fy + 1} width="5" height="5" rx="1" fill="#fff" />
      <rect x={fx + 2} y={fy + 2} width="3" height="3" rx=".6" fill={color} />
    </g>
  );
  return (
    <svg viewBox={`0 0 ${n} ${n}`} width={size} height={size} aria-label="QR code">
      {cells.map(([x, y]) => (
        <rect
          key={`${x}-${y}`}
          x={x + 0.08}
          y={y + 0.08}
          width=".84"
          height=".84"
          rx=".25"
          fill={color}
        />
      ))}
      {finder(0, 0)}
      {finder(14, 0)}
      {finder(0, 14)}
    </svg>
  );
}

const TEMPLATE_CREATORS: Record<string, string> = {
  aurora: "marcuslee",
  lavender: "linahaddad",
  midnight: "leocodes",
  sunset: "avabloom",
  ocean: "priyalearns",
  clean: "danielokafor",
  neon: "kaiplays",
  elegant: "sofialens",
};

export function templatePage(themeId: string) {
  const c = CREATORS.find((x) => x.handle === TEMPLATE_CREATORS[themeId]) ?? CREATORS[0];
  return creatorPage({ ...c, themeId });
}
