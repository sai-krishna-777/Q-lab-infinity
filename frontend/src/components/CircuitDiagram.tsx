/** SVG circuit drawing shared by the editor (as its visual layer) and the algorithm pages. */
import { columnCount, span, type Circuit, type Op } from '../quantum/circuit';
import { GATES } from '../quantum/gates';

export const CELL = 52;
export const LEFT = 44;

/** "π/2", "−π/4" or a decimal. */
export function formatAngle(theta: number): string {
  if (Math.abs(theta) < 1e-9) return '0';
  for (const d of [1, 2, 3, 4, 6, 8, 16, 32]) {
    const k = (theta / Math.PI) * d;
    if (Math.abs(k - Math.round(k)) < 1e-9 && Math.abs(Math.round(k)) <= 64) {
      const n = Math.round(k);
      const head = n === 1 ? '' : n === -1 ? '−' : String(n);
      return `${head}π${d === 1 ? '' : `/${d}`}`;
    }
  }
  return theta.toFixed(2);
}

const x = (column: number) => LEFT + column * CELL + CELL / 2;
const y = (qubit: number) => qubit * CELL + CELL / 2;

function Box({ op, qubit }: { op: Op; qubit: number }) {
  const info = GATES[op.gate];
  return (
    <g>
      <rect x={x(op.column) - 19} y={y(qubit) - 19} width="38" height="38" rx="8" fill="#1b2560" stroke="#22d3ee" />
      <text x={x(op.column)} y={y(qubit) + (info.hasAngle ? -1 : 5)} textAnchor="middle" fill="#fff" fontSize="14" fontWeight="600">{op.gate}</text>
      {info.hasAngle && <text x={x(op.column)} y={y(qubit) + 13} textAnchor="middle" fill="#a5f3fc" fontSize="9">{formatAngle(op.theta ?? 0)}</text>}
    </g>
  );
}

function Gate({ op }: { op: Op }) {
  if (op.qubits.length === 1) return <Box op={op} qubit={op.qubits[0]!} />;
  const [a, b] = op.qubits as [number, number];
  const [lo, hi] = span(op.qubits);
  const cx = x(op.column);
  const dot = (q: number) => <circle cx={cx} cy={y(q)} r="6" fill="#a78bfa" />;
  return (
    <g>
      <line x1={cx} x2={cx} y1={y(lo)} y2={y(hi)} stroke="#a78bfa" strokeWidth="2" />
      {op.gate === 'CNOT' && (
        <>
          {dot(a)}
          <circle cx={cx} cy={y(b)} r="13" fill="#0a1030" stroke="#a78bfa" strokeWidth="2" />
          <path d={`M${cx - 13} ${y(b)}H${cx + 13}M${cx} ${y(b) - 13}V${y(b) + 13}`} stroke="#a78bfa" strokeWidth="2" />
        </>
      )}
      {op.gate === 'SWAP' && [a, b].map((q) => (
        <path key={q} d={`M${cx - 9} ${y(q) - 9}l18 18M${cx + 9} ${y(q) - 9}l-18 18`} stroke="#a78bfa" strokeWidth="3" />
      ))}
      {(op.gate === 'CZ' || op.gate === 'CP') && <>{dot(a)}{dot(b)}</>}
      {op.gate === 'CP' && (
        <text x={cx + 8} y={(y(lo) + y(hi)) / 2 + 3} fill="#c4b5fd" fontSize="9" stroke="#0a1030" strokeWidth="3" paintOrder="stroke">{formatAngle(op.theta ?? 0)}</text>
      )}
    </g>
  );
}

export function CircuitDiagram({ circuit, columns, highlight, dimAfter }: {
  circuit: Circuit; columns?: number; highlight?: string | null;
  /** Gates in this column or later are faded (used for step execution). */
  dimAfter?: number;
}) {
  const cols = columns ?? Math.max(1, columnCount(circuit));
  const width = LEFT + cols * CELL;
  const height = circuit.numQubits * CELL;
  return (
    <svg width={width} height={height} className="block" role="img"
      aria-label={`Circuit with ${circuit.numQubits} qubits and ${circuit.ops.length} gates`}>
      {Array.from({ length: circuit.numQubits }, (_, q) => (
        <g key={q}>
          <text x="4" y={y(q) + 4} fill="#93a4d9" fontSize="12" fontFamily="monospace">q{q}</text>
          <line x1={LEFT - 10} x2={width} y1={y(q)} y2={y(q)} stroke="rgb(148 163 255 / .4)" />
        </g>
      ))}
      {circuit.ops.map((op) => (
        <g key={op.id} opacity={dimAfter !== undefined && op.column >= dimAfter ? 0.3 : 1}>
          {highlight === op.id && (
            <rect x={x(op.column) - 24} y={y(span(op.qubits)[0]) - 24} width="48"
              height={(span(op.qubits)[1] - span(op.qubits)[0]) * CELL + 48} rx="10"
              fill="rgb(34 211 238 / .18)" stroke="#67e8f9" strokeDasharray="4 3" />
          )}
          <Gate op={op} />
        </g>
      ))}
    </svg>
  );
}
