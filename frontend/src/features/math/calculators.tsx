/** Calculators for the mathematics behind quantum computing. */
import { useState } from 'react';
import { Button, Callout, Card, MatrixView, ProbabilityBars, Select, Stat, Tex } from '../../components/ui';
import { abs, abs2, add, arg, c, conj, div, format, mul, sub, type Complex } from '../../quantum/complex';
import {
  dagger, det, eig2, eigHermitian, gramSchmidt, inner, isHermitian, isUnitary, kron, matAdd, matMul, matSub,
  norm, outer, trace, type Matrix, type Vector,
} from '../../quantum/linalg';
import { fft } from '../../quantum/fft';
import { parseComplex } from '../../quantum/parser';
import { MatrixInput, grid, parseGrid, type Grid } from './MatrixInput';

const sizes = [2, 3, 4].map((v) => ({ value: v, label: `${v} × ${v}` }));
const vec = (v: Vector) => `( ${v.map((x) => format(x)).join(',  ')} )`;
const Err = ({ text }: { text: string }) => <Callout tone="warn">{text}</Callout>;

function Result({ label, matrix }: { label: string; matrix: Matrix }) {
  return (
    <div className="min-w-0">
      <p className="label">{label}</p>
      <MatrixView matrix={matrix} />
    </div>
  );
}

function ExprField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <label className="block min-w-0">
      <span className="label">{label}</span>
      <input className="field font-mono" value={value} maxLength={200} autoCapitalize="off" autoCorrect="off" spellCheck={false} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

const tryParse = (s: string): Complex | string => {
  try {
    return parseComplex(s);
  } catch (e) {
    return (e as Error).message;
  }
};

export function ComplexNumbers() {
  const [a, setA] = useState('1+i');
  const [b, setB] = useState('e^(i*pi/3)');
  const z = tryParse(a);
  const w = tryParse(b);
  const ok = typeof z !== 'string' && typeof w !== 'string';
  const scaleMax = ok ? Math.max(1.2, abs(z), abs(w), abs(add(z, w)), abs(mul(z, w))) * 1.15 : 1;
  const point = (v: Complex) => [100 + (v.re / scaleMax) * 90, 100 - (v.im / scaleMax) * 90] as const;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Complex arithmetic">
        <div className="grid gap-2 sm:grid-cols-2">
          <ExprField label="z" value={a} onChange={setA} />
          <ExprField label="w" value={b} onChange={setB} />
        </div>
        <p className="mt-1 text-xs text-indigo-400">Accepts + − * / ^, i, pi, e, sqrt(), exp(), sin(), cos().</p>
        {!ok ? <div className="mt-3"><Err text={typeof z === 'string' ? `z: ${z}` : `w: ${w as string}`} /></div> : (
          <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-sm">
            <dt>z + w</dt><dd>{format(add(z, w))}</dd>
            <dt>z − w</dt><dd>{format(sub(z, w))}</dd>
            <dt>z · w</dt><dd>{format(mul(z, w))}</dd>
            <dt>z / w</dt><dd>{abs2(w) === 0 ? 'undefined' : format(div(z, w))}</dd>
            <dt>z*</dt><dd>{format(conj(z))}</dd>
            <dt>|z|, |z|²</dt><dd>{abs(z).toFixed(4)}, {abs2(z).toFixed(4)}</dd>
            <dt>arg z</dt><dd>{((arg(z) * 180) / Math.PI).toFixed(2)}°</dd>
            <dt>polar</dt><dd>{abs(z).toFixed(3)}·e^({arg(z).toFixed(3)}i)</dd>
          </dl>
        )}
        <Tex block math={'z=a+bi=re^{i\\theta},\\quad|z|^2=z^*z,\\quad e^{i\\theta}=\\cos\\theta+i\\sin\\theta'} />
      </Card>
      <Card title="Argand diagram">
        {ok && (
          <svg viewBox="0 0 200 200" className="mx-auto w-full max-w-sm" role="img" aria-label="Complex plane">
            <line x1="5" x2="195" y1="100" y2="100" stroke="#6d7cff" /><line y1="5" y2="195" x1="100" x2="100" stroke="#6d7cff" />
            <circle cx="100" cy="100" r={90 / scaleMax} fill="none" stroke="#a78bfa" strokeDasharray="3 3" />
            {([[z, '#22d3ee', 'z'], [w, '#e879f9', 'w'], [add(z, w), '#4ade80', 'z+w'], [mul(z, w), '#facc15', 'zw']] as const).map(([v, color, name]) => {
              const [x, y] = point(v);
              return (
                <g key={name}>
                  <line x1="100" y1="100" x2={x} y2={y} stroke={color} strokeWidth="1.5" />
                  <circle cx={x} cy={y} r="3" fill={color} />
                  <text x={x + 4} y={y - 4} fontSize="9" fill={color}>{name}</text>
                </g>
              );
            })}
          </svg>
        )}
        <p className="text-center text-xs text-indigo-300">Dashed: the unit circle. Multiplying adds angles and multiplies lengths.</p>
      </Card>
    </div>
  );
}

export function ComplexVectors() {
  const [dim, setDim] = useState(2);
  const [u, setU] = useState<Grid>([['1'], ['i']]);
  const [v, setV] = useState<Grid>([['1'], ['1']]);
  const resize = (n: number) => {
    setDim(n);
    setU(grid(n, 1, u));
    setV(grid(n, 1, v));
  };
  const pu = parseGrid(u);
  const pv = parseGrid(v);
  let body = null;
  if ('error' in pu) body = <Err text={`u: ${pu.error}`} />;
  else if ('error' in pv) body = <Err text={`v: ${pv.error}`} />;
  else {
    const a = pu.matrix.map((r) => r[0]!);
    const b = pv.matrix.map((r) => r[0]!);
    const ip = inner(a, b);
    const zero = norm(a) < 1e-12 || norm(b) < 1e-12;
    body = (
      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="⟨u|v⟩" value={format(ip)} />
          <Stat label="‖u‖, ‖v‖" value={`${norm(a).toFixed(3)}, ${norm(b).toFixed(3)}`} />
          <Stat label="Orthogonal?" value={abs(ip) < 1e-9 ? 'yes' : 'no'} />
          <Stat label="|⟨u|v⟩|² normalised" value={zero ? '—' : (abs2(ip) / (norm(a) * norm(b)) ** 2).toFixed(4)} hint="fidelity / Born probability" />
        </div>
        {!zero && <p className="break-words font-mono text-sm">û = {vec(a.map((x) => c(x.re / norm(a), x.im / norm(a))))}</p>}
        <Result label="Outer product |u⟩⟨v|" matrix={outer(a, b)} />
      </div>
    );
  }
  return (
    <Card title="Complex vectors and inner products">
      <Select label="Dimension" value={dim} onChange={resize} options={[2, 3, 4].map((n) => ({ value: n, label: String(n) }))} />
      <div className="my-3 flex flex-wrap gap-6">
        <MatrixInput label="u" value={u} onChange={setU} />
        <MatrixInput label="v" value={v} onChange={setV} />
      </div>
      <Tex block math={'\\langle u|v\\rangle=\\sum_k u_k^*v_k,\\qquad\\|u\\|=\\sqrt{\\langle u|u\\rangle}'} />
      {body}
    </Card>
  );
}

function useTwoMatrices(first: Grid, second: Grid) {
  const [a, setA] = useState(first);
  const [b, setB] = useState(second);
  const pa = parseGrid(a);
  const pb = parseGrid(b);
  const error = 'error' in pa ? `A: ${pa.error}` : 'error' in pb ? `B: ${pb.error}` : null;
  return { a, b, setA, setB, error, A: 'matrix' in pa ? pa.matrix : [], B: 'matrix' in pb ? pb.matrix : [] };
}

export function MatrixProducts() {
  const [n, setN] = useState(2);
  const { a, b, setA, setB, A, B, error } = useTwoMatrices([['0', '1'], ['1', '0']], [['1', '0'], ['0', '-1']]);
  return (
    <Card title="Matrix multiplication">
      <Select label="Size" value={n} onChange={(k) => { setN(k); setA(grid(k, k, a)); setB(grid(k, k, b)); }} options={sizes} />
      <div className="my-3 flex flex-wrap gap-6"><MatrixInput label="A" value={a} onChange={setA} /><MatrixInput label="B" value={b} onChange={setB} /></div>
      <Tex block math={'(AB)_{ij}=\\sum_kA_{ik}B_{kj}'} />
      {error ? <Err text={error} /> : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Result label="AB" matrix={matMul(A, B)} />
          <Result label="BA" matrix={matMul(B, A)} />
          <Result label="A + B" matrix={matAdd(A, B)} />
          <Result label="[A,B] = AB − BA" matrix={matSub(matMul(A, B), matMul(B, A))} />
        </div>
      )}
    </Card>
  );
}

const PRESETS: Record<string, Grid> = {
  'Pauli Y': [['0', '-i'], ['i', '0']],
  Hadamard: [['1/sqrt(2)', '1/sqrt(2)'], ['1/sqrt(2)', '-1/sqrt(2)']],
  'Phase S': [['1', '0'], ['0', 'i']],
  'Not unitary': [['1', '1'], ['0', '1']],
  Projector: [['0.5', '0.5'], ['0.5', '0.5']],
};

export function HermitianUnitary() {
  const [n, setN] = useState(2);
  const [a, setA] = useState<Grid>(PRESETS['Pauli Y']!);
  const parsed = parseGrid(a);
  return (
    <Card title="Hermitian and unitary matrices">
      <div className="flex flex-wrap items-end gap-2">
        <Select label="Size" value={n} onChange={(k) => { setN(k); setA(grid(k, k, a)); }} options={sizes} />
        {Object.entries(PRESETS).map(([name, g]) => <Button key={name} onClick={() => { setN(2); setA(g); }}>{name}</Button>)}
      </div>
      <div className="my-3"><MatrixInput label="A" value={a} onChange={setA} /></div>
      <Tex block math={'\\text{Hermitian: }A^\\dagger=A\\ \\ (\\text{observables}),\\qquad\\text{Unitary: }A^\\dagger A=I\\ \\ (\\text{gates})'} />
      {'error' in parsed ? <Err text={parsed.error} /> : (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="Hermitian" value={isHermitian(parsed.matrix) ? 'yes' : 'no'} />
            <Stat label="Unitary" value={isUnitary(parsed.matrix) ? 'yes' : 'no'} />
            <Stat label="Trace" value={format(trace(parsed.matrix))} />
            <Stat label="Determinant" value={format(det(parsed.matrix))} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Result label="A†" matrix={dagger(parsed.matrix)} />
            <Result label="A†A" matrix={matMul(dagger(parsed.matrix), parsed.matrix)} />
          </div>
        </div>
      )}
    </Card>
  );
}

export function Eigen() {
  const [n, setN] = useState(2);
  const [a, setA] = useState<Grid>([['0', '1'], ['1', '0']]);
  const parsed = parseGrid(a);
  let body;
  if ('error' in parsed) body = <Err text={parsed.error} />;
  else {
    const m = parsed.matrix;
    const hermitian = isHermitian(m);
    if (!hermitian && n !== 2) body = <Err text="For 3×3 and 4×4 this calculator needs a Hermitian matrix (A† = A)." />;
    else {
      const result = hermitian
        ? (() => { const r = eigHermitian(m); return { values: r.values.map((v) => c(v)), vectors: r.vectors }; })()
        : eig2(m);
      const defective = !hermitian && abs(sub(result.values[0]!, result.values[1]!)) < 1e-7 && (abs(m[0]![1]!) > 1e-9 || abs(m[1]![0]!) > 1e-9);
      body = (
        <div className="space-y-2">
          {defective && <Callout tone="warn">The eigenvalue is repeated and the matrix is defective: it has only one independent eigenvector.</Callout>}
          {result.values.map((value, i) => (
            <div key={i} className="rounded-lg border border-indigo-400/20 p-2 font-mono text-sm">
              <p>λ{i + 1} = {format(value, 4)}</p>
              <p className="break-words text-indigo-200">v{i + 1} = {vec(result.vectors[i]!)}</p>
            </div>
          ))}
        </div>
      );
    }
  }
  return (
    <Card title="Eigenvalues and eigenvectors">
      <Select label="Size" value={n} onChange={(k) => { setN(k); setA(grid(k, k, a)); }} options={sizes} />
      <div className="my-3"><MatrixInput label="A" value={a} onChange={setA} /></div>
      <Tex block math={'A|v\\rangle=\\lambda|v\\rangle,\\qquad \\det(A-\\lambda I)=0'} />
      <p className="mb-3 text-xs text-indigo-400">Hermitian matrices use a complex Jacobi iteration; general 2×2 matrices use the characteristic polynomial. Eigenvectors are defined only up to a phase.</p>
      {body}
    </Card>
  );
}

export function TensorProducts() {
  const [a, setA] = useState<Grid>([['0', '1'], ['1', '0']]);
  const [b, setB] = useState<Grid>([['1', '0'], ['0', '1']]);
  const [shape, setShape] = useState<'matrix' | 'vector'>('matrix');
  const pa = parseGrid(a);
  const pb = parseGrid(b);
  const choose = (s: 'matrix' | 'vector') => {
    setShape(s);
    setA(s === 'matrix' ? [['0', '1'], ['1', '0']] : [['1'], ['0']]);
    setB(s === 'matrix' ? [['1', '0'], ['0', '1']] : [['1/sqrt(2)'], ['1/sqrt(2)']]);
  };
  return (
    <Card title="Tensor (Kronecker) products">
      <div className="flex gap-2"><Button active={shape === 'matrix'} onClick={() => choose('matrix')}>Operators</Button><Button active={shape === 'vector'} onClick={() => choose('vector')}>States</Button></div>
      <div className="my-3 flex flex-wrap gap-6"><MatrixInput label="A" value={a} onChange={setA} /><MatrixInput label="B" value={b} onChange={setB} /></div>
      <Tex block math={'A\\otimes B=\\begin{pmatrix}a_{00}B&a_{01}B\\\\a_{10}B&a_{11}B\\end{pmatrix}'} />
      {'error' in pa ? <Err text={pa.error} /> : 'error' in pb ? <Err text={pb.error} /> : (
        <Result label="A ⊗ B" matrix={kron(pa.matrix, pb.matrix)} />
      )}
      <p className="mt-2 text-sm text-indigo-200">n qubits live in a 2ⁿ-dimensional space built by repeated tensor products. A state that cannot be written as one product is entangled.</p>
    </Card>
  );
}

export function Probability() {
  const [values, setValues] = useState('0, 1, 2, 3');
  const [amps, setAmps] = useState('1, i, -1, 1+i');
  const xs = values.split(',').map((s) => tryParse(s.trim()));
  const zs = amps.split(',').map((s) => tryParse(s.trim()));
  const bad = [...xs, ...zs].find((v) => typeof v === 'string') as string | undefined;
  let body;
  if (bad) body = <Err text={bad} />;
  else if (xs.length !== zs.length || xs.length > 16) body = <Err text="Give the same number (at most 16) of outcomes and amplitudes." />;
  else {
    const x = (xs as Complex[]).map((v) => v.re);
    const weight = (zs as Complex[]).map(abs2);
    const total = weight.reduce((s, w) => s + w, 0);
    if (total < 1e-12) body = <Err text="At least one amplitude must be non-zero." />;
    else {
      const p = weight.map((w) => w / total);
      const mean = x.reduce((s, v, i) => s + v * p[i]!, 0);
      const variance = x.reduce((s, v, i) => s + (v - mean) ** 2 * p[i]!, 0);
      const H = p.reduce((s, q) => (q > 0 ? s - q * Math.log2(q) : s), 0);
      body = (
        <>
          <ProbabilityBars labels={x.map((v, i) => `${i}: ${v}`)} values={p} />
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <Stat label="E[X]" value={mean.toFixed(4)} />
            <Stat label="Var[X]" value={variance.toFixed(4)} />
            <Stat label="σ" value={Math.sqrt(variance).toFixed(4)} />
            <Stat label="Entropy" value={`${H.toFixed(4)} bits`} />
          </div>
        </>
      );
    }
  }
  return (
    <Card title="Probability from amplitudes">
      <div className="grid gap-2 sm:grid-cols-2">
        <ExprField label="Outcome values (comma separated)" value={values} onChange={setValues} />
        <ExprField label="Amplitudes (normalised for you)" value={amps} onChange={setAmps} />
      </div>
      <Tex block math={'p_k=\\frac{|\\alpha_k|^2}{\\sum_j|\\alpha_j|^2},\\quad E[X]=\\sum_kx_kp_k,\\quad H=-\\sum_kp_k\\log_2p_k'} />
      {body}
    </Card>
  );
}

export function LinearAlgebra() {
  const [rows, setRows] = useState<Grid>([['1', '1', '0'], ['1', '0', '1'], ['2', '1', '1']]);
  const parsed = parseGrid(rows);
  let body;
  if ('error' in parsed) body = <Err text={parsed.error} />;
  else {
    const basis = gramSchmidt(parsed.matrix);
    body = (
      <div className="space-y-2">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Rank" value={basis.length} />
          <Stat label="Linearly independent" value={basis.length === parsed.matrix.length ? 'yes' : 'no'} />
          <Stat label="Determinant" value={format(det(parsed.matrix))} />
        </div>
        <p className="label">Orthonormal basis (Gram–Schmidt)</p>
        {basis.map((v, i) => <p key={i} className="break-words font-mono text-sm">e{i + 1} = {vec(v)}</p>)}
      </div>
    );
  }
  return (
    <Card title="Span, rank and orthonormal bases">
      <p className="mb-2 text-sm text-indigo-200">Each row is a vector.</p>
      <MatrixInput label="Vectors" value={rows} onChange={setRows} />
      <Tex block math={'w_k=v_k-\\sum_{j<k}\\langle e_j|v_k\\rangle e_j,\\qquad e_k=w_k/\\|w_k\\|'} />
      {body}
    </Card>
  );
}

const SIGNALS: Record<string, (j: number, n: number) => number> = {
  Impulse: (j) => (j === 0 ? 1 : 0),
  Constant: () => 1,
  Cosine: (j, n) => Math.cos((4 * Math.PI * j) / n),
  'Period 4': (j) => (j % 4 === 0 ? 1 : 0),
  Step: (j, n) => (j < n / 2 ? 1 : 0),
};

export function Fourier() {
  const [n, setN] = useState(16);
  const [signal, setSignal] = useState('Cosine');
  const x = Array.from({ length: n }, (_, j) => SIGNALS[signal]!(j, n));
  const scale = Math.hypot(...x) || 1;
  const re = Float64Array.from(x, (v) => v / scale);
  const im = new Float64Array(n);
  // Same sign and unitary normalisation as the QFT: e^{+2πijk/N} / √N.
  fft(re, im, true);
  const X = Array.from(re, (r, k) => c(r / Math.sqrt(n), im[k]! / Math.sqrt(n)));
  const labels = X.map((_, k) => `k=${k}`);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Discrete Fourier transform (QFT convention)">
        <div className="grid grid-cols-2 gap-2">
          <Select label="Length N" value={n} onChange={setN} options={[4, 8, 16, 32].map((v) => ({ value: v, label: String(v) }))} />
          <Select label="Signal" value={signal} onChange={setSignal} options={Object.keys(SIGNALS).map((v) => ({ value: v, label: v }))} />
        </div>
        <Tex block math={'X_k=\\frac{1}{\\sqrt N}\\sum_{j=0}^{N-1}x_j\\,e^{+2\\pi ijk/N}'} />
        <p className="label">Input, normalised so Σ|x|² = 1</p>
        <ProbabilityBars labels={x.map((_, j) => `j=${j}`)} values={x.map((v) => (v / scale) ** 2)} />
      </Card>
      <Card title="Spectrum |X_k|²">
        <ProbabilityBars labels={labels} values={X.map(abs2)} />
        <Stat label="Parseval check Σ|X|²" value={X.reduce((s, v) => s + abs2(v), 0).toFixed(6)} />
        <p className="mt-2 text-xs text-indigo-400">The QFT uses a positive exponent and 1/√N, so it matches the inverse transform of most signal-processing libraries.</p>
      </Card>
    </div>
  );
}
