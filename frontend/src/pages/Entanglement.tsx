import { useEffect, useState } from 'react';
import { CircuitDiagram, formatAngle } from '../components/CircuitDiagram';
import { Button, Callout, Card, PageHeader, ProbabilityBars, Select, Slider, Stat, Tex, ketString } from '../components/ui';
import { DensityHeatmap } from '../visualizations/DensityHeatmap';
import { LazyBloch } from '../visualizations/LazyBloch';
import { build, runCircuit } from '../quantum/circuit';
import type { GateName } from '../quantum/gates';
import { chsh, concurrence, densityFromState, entropy, jointProbabilities, purity, qubitBloch, reducedDensity } from '../quantum/density';
import { BASIS_LABELS, basisChange, measureQubit, sampleCounts, type Basis } from '../quantum/measurement';
import { applyMatrix, probabilities, type State } from '../quantum/state';
import { addExperiment } from '../features/notebook';
import { completeExperiment, markVisited } from '../features/progress';

type Entangler = 'none' | 'CNOT' | 'CZ' | 'CP';
interface Setup {
  a: number;
  b: number;
  entangler: Entangler;
  lambda: number;
}

const H = Math.PI / 2;
const PRESETS: { id: string; label: string; setup: Setup }[] = [
  { id: 'phi+', label: 'Bell |Φ+⟩ (CNOT)', setup: { a: H, b: 0, entangler: 'CNOT', lambda: Math.PI } },
  { id: 'phi-', label: 'Bell |Φ−⟩', setup: { a: -H, b: 0, entangler: 'CNOT', lambda: Math.PI } },
  { id: 'psi+', label: 'Bell |Ψ+⟩', setup: { a: H, b: Math.PI, entangler: 'CNOT', lambda: Math.PI } },
  { id: 'psi-', label: 'Bell |Ψ−⟩', setup: { a: -H, b: Math.PI, entangler: 'CNOT', lambda: Math.PI } },
  { id: 'cz', label: 'Controlled-Z experiment on |++⟩', setup: { a: H, b: H, entangler: 'CZ', lambda: Math.PI } },
  { id: 'partial', label: 'Partially entangled', setup: { a: Math.PI / 4, b: 0, entangler: 'CNOT', lambda: Math.PI } },
  { id: 'product', label: 'Product state |+0⟩', setup: { a: H, b: 0, entangler: 'none', lambda: Math.PI } },
  { id: 'product00', label: 'Product state |00⟩', setup: { a: 0, b: 0, entangler: 'CNOT', lambda: Math.PI } },
];

const basisOptions = (['Z', 'X', 'Y'] as Basis[]).map((v) => ({ value: v, label: `${v} basis` }));

export default function Entanglement() {
  const [setup, setSetup] = useState<Setup>(PRESETS[0]!.setup);
  const [collapsed, setCollapsed] = useState<State | null>(null);
  const [log, setLog] = useState<string[]>([]);
  const [basisA, setBasisA] = useState<Basis>('Z');
  const [basisB, setBasisB] = useState<Basis>('Z');
  const [shots, setShots] = useState(1000);
  const [counts, setCounts] = useState<number[] | null>(null);
  const [sampledS, setSampledS] = useState<number | null>(null);

  useEffect(() => markVisited('entanglement'), []);

  const steps: [GateName, number[], number?][] = [['RY', [0], setup.a], ['RY', [1], setup.b]];
  if (setup.entangler !== 'none') steps.push([setup.entangler, [0, 1], setup.entangler === 'CP' ? setup.lambda : undefined]);
  const circuit = build(2, steps);
  const state = runCircuit(circuit);
  const live = collapsed ?? state;

  const update = (patch: Partial<Setup>) => {
    setSetup({ ...setup, ...patch });
    setCollapsed(null);
    setLog([]);
    setCounts(null);
    setSampledS(null);
  };

  const rhoAB = densityFromState(live);
  const rhoA = reducedDensity(live, [0]);
  const rhoB = reducedDensity(live, [1]);
  const C = concurrence(live);
  const matched = PRESETS.find((p) => (Object.keys(p.setup) as (keyof Setup)[]).every((k) => p.setup[k] === setup[k]))?.id ?? 'custom';

  const measure = (q: 0 | 1) => {
    const basis = q === 0 ? basisA : basisB;
    const r = measureQubit(live, q, basis);
    setCollapsed(r.collapsed);
    setLog([...log, `${q === 0 ? 'A' : 'B'} in ${basis}: ${BASIS_LABELS[basis][r.outcome]} (p = ${r.probability.toFixed(3)})`].slice(-8));
    completeExperiment('entanglement-measure');
  };

  const rotated = applyMatrix(applyMatrix(state, basisChange(basisA), 0), basisChange(basisB), 1);
  const jointP = probabilities(rotated);
  const E = jointP[0]! - jointP[1]! - jointP[2]! + jointP[3]!;
  const total = counts?.reduce((a, b) => a + b, 0) ?? 0;
  const eSampled = counts ? (counts[0]! - counts[1]! - counts[2]! + counts[3]!) / total : null;
  const outcomeLabels = [0, 1].flatMap((i) => [0, 1].map((j) => `${BASIS_LABELS[basisA][i]!.slice(1, -1)},${BASIS_LABELS[basisB][j]!.slice(1, -1)}`));

  const runChsh = () => {
    const angles: [number, number, number][] = [[0, Math.PI / 4, 1], [0, (3 * Math.PI) / 4, -1], [H, Math.PI / 4, 1], [H, (3 * Math.PI) / 4, 1]];
    const n = 5000;
    let s = 0;
    for (const [a, b, sign] of angles) {
      const k = sampleCounts(jointProbabilities(state, a, b), n);
      s += (sign * (k[0]! - k[1]! - k[2]! + k[3]!)) / n;
    }
    setSampledS(s);
  };

  return (
    <>
      <PageHeader kicker="Laboratory" title="Entanglement Laboratory">
        Build two-qubit states, trace out one partner and watch what local information survives.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Prepare the pair">
          <Select label="Preset" value={matched} onChange={(id) => { const p = PRESETS.find((x) => x.id === id); if (p) update(p.setup); }}
            options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: 'custom', label: 'Custom' }]} />
          <Slider label="Qubit A: RY angle" value={setup.a} min={-Math.PI} max={Math.PI} step={Math.PI / 48} display={formatAngle(setup.a)} onChange={(a) => update({ a })} />
          <Slider label="Qubit B: RY angle" value={setup.b} min={-Math.PI} max={Math.PI} step={Math.PI / 48} display={formatAngle(setup.b)} onChange={(b) => update({ b })} />
          <Select<Entangler> label="Entangling gate" value={setup.entangler} onChange={(entangler) => update({ entangler })}
            options={[{ value: 'none', label: 'None (product state)' }, { value: 'CNOT', label: 'CNOT (A controls B)' }, { value: 'CZ', label: 'Controlled-Z' }, { value: 'CP', label: 'Controlled phase' }]} />
          {setup.entangler === 'CP' && (
            <Slider label="Phase λ" value={setup.lambda} min={0} max={2 * Math.PI} step={Math.PI / 48} display={formatAngle(setup.lambda)} onChange={(lambda) => update({ lambda })} />
          )}
          <div className="scroll-x mt-3"><CircuitDiagram circuit={circuit} /></div>
        </Card>

        <Card title={collapsed ? 'State after measurement' : 'Joint state'}>
          <p className="break-words font-mono text-base text-cyan-100">{ketString(live)}</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="Joint purity Tr ρ²" value={purity(rhoAB).toFixed(3)} />
            <Stat label="Reduced purity (A)" value={purity(rhoA).toFixed(3)} hint={`B: ${purity(rhoB).toFixed(3)}`} />
            <Stat label="Entanglement entropy" value={`${entropy(rhoA).toFixed(3)} ebit`} hint="S(ρA) = S(ρB) for pure states" />
            <Stat label="Concurrence" value={C.toFixed(3)} />
          </div>
          <div className="mt-3">
            <Callout tone={C > 1e-6 ? 'success' : 'info'}>
              {C > 0.999 ? 'Maximally entangled: each qubit alone is completely random, yet the pair is in a definite pure state.'
                : C > 1e-6 ? 'Partially entangled: each reduced state is mixed, but still biased.'
                  : 'Product state: the pair factorises into two independent qubit states.'}
            </Callout>
          </div>
        </Card>

        <Card title="Density matrices" className="lg:col-span-2">
          <div className="grid items-start gap-4 sm:grid-cols-3">
            <DensityHeatmap rho={rhoAB} label="ρ_AB (joint)" />
            <DensityHeatmap rho={rhoA} label="ρ_A = Tr_B ρ_AB" />
            <DensityHeatmap rho={rhoB} label="ρ_B = Tr_A ρ_AB" />
          </div>
          <p className="mt-2 text-xs text-indigo-400">Square size shows magnitude, colour shows complex phase.</p>
        </Card>

        {[qubitBloch(live, 0), qubitBloch(live, 1)].map((v, i) => (
          <Card key={i} title={`Qubit ${i ? 'B' : 'A'} alone`}><LazyBloch vector={v} height={260} /></Card>
        ))}

        <Card title="Measure A and B independently">
          <div className="grid grid-cols-2 gap-3">
            <Select label="Basis for A" value={basisA} onChange={(v) => { setBasisA(v); setCounts(null); }} options={basisOptions} />
            <Select label="Basis for B" value={basisB} onChange={(v) => { setBasisB(v); setCounts(null); }} options={basisOptions} />
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => measure(0)}>Measure A</Button>
            <Button variant="primary" onClick={() => measure(1)}>Measure B</Button>
            <Button onClick={() => { setCollapsed(null); setLog([]); }}>Prepare a fresh pair</Button>
          </div>
          <ol className="mt-3 space-y-1 font-mono text-xs" aria-live="polite">{log.map((l, i) => <li key={i}>{l}</li>)}</ol>
          <p className="mt-2 text-xs text-indigo-400">After one qubit of |Φ+⟩ is measured in Z, the other is determined. No usable signal is sent: B's statistics alone stay 50/50 whatever A does.</p>
        </Card>

        <Card title="Correlation experiment">
          <Select label="Fresh pairs to measure" value={shots} onChange={(v) => { setShots(v); setCounts(null); }}
            options={[10, 100, 1000, 10000].map((v) => ({ value: v, label: v.toLocaleString('en-US') }))} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => { setCounts(sampleCounts(jointP, shots)); completeExperiment('entanglement-correlation'); }}>Run experiment</Button>
            {counts && <Button onClick={() => addExperiment({ title: `Correlation ${basisA}${basisB}, ${total} shots`, category: 'entanglement', data: { setup, basisA, basisB, counts, correlation: eSampled } })}>Save to notebook</Button>}
          </div>
          <div className="mt-3">
            <ProbabilityBars labels={outcomeLabels} values={jointP} overlay={counts?.map((n) => n / total)} />
          </div>
          <p className="mt-2 font-mono text-sm">E = ⟨{basisA}⊗{basisB}⟩: theory {E.toFixed(3)}{eSampled !== null && `, sampled ${eSampled.toFixed(3)}`}</p>
        </Card>

        <Card title="CHSH Bell test">
          <Tex block math={"S=E(a,b)-E(a,b')+E(a',b)+E(a',b')"} />
          <p className="text-sm text-indigo-200">Any local hidden-variable model obeys |S| ≤ 2. Quantum mechanics allows up to 2√2 ≈ 2.828. The angles a=0, a′=π/2, b=π/4, b′=3π/4 (in the x–z plane) are optimal for |Φ+⟩; other states may need other angles.</p>
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Stat label="S at these angles" value={chsh(state).toFixed(3)} />
            <Stat label="Best S for this state" value={(2 * Math.sqrt(1 + concurrence(state) ** 2)).toFixed(3)} hint="2√(1+C²), pure states" />
          </div>
          <Button className="mt-3" onClick={runChsh}>Sample S (4 × 5,000 pairs)</Button>
          {sampledS !== null && <p className="mt-2 font-mono text-sm" role="status">Sampled S = {sampledS.toFixed(3)} {Math.abs(sampledS) > 2 ? '— violates the classical bound' : '— within the classical bound'}</p>}
        </Card>

        <Card title="Why can the parts be random while the whole is certain?" className="prose-lab">
          <Tex block math={'|\\Phi^+\\rangle=\\tfrac{1}{\\sqrt2}(|00\\rangle+|11\\rangle)'} />
          <Tex block math={'\\rho_A=\\mathrm{Tr}_B|\\Phi^+\\rangle\\langle\\Phi^+|=\\sum_{b}(I\\otimes\\langle b|)\\,\\rho_{AB}\\,(I\\otimes|b\\rangle)=\\tfrac12 I'} />
          <p>The joint state has purity 1: we know everything that can be known about the pair. Tracing out B discards the terms
            that linked the two qubits, leaving an equal mixture for A (purity ½, entropy 1 bit). The information has not gone
            missing; it lives in the correlations, which only show up when results from both sides are compared.</p>
          <p>This is impossible classically, where knowing the whole state exactly means knowing every part exactly.</p>
        </Card>
      </div>
    </>
  );
}
