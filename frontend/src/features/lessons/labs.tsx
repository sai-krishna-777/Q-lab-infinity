/** One interactive visualisation per lesson, all driven by the simulation engine. */
import { useState, type ComponentType } from 'react';
import { Button, MatrixView, ProbabilityBars, Select, Slider, Stat, ketString } from '../../components/ui';
import { LineChart } from '../../components/charts';
import { CircuitDiagram } from '../../components/CircuitDiagram';
import { LazyBloch } from '../../visualizations/LazyBloch';
import { PhaseDials } from '../../visualizations/PhaseDials';
import { abs, abs2, add, expi, format, mul, ONE } from '../../quantum/complex';
import { inner, outer } from '../../quantum/linalg';
import { build, runCircuit } from '../../quantum/circuit';
import { fromBloch, probabilities, basisState, applyGate, type State } from '../../quantum/state';
import { blochVector, densityFromState, qubitBloch, purity } from '../../quantum/density';
import { basisChange, measureQubit, sampleCounts } from '../../quantum/measurement';
import { applyMatrix } from '../../quantum/state';
import { parseComplex } from '../../quantum/parser';
import { relax } from './relax';

const percent = (v: number) => `${(v * 100).toFixed(1)}%`;

function BitsVsQubits() {
  const [bit, setBit] = useState(0);
  const [theta, setTheta] = useState(Math.PI / 3);
  const [counts, setCounts] = useState<number[] | null>(null);
  const state = fromBloch(theta, 0);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="label">Classical bit</p>
        <Button className="h-20 w-full font-mono !text-3xl" onClick={() => setBit(bit ^ 1)} aria-label="Flip the bit">{bit}</Button>
        <p className="mt-2 text-xs text-indigo-300">Reading it 100 times gives {bit} every time.</p>
        <p className="label mt-4">Qubit</p>
        <Slider label="Angle θ" value={theta} min={0} max={Math.PI} display={`P(1) = ${percent(probabilities(state)[1]!)}`} onChange={(v) => { setTheta(v); setCounts(null); }} />
        <Button variant="primary" onClick={() => setCounts(sampleCounts(probabilities(state), 100))}>Measure 100 fresh copies</Button>
        {counts && <p className="mt-2 font-mono text-sm" role="status">0: {counts[0]} times, 1: {counts[1]} times</p>}
      </div>
      <LazyBloch vector={blochVector(densityFromState(state))} height={260} />
    </div>
  );
}

function GatePlayground({ gates }: { gates: ('H' | 'Z' | 'X')[] }) {
  const [applied, setApplied] = useState<('H' | 'Z' | 'X')[]>([]);
  const state = applied.reduce<State>((s, g) => applyGate(s, g, [0]), basisState(1));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <div className="flex flex-wrap gap-2">
          {gates.map((g) => <Button key={g} onClick={() => setApplied([...applied, g].slice(-12))}>{g}</Button>)}
          <Button onClick={() => setApplied([])}>Reset</Button>
        </div>
        <p className="my-2 font-mono text-sm">|0⟩ {applied.map((g) => `→ ${g}`).join(' ')}</p>
        <p className="mb-2 font-mono text-sm">= {ketString(state)}</p>
        <ProbabilityBars labels={['|0⟩', '|1⟩']} values={probabilities(state)} />
      </div>
      <LazyBloch vector={blochVector(densityFromState(state))} height={260} />
    </div>
  );
}

function MeasureLab() {
  const fresh = () => fromBloch(Math.PI / 2, 0);
  const [state, setState] = useState(fresh);
  const [log, setLog] = useState<number[]>([]);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <p className="mb-2 font-mono text-sm">|ψ⟩ = {ketString(state)}</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => { const r = measureQubit(state, 0); setState(r.collapsed); setLog([...log, r.outcome].slice(-30)); }}>Measure</Button>
          <Button onClick={() => setState(fresh())}>Prepare |+⟩ again</Button>
          <Button onClick={() => { setState(fresh()); setLog([]); }}>Clear</Button>
        </div>
        <p className="mt-3 break-words font-mono" aria-live="polite">{log.join(' ') || 'No results yet'}</p>
      </div>
      <LazyBloch vector={blochVector(densityFromState(state))} height={260} />
    </div>
  );
}

function EntanglementLab() {
  const [basis, setBasis] = useState<'Z' | 'X'>('Z');
  const [data, setData] = useState<{ bell: number[]; mixture: number[] } | null>(null);
  const inBasis = (s: State) => probabilities(applyMatrix(applyMatrix(s, basisChange(basis), 0), basisChange(basis), 1));
  const run = () => {
    const bell = inBasis(runCircuit(build(2, [['H', [0]], ['CNOT', [0, 1]]])));
    // A 50/50 classical choice between preparing |00⟩ and |11⟩: average the two distributions.
    const p00 = inBasis(basisState(2, 0));
    const p11 = inBasis(basisState(2, 3));
    setData({ bell: sampleCounts(bell, 200), mixture: sampleCounts(p00.map((p, i) => (p + p11[i]!) / 2), 200) });
  };
  const labels = basis === 'Z' ? ['00', '01', '10', '11'] : ['++', '+−', '−+', '−−'];
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <Button active={basis === 'Z'} onClick={() => { setBasis('Z'); setData(null); }}>Z basis</Button>
        <Button active={basis === 'X'} onClick={() => { setBasis('X'); setData(null); }}>X basis</Button>
        <Button variant="primary" onClick={run}>Measure 200 pairs of each</Button>
      </div>
      {data && (
        <div className="mt-3 grid gap-4 sm:grid-cols-2">
          <div><p className="label">Bell pair |Φ+⟩</p><ProbabilityBars labels={labels} values={data.bell.map((n) => n / 200)} /></div>
          <div><p className="label">Classical mixture of 00 and 11</p><ProbabilityBars labels={labels} values={data.mixture.map((n) => n / 200)} /></div>
        </div>
      )}
    </div>
  );
}

function InterferenceLab() {
  const [phase, setPhase] = useState(Math.PI / 3);
  const circuit = build(1, [['H', [0]], ['P', [0], phase], ['H', [0]]]);
  const p = probabilities(runCircuit(circuit));
  return (
    <div>
      <div className="scroll-x"><CircuitDiagram circuit={circuit} /></div>
      <Slider label="Phase φ" value={phase} min={0} max={2 * Math.PI} step={Math.PI / 90} display={`${((phase * 180) / Math.PI).toFixed(0)}°`} onChange={setPhase} />
      <ProbabilityBars labels={['|0⟩', '|1⟩']} values={p} />
      <LineChart height={200} xLabel="φ (radians)" yLabel="P(0)" yDomain={[0, 1]} series={[
        { label: 'cos²(φ/2)', color: '#22d3ee', points: Array.from({ length: 101 }, (_, i) => [(i / 100) * 2 * Math.PI, Math.cos((i / 100) * Math.PI) ** 2]) },
        { label: 'current', color: '#e879f9', points: [[phase, 0], [phase, p[0]!]] },
      ]} />
    </div>
  );
}

function DecoherenceLab() {
  const [T1, setT1] = useState(100);
  const [T2, setT2] = useState(60);
  const [t, setT] = useState(30);
  const [start, setStart] = useState<'+' | '1'>('+');
  const t2 = Math.min(T2, 2 * T1);
  const state = fromBloch(start === '+' ? Math.PI / 2 : Math.PI, 0);
  const rho = relax(state, t, T1, t2);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Select<'+' | '1'> label="Initial state" value={start} onChange={setStart} options={[{ value: '+', label: '|+⟩' }, { value: '1', label: '|1⟩' }]} />
        <Slider label="T1" value={T1} min={10} max={200} step={1} display={`${T1} µs`} onChange={setT1} />
        <Slider label="T2 (at most 2·T1)" value={t2} min={5} max={2 * T1} step={1} display={`${t2} µs`} onChange={setT2} />
        <Slider label="Waiting time t" value={t} min={0} max={300} step={1} display={`${t} µs`} onChange={setT} />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="P(1)" value={rho[1]![1]!.re.toFixed(3)} />
          <Stat label="|ρ01|" value={abs(rho[0]![1]!).toFixed(3)} />
          <Stat label="Purity" value={purity(rho).toFixed(3)} />
        </div>
      </div>
      <LazyBloch vector={blochVector(rho)} height={320} />
    </div>
  );
}

function RepresentationLab() {
  const [theta, setTheta] = useState(1.2);
  const [phi, setPhi] = useState(0.8);
  const [gamma, setGamma] = useState(0);
  const state = fromBloch(theta, phi).map((a) => mul(a, expi(gamma)));
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Slider label="θ" value={theta} min={0} max={Math.PI} onChange={setTheta} />
        <Slider label="φ" value={phi} min={0} max={2 * Math.PI} onChange={setPhi} />
        <Slider label="Global phase γ" value={gamma} min={0} max={2 * Math.PI} onChange={setGamma} />
        <p className="label">Column vector</p>
        <MatrixView matrix={state.map((a) => [a])} />
        <p className="label mt-2">Density matrix (independent of γ)</p>
        <MatrixView matrix={densityFromState(state)} />
        <div className="mt-3"><PhaseDials state={state} /></div>
      </div>
      <LazyBloch vector={qubitBloch(state, 0)} height={300} />
    </div>
  );
}

const STATES: Record<string, State> = {
  '0': fromBloch(0, 0), '1': fromBloch(Math.PI, 0), '+': fromBloch(Math.PI / 2, 0), '−': fromBloch(Math.PI / 2, Math.PI),
  '+i': fromBloch(Math.PI / 2, Math.PI / 2), '−i': fromBloch(Math.PI / 2, -Math.PI / 2),
};

function DiracLab() {
  const [a, setA] = useState('0');
  const [b, setB] = useState('+');
  const options = Object.keys(STATES).map((k) => ({ value: k, label: `|${k}⟩` }));
  const ip = inner(STATES[a]!, STATES[b]!);
  return (
    <div>
      <div className="grid grid-cols-2 gap-2">
        <Select label="State a" value={a} onChange={setA} options={options} />
        <Select label="State b" value={b} onChange={setB} options={options} />
      </div>
      <div className="my-3 grid grid-cols-2 gap-2">
        <Stat label={`⟨${a}|${b}⟩`} value={format(ip)} />
        <Stat label={`|⟨${a}|${b}⟩|²`} value={abs2(ip).toFixed(3)} />
      </div>
      <p className="label">|{a}⟩⟨{b}|</p>
      <MatrixView matrix={outer(STATES[a]!, STATES[b]!)} />
    </div>
  );
}

function AmplitudeLab() {
  const [delta, setDelta] = useState(1);
  const [ratio, setRatio] = useState(1);
  const sum = add(ONE, mul(expi(delta), { re: ratio, im: 0 }));
  const tip = [70 + 50, 110];
  const end = [tip[0]! + 50 * ratio * Math.cos(delta), 110 - 50 * ratio * Math.sin(delta)];
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Slider label="Phase difference" value={delta} min={0} max={2 * Math.PI} step={Math.PI / 60} display={`${((delta * 180) / Math.PI).toFixed(0)}°`} onChange={setDelta} />
        <Slider label="Second path magnitude" value={ratio} min={0} max={1} onChange={setRatio} />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="|a₁+a₂|²" value={abs2(sum).toFixed(3)} hint="quantum" />
          <Stat label="|a₁|²+|a₂|²" value={(1 + ratio * ratio).toFixed(3)} hint="no interference" />
        </div>
      </div>
      <svg viewBox="0 0 220 180" className="w-full" role="img" aria-label="Adding two amplitudes as arrows">
        <line x1="70" y1="110" x2={tip[0]} y2={tip[1]} stroke="#22d3ee" strokeWidth="3" />
        <line x1={tip[0]} y1={tip[1]} x2={end[0]} y2={end[1]} stroke="#e879f9" strokeWidth="3" />
        <line x1="70" y1="110" x2={end[0]} y2={end[1]} stroke="#4ade80" strokeWidth="2" strokeDasharray="5 3" />
        <circle cx="70" cy="110" r="3" fill="#fff" /><circle cx={end[0]} cy={end[1]} r="3" fill="#4ade80" />
        <text x="10" y="170" fontSize="10" fill="#93a4d9">blue: a₁ · pink: a₂ · green: sum</text>
      </svg>
    </div>
  );
}

function NormalizationLab() {
  const [a, setA] = useState('3');
  const [b, setB] = useState('4i');
  let body;
  try {
    const v = [parseComplex(a), parseComplex(b)];
    const length = Math.sqrt(abs2(v[0]!) + abs2(v[1]!));
    if (length < 1e-12) throw new Error('The zero vector cannot be normalised.');
    const unit = v.map((z) => ({ re: z.re / length, im: z.im / length }));
    body = (
      <>
        <p className="mb-2 font-mono text-sm">length = {length.toFixed(4)} → |ψ⟩ = {ketString(unit)}</p>
        <ProbabilityBars labels={['|0⟩', '|1⟩']} values={probabilities(unit)} />
      </>
    );
  } catch (e) {
    body = <p className="text-sm text-amber-300" role="alert">{(e as Error).message}</p>;
  }
  return (
    <div>
      <div className="mb-3 grid grid-cols-2 gap-2">
        {[['α', a, setA] as const, ['β', b, setB] as const].map(([name, value, set]) => (
          <label key={name}><span className="label">{name}</span><input className="field font-mono" value={value} maxLength={100} onChange={(e) => set(e.target.value)} /></label>
        ))}
      </div>
      {body}
    </div>
  );
}

function BlochLab() {
  const [theta, setTheta] = useState(Math.PI / 3);
  const [phi, setPhi] = useState(Math.PI / 4);
  const state = fromBloch(theta, phi);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div>
        <Slider label="θ" value={theta} min={0} max={Math.PI} display={`${((theta * 180) / Math.PI).toFixed(0)}°`} onChange={setTheta} />
        <Slider label="φ" value={phi} min={0} max={2 * Math.PI} display={`${((phi * 180) / Math.PI).toFixed(0)}°`} onChange={setPhi} />
        <div className="mb-3 flex flex-wrap gap-2">
          {([['|0⟩', 0, 0], ['|1⟩', Math.PI, 0], ['|+⟩', Math.PI / 2, 0], ['|−⟩', Math.PI / 2, Math.PI], ['|+i⟩', Math.PI / 2, Math.PI / 2], ['|−i⟩', Math.PI / 2, 1.5 * Math.PI]] as const).map(([name, t, p]) => (
            <Button key={name} onClick={() => { setTheta(t); setPhi(p); }}>{name}</Button>
          ))}
        </div>
        <p className="font-mono text-sm">{ketString(state)}</p>
      </div>
      <LazyBloch vector={blochVector(densityFromState(state))} height={320} />
    </div>
  );
}

export const LABS: Record<string, ComponentType> = {
  'bits-qubits': BitsVsQubits,
  superposition: () => <GatePlayground gates={['H', 'Z', 'X']} />,
  measurement: MeasureLab,
  entanglement: EntanglementLab,
  interference: InterferenceLab,
  decoherence: DecoherenceLab,
  'state-representation': RepresentationLab,
  'dirac-notation': DiracLab,
  amplitudes: AmplitudeLab,
  normalization: NormalizationLab,
  'bloch-sphere': BlochLab,
};
