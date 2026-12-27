/** Density matrix picture: square size = |ρij|, colour = phase of ρij. */
import { abs, arg, format } from '../quantum/complex';
import type { Matrix } from '../quantum/linalg';

export function DensityHeatmap({ rho, label }: { rho: Matrix; label: string }) {
  const dim = rho.length;
  const n = Math.round(Math.log2(dim));
  const cell = dim > 2 ? 40 : 52;
  const size = 34 + dim * cell;
  const basis = Array.from({ length: dim }, (_, i) => i.toString(2).padStart(n, '0'));
  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${size} ${size}`} style={{ maxWidth: size }} className="w-full" role="img" aria-label={label}>
        {basis.map((b, i) => (
          <g key={b} fontSize="10" fill="#93a4d9" fontFamily="monospace">
            <text x={34 + i * cell + cell / 2} y="22" textAnchor="middle">⟨{b}|</text>
            <text x="30" y={34 + i * cell + cell / 2 + 3} textAnchor="end">|{b}⟩</text>
          </g>
        ))}
        {rho.map((row, i) => row.map((v, j) => {
          const s = Math.min(1, abs(v)) * (cell - 4);
          const hue = ((arg(v) * 180) / Math.PI + 190 + 360) % 360;
          return (
            <g key={`${i}-${j}`}>
              <title>{`ρ[${basis[i]},${basis[j]}] = ${format(v)}`}</title>
              <rect x={34 + j * cell} y={34 + i * cell} width={cell - 1} height={cell - 1} fill="rgb(148 163 255 / .07)" />
              <rect x={34 + j * cell + (cell - s) / 2} y={34 + i * cell + (cell - s) / 2} width={s} height={s} rx="2" fill={`hsl(${hue} 85% 60%)`} />
              <text x={34 + j * cell + cell / 2} y={34 + i * cell + cell / 2 + 3} textAnchor="middle" fontSize="9" fill="#fff" stroke="#050816" strokeWidth="2.5" paintOrder="stroke">
                {format(v, 2)}
              </text>
            </g>
          );
        }))}
      </svg>
      <figcaption className="text-center text-xs text-indigo-300">{label}</figcaption>
    </figure>
  );
}
