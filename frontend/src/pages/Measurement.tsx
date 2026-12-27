import { useEffect, useState } from 'react';
import { Button, Callout, Card, PageHeader, ProbabilityBars, Select, Slider, Stat, Tex, ketString } from '../components/ui';
import { LineChart } from '../components/charts';
import { LazyBloch } from '../visualizations/LazyBloch';
import { build, type Circuit } from '../quantum/circuit';
import type { GateName } from '../quantum/gates';
import { qubitBloch } from '../quantum/density';
import { fromBloch, type State } from '../quantum/state';
import {
  BASIS_LABELS, measureQubit, qubitProbabilities, sampleIndex, seededRng, standardError, type Basis,
} from '../quantum/measurement';
import { api } from '../services/api';
import { downloadJson, downloadText, toCsv } from '../services/files';
import { addExperiment } from '../features/notebook';
import { completeExperiment, markVisited } from '../features/progress';
import { PRESET_STATES } from './Simulator';

interface Run {
  shots: number;
  basis: Basis;
  counts: [number, number];
  theory: [number, number];
  source: string;
  seed: number | null;
  readoutError: number;
  trace: [number, number][];
}

/** Circuit that prepares the state and rotates the chosen basis onto Z (for Qiskit Aer). */
function measurementCircuit(theta: number, phi: number, basis: Basis): Circuit {
  const steps: [GateName, number[], number?][] = [['RY', [0], theta], ['P', [0], phi]];
  if (basis === 'Y') steps.push(['P', [0], -Math.PI / 2]);
  if (basis !== 'Z') steps.push(['H', [0]]);
  return build(1, steps);
}

export default function Measurement() {
  const [theta, setTheta] = useState(Math.PI / 3);
  const [phi, setPhi] = useState(0);
  const [basis, setBasis] = useState<Basis>('Z');
  const [shots, setShots] = useState(1000);
  const [seed, setSeed] = useState('');
  const [readoutError, setReadoutError] = useState(0);
  const [run, setRun] = useState<Run | null>(null);
  const [system, setSystem] = useState<State | null>(null);
  const [history, setHistory] = useState<string[]>([]);
  const [error, setError] = useState('');

  useEffect(() => markVisited('measurement'), []);

  const prepared = fromBloch(theta, phi);
  const current = system ?? prepared;
  const theory = qubitProbabilities(prepared, 0, basis);
  // A symmetric readout error flips the recorded bit with probability ε.
  const expected: [number, number] = [
    theory[0] * (1 - readoutError) + theory[1] * readoutError,
    theory[1] * (1 - readoutError) + theory[0] * readoutError,
  ];
  const labels = [...BASIS_LABELS[basis]];

  const reset = () => {
    setRun(null);
    setSystem(null);
    setHistory([]);
    setError('');
  };

  const sample = () => {
    const parsed = seed.trim() === '' ? null : Number(seed);
    const rng = parsed === null || !Number.isFinite(parsed) ? Math.random : seededRng(parsed);
    const counts: [number, number] = [0, 0];
    const trace: [number, number][] = [];
    const every = Math.max(1, Math.floor(shots / 200));
    for (let i = 1; i <= shots; i++) {
      let outcome = sampleIndex(theory, rng);
      if (readoutError > 0 && rng() < readoutError) outcome ^= 1;
      counts[outcome as 0 | 1]++;
      if (i % every === 0 || i === shots) trace.push([i, counts[0] / i]);
    }
    setRun({ shots, basis, counts, theory: expected, source: 'Browser sampler', seed: parsed, readoutError, trace });
    setError('');
    completeExperiment(`measurement-${shots}`);
  };

  const aer = async () => {
    setError('');
    try {
      const res = await api.shots(measurementCircuit(theta, phi, basis), shots);
      const counts: [number, number] = [res.counts['0'] ?? 0, res.counts['1'] ?? 0];
      setRun({ shots, basis, counts, theory: [theory[0], theory[1]], source: 'Qiskit Aer (ideal simulator)', seed: null, readoutError: 0, trace: [] });
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const once = () => {
    const r = measureQubit(current, 0, basis);
    setSystem(r.collapsed);
    setHistory([...history, BASIS_LABELS[basis][r.outcome]!].slice(-20));
    completeExperiment('measurement-collapse');
  };

  const data = run && {
    state: { theta, phi }, basis: run.basis, shots: run.shots, source: run.source, seed: run.seed,
    readoutError: run.readoutError, counts: run.counts, theoreticalProbabilities: run.theory,
  };

  return (
    <>
      <PageHeader kicker="Laboratory" title="Measurement Laboratory">
        Born rule, state collapse and finite-sample statistics. Results here come from a <strong>classical pseudo-random
        simulation</strong>; no quantum hardware is involved.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="State and basis">
          <div className="flex flex-wrap gap-2">
            {PRESET_STATES.map((p) => <Button key={p.label} onClick={() => { setTheta(p.theta); setPhi(p.phi); reset(); }}>{p.label}</Button>)}
          </div>
          <Slider label="θ" value={theta} min={0} max={Math.PI} step={0.001} display={`${((theta * 180) / Math.PI).toFixed(1)}°`} onChange={(v) => { setTheta(v); reset(); }} />
          <Slider label="φ" value={phi} min={0} max={2 * Math.PI} step={0.001} display={`${((phi * 180) / Math.PI).toFixed(1)}°`} onChange={(v) => { setPhi(v); reset(); }} />
          <p className="label">Measurement basis</p>
          <div className="flex gap-2">
            {(['Z', 'X', 'Y'] as Basis[]).map((b) => <Button key={b} active={basis === b} onClick={() => { setBasis(b); setRun(null); }}>{b}</Button>)}
          </div>
          <Tex block math={'P(m)=|\\langle m|\\psi\\rangle|^2,\\qquad |\\psi\\rangle\\;\\to\\;\\frac{P_m|\\psi\\rangle}{\\sqrt{P(m)}}'} />
          <ProbabilityBars labels={labels} values={theory} />
        </Card>

        <Card title="Collapse: measure one system repeatedly">
          <LazyBloch vector={qubitBloch(current, 0)} height={270} />
          <p className="text-center font-mono text-sm">|ψ⟩ = {ketString(current)}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Button variant="primary" onClick={once}>Measure once ({basis})</Button>
            <Button onClick={() => { setSystem(null); setHistory([]); }}>Prepare again</Button>
          </div>
          <p className="mt-3 break-words text-center font-mono text-sm" aria-live="polite">{history.join('  ')}</p>
          <p className="mt-2 text-xs text-indigo-300">Repeating the same basis returns the same result, because the state has collapsed. Switch basis and it becomes random again.</p>
        </Card>

        <Card title="Repeated experiment (fresh copy each shot)">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Shots" value={shots} onChange={setShots} options={[10, 100, 1000, 10000].map((v) => ({ value: v, label: v.toLocaleString('en-US') }))} />
            <div>
              <label className="label" htmlFor="seed">Seed (optional)</label>
              <input id="seed" className="field" inputMode="numeric" value={seed} placeholder="random" onChange={(e) => setSeed(e.target.value.replace(/\D/g, '').slice(0, 9))} />
            </div>
          </div>
          <Slider label="Readout error ε (simplified noise model)" value={readoutError} min={0} max={0.2} step={0.005} display={`${(readoutError * 100).toFixed(1)}%`} onChange={(v) => { setReadoutError(v); setRun(null); }} />
          <div className="flex flex-wrap gap-2">
            <Button variant="primary" onClick={sample}>Run {shots.toLocaleString('en-US')} shots</Button>
            <Button onClick={aer}>Run on Qiskit Aer</Button>
          </div>
          {error && <div className="mt-3"><Callout tone="warn">{error}</Callout></div>}
        </Card>

        <Card title="Histogram: theory and experiment">
          {!run ? <p className="text-sm text-indigo-300">Run an experiment to see the measured frequencies.</p> : (
            <>
              <p className="mb-2 text-xs text-indigo-300">{run.source} · {run.shots.toLocaleString('en-US')} shots · {run.basis} basis</p>
              <ProbabilityBars labels={[...BASIS_LABELS[run.basis]]} values={run.theory} overlay={run.counts.map((c) => c / run.shots)} />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Stat label="Counts" value={`${run.counts[0]} / ${run.counts[1]}`} />
                <Stat label="Deviation |p̂ − p|" value={Math.abs(run.counts[0] / run.shots - run.theory[0]).toFixed(4)} />
                <Stat label="Standard error" value={standardError(run.theory[0], run.shots).toFixed(4)} hint="√(p(1−p)/N)" />
                <Stat label="≈95% interval" value={`±${(1.96 * standardError(run.theory[0], run.shots)).toFixed(4)}`} hint="normal approximation" />
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <Button onClick={() => downloadText('qlab-measurement.csv', toCsv(['outcome', 'count', 'frequency', 'theory'],
                  run.counts.map((c, i) => [BASIS_LABELS[run.basis][i], c, c / run.shots, run.theory[i]])), 'text/csv')}>CSV</Button>
                <Button onClick={() => downloadJson('qlab-measurement.json', data)}>JSON</Button>
                <Button onClick={() => addExperiment({ title: `${run.basis}-basis measurement, ${run.shots} shots`, category: 'measurement', data: data! })}>Save to notebook</Button>
              </div>
            </>
          )}
        </Card>

        {run && run.trace.length > 1 && (
          <Card title="Convergence of the estimate" className="lg:col-span-2">
            <LineChart xLabel="shots" yLabel={`frequency of ${BASIS_LABELS[run.basis][0]}`} yDomain={[0, 1]} series={[
              { label: 'running frequency', color: '#e879f9', points: run.trace },
              { label: 'Born probability', color: '#22d3ee', dashed: true, points: [[run.trace[0]![0], run.theory[0]], [run.shots, run.theory[0]]] },
            ]} />
          </Card>
        )}

        <Card title="Simulation versus real hardware" className="lg:col-span-2 prose-lab">
          <ul>
            <li>Here the exact statevector is known and samples are drawn from its probabilities with a pseudo-random generator.</li>
            <li>A real device never exposes amplitudes. It returns bits, affected by gate errors, decoherence, crosstalk and readout errors.</li>
            <li>The readout-error slider models only one of these effects, symmetrically. It is not a model of any particular machine.</li>
            <li>Statistical error falls only as 1/√N: 100 times more shots gives 10 times more precision.</li>
          </ul>
        </Card>
      </div>
    </>
  );
}
