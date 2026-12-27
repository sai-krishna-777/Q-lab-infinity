/** Signed bar chart of real amplitudes, with the mean line used by Grover's diffusion step. */
import { useElementWidth } from '../hooks/useElementWidth';

export function AmplitudeBars({ values, highlight = [], labels, height = 220 }: {
  values: number[]; highlight?: number[]; labels: string[]; height?: number;
}) {
  const [ref, width] = useElementWidth<HTMLDivElement>(600);
  const w = Math.max(220, width);
  const max = Math.max(0.05, ...values.map(Math.abs)) * 1.1;
  const zero = height / 2;
  const scale = (height / 2 - 14) / max;
  const step = (w - 34) / values.length;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  return (
    <div ref={ref} className="min-w-0">
      <svg width={w} height={height + 14} className="block max-w-full" role="img" aria-label="Amplitude of each basis state">
        {[max, max / 2, 0, -max / 2, -max].map((t) => (
          <g key={t}>
            <line x1="32" x2={w} y1={zero - t * scale} y2={zero - t * scale} stroke={t === 0 ? '#93a4d9' : 'rgb(148 163 255 / .12)'} />
            <text x="28" y={zero - t * scale + 3} fontSize="9" fill="#93a4d9" textAnchor="end">{t.toFixed(2)}</text>
          </g>
        ))}
        {values.map((v, i) => (
          <rect key={i} x={34 + i * step + step * 0.1} width={Math.max(1, step * 0.8)}
            y={v >= 0 ? zero - v * scale : zero} height={Math.max(0.5, Math.abs(v) * scale)}
            fill={highlight.includes(i) ? '#e879f9' : '#22d3ee'}>
            <title>{`|${labels[i]}⟩: ${v.toFixed(4)}`}</title>
          </rect>
        ))}
        <line x1="32" x2={w} y1={zero - mean * scale} y2={zero - mean * scale} stroke="#facc15" strokeDasharray="5 4" />
        {step >= 18 && labels.map((label, i) => (
          <text key={label} x={34 + i * step + step / 2} y={height + 10} fontSize={step < 30 ? 8 : 10}
            fill={highlight.includes(i) ? '#f0abfc' : '#93a4d9'} textAnchor="middle" fontFamily="monospace">
            {step < label.length * 6 ? i : label}
          </text>
        ))}
      </svg>
      <p className="text-xs text-indigo-300">
        <span className="text-fuchsia-300">■ marked</span> · <span className="text-cyan-300">■ other</span> · <span className="text-yellow-300">┄ mean amplitude</span>
      </p>
    </div>
  );
}
