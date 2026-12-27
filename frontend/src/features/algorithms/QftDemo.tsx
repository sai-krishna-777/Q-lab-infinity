import { useMemo, useState } from 'react';
import { CircuitDiagram } from '../../components/CircuitDiagram';
import { StepPlayer } from '../../components/StepPlayer';
import { Button, Card, ProbabilityBars, Select, StateTable, Tex } from '../../components/ui';
import { PhaseDials } from '../../visualizations/PhaseDials';
import { applyQft, qftCircuit, qftSteps } from '../../quantum/algorithms/qft';
import { basisLabel, basisState, probabilities, type State } from '../../quantum/state';
import { c } from '../../quantum/complex';
import { completeExperiment } from '../progress';

type Kind = 'basis' | 'periodic2' | 'periodic4' | 'fourier';

function inputState(kind: Kind, n: number, value: number): State {
  const size = 1 << n;
  if (kind === 'basis') return basisState(n, value);
  if (kind === 'fourier') return applyQft(basisState(n, value));
  const period = kind === 'periodic2' ? 2 : 4;
  const count = Math.ceil(size / period);
  return Array.from({ length: size }, (_, i) => c(i % period === 0 ? 1 / Math.sqrt(count) : 0));
}

export default function QftDemo() {
  const [n, setN] = useState(3);
  const [value, setValue] = useState(5);
  const [kind, setKind] = useState<Kind>('basis');
  const [inverse, setInverse] = useState(false);
  const [index, setIndex] = useState(0);

  const basisValue = value % (1 << n);
  const steps = useMemo(
    () => qftSteps(n, basisValue, inverse, inputState(kind, n, basisValue)),
    [n, basisValue, kind, inverse],
  );
  const circuit = useMemo(() => qftCircuit(n, inverse), [n, inverse]);
  const at = Math.min(index, steps.length - 1);
  const step = steps[at]!;
  const final = steps[steps.length - 1]!.state;
  const labels = final.map((_, i) => `|${basisLabel(i, n)}⟩`);
  // Gates are stored in application order, so the i-th op is the one that produced step i+1.
  const active = at > 0 ? circuit.ops[at - 1]?.id : null;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Input">
        <div className="grid grid-cols-2 gap-2">
          <Select label="Qubits" value={n} onChange={(v) => { setN(v); setIndex(0); }} options={[1, 2, 3, 4, 5].map((v) => ({ value: v, label: String(v) }))} />
          <Select label="Basis value j" value={basisValue} onChange={(v) => { setValue(v); setIndex(0); }}
            options={Array.from({ length: 1 << n }, (_, i) => ({ value: i, label: `${i} = |${basisLabel(i, n)}⟩` }))} />
        </div>
        <div className="mt-2">
          <Select<Kind> label="Input state" value={kind} onChange={(v) => { setKind(v); setIndex(0); }} options={[
            { value: 'basis', label: 'Basis state |j⟩' }, { value: 'periodic2', label: 'Periodic, period 2' },
            { value: 'periodic4', label: 'Periodic, period 4' }, { value: 'fourier', label: 'Fourier state QFT|j⟩' },
          ]} />
        </div>
        <div className="mt-3 flex gap-2">
          <Button active={!inverse} onClick={() => { setInverse(false); setIndex(0); }}>QFT</Button>
          <Button active={inverse} onClick={() => { setInverse(true); setIndex(0); }}>Inverse QFT</Button>
        </div>
        <Tex block math={inverse
          ? '\\mathrm{QFT}^{\\dagger}|k\\rangle=\\tfrac{1}{\\sqrt N}\\sum_j e^{-2\\pi ijk/N}|j\\rangle'
          : '\\mathrm{QFT}|j\\rangle=\\tfrac{1}{\\sqrt N}\\sum_{k=0}^{N-1}e^{2\\pi ijk/N}|k\\rangle'} />
      </Card>

      <Card title={step.title}>
        <StepPlayer count={steps.length} index={at} onChange={(i) => { setIndex(i); if (i === steps.length - 1) completeExperiment('qft'); }} />
        <div className="scroll-x mt-3"><CircuitDiagram circuit={circuit} highlight={active} /></div>
      </Card>

      <Card title="Fourier-basis picture (amplitude and phase)" className="lg:col-span-2">
        <PhaseDials state={step.state} />
      </Card>

      <Card title="Statevector at this step"><StateTable state={step.state} /></Card>
      <Card title="Output probabilities">
        <ProbabilityBars labels={labels} values={probabilities(final)} />
        <p className="mt-2 text-xs text-indigo-300">A basis input gives uniform probabilities: the information is all in the phases. A periodic input gives peaks at or near multiples of N/period, which is the heart of Shor's algorithm.</p>
      </Card>
    </div>
  );
}
