/** Lightweight responsive SVG line chart (no charting library needed). */
import { useElementWidth } from '../hooks/useElementWidth';

export interface Series {
  label: string;
  color: string;
  points: [number, number][];
  dashed?: boolean;
  fill?: boolean;
}

const ticks = (lo: number, hi: number, count: number) =>
  Array.from({ length: count + 1 }, (_, i) => lo + ((hi - lo) * i) / count);

const short = (v: number) => {
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 1000 || a < 0.01) return v.toExponential(1);
  return Number(v.toPrecision(3)).toString();
};

export function LineChart({ series, height = 260, xLabel, yLabel, yDomain, xDomain }: {
  series: Series[]; height?: number; xLabel?: string; yLabel?: string;
  yDomain?: [number, number]; xDomain?: [number, number];
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>(600);
  const all = series.flatMap((s) => s.points).filter(([x, y]) => Number.isFinite(x) && Number.isFinite(y));
  if (!all.length) return <div ref={ref} />;
  const [x0, x1] = xDomain ?? [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0]))];
  let [y0, y1] = yDomain ?? [Math.min(0, ...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  if (y1 - y0 < 1e-12) y1 = y0 + 1;
  if (!yDomain) y1 += (y1 - y0) * 0.05;
  const m = { l: 48, r: 10, t: 10, b: 34 };
  const w = Math.max(200, width);
  const X = (x: number) => m.l + ((x - x0) / (x1 - x0 || 1)) * (w - m.l - m.r);
  const Y = (y: number) => height - m.b - ((y - y0) / (y1 - y0)) * (height - m.t - m.b);
  const path = (pts: [number, number][]) =>
    pts.filter(([x, y]) => Number.isFinite(y) && x >= x0 && x <= x1)
      .map(([x, y], i) => `${i ? 'L' : 'M'}${X(x).toFixed(1)},${Y(Math.max(y0, Math.min(y1, y))).toFixed(1)}`)
      .join('');
  return (
    <div ref={ref} className="min-w-0">
      <svg width={w} height={height} role="img" aria-label={`${yLabel ?? 'value'} against ${xLabel ?? 'x'}`} className="block max-w-full">
        {ticks(y0, y1, 4).map((t) => (
          <g key={t}>
            <line x1={m.l} x2={w - m.r} y1={Y(t)} y2={Y(t)} stroke="rgb(148 163 255 / .14)" />
            <text x={m.l - 6} y={Y(t) + 3} textAnchor="end" fontSize="10" fill="#93a4d9">{short(t)}</text>
          </g>
        ))}
        {ticks(x0, x1, w < 420 ? 4 : 6).map((t) => (
          <text key={t} x={X(t)} y={height - m.b + 14} textAnchor="middle" fontSize="10" fill="#93a4d9">{short(t)}</text>
        ))}
        {series.map((s) => (
          <g key={s.label}>
            {s.fill && s.points.length > 1 && (
              <path d={`${path(s.points)}L${X(s.points[s.points.length - 1]![0])},${Y(Math.max(0, y0))}L${X(s.points[0]![0])},${Y(Math.max(0, y0))}Z`} fill={s.color} opacity="0.15" />
            )}
            <path d={path(s.points)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dashed ? '5 4' : undefined} />
          </g>
        ))}
        {xLabel && <text x={(w + m.l) / 2} y={height - 4} textAnchor="middle" fontSize="11" fill="#c3cff5">{xLabel}</text>}
        {yLabel && <text transform={`translate(11 ${height / 2 - 10}) rotate(-90)`} textAnchor="middle" fontSize="11" fill="#c3cff5">{yLabel}</text>}
      </svg>
      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-indigo-200">
        {series.map((s) => (
          <span key={s.label}><i className="mr-1 inline-block h-2 w-4 rounded" style={{ background: s.color }} />{s.label}</span>
        ))}
      </div>
    </div>
  );
}
