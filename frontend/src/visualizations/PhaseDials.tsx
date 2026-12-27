/** One dial per basis state: disc radius = |amplitude|, needle = complex phase. */
import { abs, arg, format } from '../quantum/complex';
import { basisLabel, numQubits, type State } from '../quantum/state';

export function PhaseDials({ state }: { state: State }) {
  const n = numQubits(state);
  const max = Math.max(...state.map(abs), 1e-9);
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(3.5rem,1fr))] gap-2">
      {state.map((a, i) => {
        const r = (abs(a) / max) * 20;
        const phase = arg(a);
        return (
          <figure key={i} className="m-0 text-center">
            <svg viewBox="0 0 48 48" className="mx-auto h-12 w-12" role="img" aria-label={`Amplitude ${format(a)}`}>
              <circle cx="24" cy="24" r="21" fill="none" stroke="rgb(148 163 255 / .3)" />
              {r > 0.3 && (
                <>
                  <circle cx="24" cy="24" r={r} fill={`hsl(${((phase * 180) / Math.PI + 360) % 360} 80% 60% / .45)`} />
                  <line x1="24" y1="24" x2={24 + r * Math.cos(phase)} y2={24 - r * Math.sin(phase)} stroke="#fff" strokeWidth="2" />
                </>
              )}
            </svg>
            <figcaption className="font-mono text-[0.65rem] text-indigo-300">|{basisLabel(i, n)}⟩</figcaption>
          </figure>
        );
      })}
    </div>
  );
}
