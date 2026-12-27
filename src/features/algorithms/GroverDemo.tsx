import { useMemo, useState } from 'react';
import { Button, Callout, Card, Select, Slider, Stat, Tex } from '../../components/ui';
import { StepPlayer } from '../../components/StepPlayer';
import { LineChart } from '../../components/charts';
import { AmplitudeBars } from '../../visualizations/AmplitudeBars';
import { groverSteps, optimalIterations, successTheory, type GroverStep } from '../../quantum/algorithms/grover';
import { basisLabel, probabilities } from '../../quantum/state';
import { sampleCounts, sampleIndex } from '../../quantum/measurement';
import { completeExperiment } from '../progress';

const TEXT: Record<GroverStep['kind'], { title: string; body: string; math: string }> = {
  init: { title: 'Initialisation', body: 'All qubits start in |0…0⟩.', math: '|0\\rangle^{\\otimes n}' },
  superposition: { title: 'Superposition', body: 'A Hadamard on every qubit gives each of the N states amplitude 1/√N.', math: '|s\\rangle=H^{\\otimes n}|0\\rangle=\\tfrac{1}{\\sqrt N}\\sum_x|x\\rangle' },
  oracle: { title: 'Oracle', body: 'The oracle flips the sign of the marked amplitudes. Probabilities are unchanged, only phase.', math: 'O|x\\rangle=(-1)^{f(x)}|x\\rangle' },
  diffusion: { title: 'Diffusion', body: 'Every amplitude is reflected about the mean. This boosts the amplitudes the oracle just flipped, until the optimum is passed.', math: 'D=2|s\\rangle\\langle s|-I,\\quad a_x\\to 2\\bar a-a_x' },
};

export default function GroverDemo() {
  const [n, setN] = useState(3);
  const [marked, setMarked] = useState<number[]>([5]);
  const [iterations, setIterations] = useState(2);
  const [index, setIndex] = useState(0);
  const [measured, setMeasured] = useState<number | null>(null);
  const [histogram, setHistogram] = useState<number | null>(null);

  const size = 1 << n;
  const steps = useMemo(() => groverSteps(n, marked, iterations), [n, marked, iterations]);
  const step = steps[Math.min(index, steps.length - 1)]!;
  const info = TEXT[step.kind];
  const labels = step.state.map((_, i) => basisLabel(i, n));
  const best = optimalIterations(n, marked.length);
  const final = steps[steps.length - 1]!;

  const restart = () => {
    setIndex(0);
    setMeasured(null);
    setHistogram(null);
  };

  const toggle = (x: number) => {
    const next = marked.includes(x) ? marked.filter((m) => m !== x) : [...marked, x];
    if (next.length === 0 || next.length >= size) return;
    setMarked(next);
    restart();
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Search problem">
        <Select label="Qubits" value={n} onChange={(v) => {
          setN(v);
          setMarked([Math.min(5, (1 << v) - 1)]);
          setIterations(optimalIterations(v, 1));
          restart();
        }} options={[2, 3, 4, 5, 6].map((v) => ({ value: v, label: `${v} qubits (N = ${1 << v})` }))} />
        <p className="label mt-3">Marked items (what the oracle recognises)</p>
        <div className="flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
          {Array.from({ length: size }, (_, x) => (
            <Button key={x} active={marked.includes(x)} onClick={() => toggle(x)} className="font-mono !text-xs">{basisLabel(x, n)}</Button>
          ))}
        </div>
        <Slider label="Grover iterations" value={iterations} min={0} max={Math.max(8, 2 * best + 2)} step={1} display={`${iterations} (optimal ${best})`}
          onChange={(v) => { setIterations(v); restart(); }} />
      </Card>

      <Card title={`${info.title}${step.iteration ? ` · iteration ${step.iteration}` : ''}`}>
        <StepPlayer count={steps.length} index={Math.min(index, steps.length - 1)} onChange={setIndex} />
        <p className="my-2 text-sm text-indigo-200">{info.body}</p>
        <Tex block math={info.math} />
        <Stat label="Probability of measuring a marked item" value={`${(step.success * 100).toFixed(2)}%`} />
      </Card>

      <Card title="Amplitudes at this step" className="lg:col-span-2">
        <AmplitudeBars values={step.state.map((a) => a.re)} highlight={marked} labels={labels} />
      </Card>

      <Card title="Probability amplification">
        <LineChart xLabel="iterations" yLabel="success probability" yDomain={[0, 1]} series={[
          { label: 'sin²((2k+1)θ)', color: '#8b5cf6', points: Array.from({ length: 201 }, (_, i) => {
            const k = (i / 200) * Math.max(8, 2 * best + 2);
            return [k, successTheory(n, marked.length, k)] as [number, number];
          }) },
          { label: 'simulated', color: '#22d3ee', points: steps.filter((s) => s.kind === 'diffusion' || s.kind === 'superposition').map((s) => [s.iteration, s.success]) },
        ]} />
        {iterations > best && <Callout tone="warn">You are past the optimum: further rotations overshoot and success falls.</Callout>}
      </Card>

      <Card title="Measurement">
        <p className="mb-3 text-sm text-indigo-200">Measure the register after all {iterations} iterations.</p>
        <div className="flex flex-wrap gap-2">
          <Button variant="primary" onClick={() => { setMeasured(sampleIndex(probabilities(final.state))); completeExperiment('grover'); }}>Measure once</Button>
          <Button onClick={() => {
            const counts = sampleCounts(probabilities(final.state), 1000);
            setHistogram(marked.reduce((s, m) => s + counts[m]!, 0));
          }}>1,000 shots</Button>
        </div>
        <div className="mt-3 space-y-2" role="status">
          {measured !== null && (
            <Callout tone={marked.includes(measured) ? 'success' : 'warn'}>
              Result |{basisLabel(measured, n)}⟩: {marked.includes(measured) ? 'a marked item was found.' : 'not marked. A classical check reveals this, so run again.'}
            </Callout>
          )}
          {histogram !== null && <p className="font-mono text-sm">{histogram} of 1000 shots hit a marked item (expected ≈ {(final.success * 1000).toFixed(0)}).</p>}
        </div>
        <p className="mt-3 text-xs text-indigo-400">Grover needs about (π/4)√(N/M) oracle calls versus about N/M for classical random search: a quadratic, not exponential, speed-up.</p>
      </Card>
    </div>
  );
}
