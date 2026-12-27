import { useEffect, useState } from 'react';
import { RotateCcw, Undo2 } from 'lucide-react';
import { Button, Card, MatrixView, PageHeader, ProbabilityBars, Select, Slider, StateTable, Tex, ketString } from '../components/ui';
import { formatAngle } from '../components/CircuitDiagram';
import { LazyBloch } from '../visualizations/LazyBloch';
import { GATES, SINGLE_GATES, TWO_GATES, gateMatrix, type GateName } from '../quantum/gates';
import { applyGate, basisLabel, basisState, probabilities, type State } from '../quantum/state';
import { qubitBloch } from '../quantum/density';
import { build, runCircuit } from '../quantum/circuit';
import { completeExperiment, markVisited } from '../features/progress';

const INITIAL: Record<1 | 2, { id: string; label: string; state: () => State }[]> = {
  1: [
    { id: '0', label: '|0⟩', state: () => basisState(1) },
    { id: '1', label: '|1⟩', state: () => basisState(1, 1) },
    { id: '+', label: '|+⟩', state: () => runCircuit(build(1, [['H', [0]]])) },
    { id: '-', label: '|−⟩', state: () => runCircuit(build(1, [['X', [0]], ['H', [0]]])) },
    { id: 'i', label: '|+i⟩', state: () => runCircuit(build(1, [['H', [0]], ['S', [0]]])) },
    { id: 'tilted', label: 'Tilted state (θ=60°)', state: () => runCircuit(build(1, [['RY', [0], Math.PI / 3]])) },
  ],
  2: [
    { id: '00', label: '|00⟩', state: () => basisState(2) },
    { id: '01', label: '|01⟩', state: () => basisState(2, 1) },
    { id: '10', label: '|10⟩', state: () => basisState(2, 2) },
    { id: '11', label: '|11⟩', state: () => basisState(2, 3) },
    { id: '+0', label: '|+0⟩', state: () => runCircuit(build(2, [['H', [0]]])) },
    { id: '++', label: '|++⟩', state: () => runCircuit(build(2, [['H', [0]], ['H', [1]]])) },
    { id: 'bell', label: 'Bell |Φ+⟩', state: () => runCircuit(build(2, [['H', [0]], ['CNOT', [0, 1]]])) },
  ],
};

interface Entry {
  label: string;
  state: State;
}

const start = (arity: 1 | 2, id: string): Entry[] => {
  const preset = INITIAL[arity].find((p) => p.id === id)!;
  return [{ label: preset.label, state: preset.state() }];
};

export default function Gates() {
  const [gate, setGate] = useState<GateName>('H');
  const [theta, setTheta] = useState(Math.PI / 2);
  const [reversed, setReversed] = useState(false);
  const [initial, setInitial] = useState<Record<1 | 2, string>>({ 1: '0', 2: '+0' });
  const [history, setHistory] = useState<Record<1 | 2, Entry[]>>(() => ({ 1: start(1, '0'), 2: start(2, '+0') }));

  useEffect(() => markVisited('gates'), []);

  const info = GATES[gate];
  const arity = info.arity;
  const stack = history[arity];
  const current = stack[stack.length - 1]!.state;
  const qubits = arity === 1 ? [0] : reversed ? [1, 0] : [0, 1];
  const after = applyGate(current, gate, qubits, theta);
  const labels = current.map((_, i) => `|${basisLabel(i, arity)}⟩`);
  const opLabel = `${gate}${info.hasAngle ? `(${formatAngle(theta)})` : ''}${arity === 2 ? ` q${qubits[0]},q${qubits[1]}` : ''}`;

  const apply = () => {
    setHistory({ ...history, [arity]: [...stack, { label: opLabel, state: after }].slice(-60) });
    completeExperiment(`gate-${gate}`);
  };
  const resetTo = (id: string) => {
    setInitial({ ...initial, [arity]: id });
    setHistory({ ...history, [arity]: start(arity, id) });
  };

  const picker = (list: GateName[]) => (
    <div className="flex flex-wrap gap-2">
      {list.map((g) => <Button key={g} active={g === gate} onClick={() => setGate(g)} className="min-w-12 font-mono">{g}</Button>)}
    </div>
  );

  return (
    <>
      <PageHeader kicker="Laboratory" title="Quantum Gates">
        Pick a gate, inspect its matrix, then apply it to a live statevector. Every result below is a matrix–vector
        multiplication on the current state.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Gate library">
          <p className="label">Single qubit</p>
          {picker(SINGLE_GATES)}
          <p className="label mt-3">Two qubit</p>
          {picker(TWO_GATES)}
        </Card>

        <Card title={`${info.title} (${info.name})`}>
          <Tex block math={info.latex} />
          {info.hasAngle && (
            <Slider label="Angle parameter" value={theta} min={-2 * Math.PI} max={2 * Math.PI} step={Math.PI / 48}
              display={`${formatAngle(theta)} rad`} onChange={setTheta} />
          )}
          <p className="label mt-2">Numerical matrix</p>
          <MatrixView matrix={gateMatrix(gate, theta)} label={`Matrix of ${info.title}`} />
          <p className="mt-3 font-mono text-sm text-cyan-200">{info.action}</p>
          <p className="mt-1 text-sm text-indigo-200">{info.explanation}</p>
        </Card>

        <Card title="Apply to a state">
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Initial state" value={initial[arity]} onChange={resetTo}
              options={INITIAL[arity].map((p) => ({ value: p.id, label: p.label }))} />
            {arity === 2 && (
              <Select label={gate === 'SWAP' || gate === 'CZ' || gate === 'CP' ? 'Qubit order (symmetric gate)' : 'Control → target'}
                value={reversed ? 'r' : 'f'} onChange={(v) => setReversed(v === 'r')}
                options={[{ value: 'f', label: 'q0 → q1' }, { value: 'r', label: 'q1 → q0' }]} />
            )}
          </div>
          <div className="mt-3 space-y-2 font-mono text-sm">
            <p className="break-words"><span className="text-indigo-400">before </span>{ketString(current)}</p>
            <p className="break-words"><span className="text-cyan-300">after&nbsp;&nbsp;</span>{ketString(after)}</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" onClick={apply}>Apply {gate}</Button>
            <Button disabled={stack.length < 2} onClick={() => setHistory({ ...history, [arity]: stack.slice(0, -1) })}><Undo2 size={15} />Undo</Button>
            <Button onClick={() => resetTo(initial[arity])}><RotateCcw size={15} />Reset</Button>
          </div>
          <p className="mt-3 break-words text-xs text-indigo-400">History: {stack.map((e) => e.label).join(' → ')}</p>
        </Card>

        <Card title="Measurement probabilities (computational basis)">
          <ProbabilityBars labels={labels} values={probabilities(current)} overlay={probabilities(after)} overlayLabel={`after ${gate}`} />
          <p className="mt-2 text-xs text-indigo-400">Cyan = current state, magenta = after applying {gate}.</p>
        </Card>

        <Card title={arity === 1 ? 'Current state on the Bloch sphere' : 'Reduced state of each qubit'} className="lg:col-span-2">
          <div className={arity === 2 ? 'grid gap-4 sm:grid-cols-2' : ''}>
            {Array.from({ length: arity }, (_, q) => (
              <div key={`${arity}-${q}`}>
                {arity === 2 && <p className="label text-center">qubit q{q}</p>}
                <LazyBloch vector={qubitBloch(current, q)} height={arity === 2 ? 260 : 340} />
              </div>
            ))}
          </div>
          {arity === 2 && <p className="text-xs text-indigo-300">A shortened arrow means that qubit is entangled with the other one.</p>}
        </Card>

        <Card title="Current statevector" className="lg:col-span-2">
          <StateTable state={current} />
        </Card>
      </div>
    </>
  );
}
