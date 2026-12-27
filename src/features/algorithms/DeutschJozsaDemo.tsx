import { useState } from 'react';
import { StepPlayer } from '../../components/StepPlayer';
import { Button, Callout, Card, ProbabilityBars, Select, Slider, Tex, ketString } from '../../components/ui';
import { deutschJozsa, truthTable, type OracleKind } from '../../quantum/algorithms/deutschJozsa';
import { basisLabel } from '../../quantum/state';
import { completeExperiment } from '../progress';

function construction(n: number, kind: OracleKind, mask: number, table: number[]): string[] {
  if (kind === 'constant0') return ['No gates: the ancilla is never touched, so f(x) = 0.'];
  if (kind === 'constant1') return ['X on the ancilla: it is flipped for every input, so f(x) = 1.'];
  if (kind === 'parity') {
    return Array.from({ length: n }, (_, q) => q).filter((q) => mask & (1 << (n - 1 - q))).map((q) => `CNOT from x${q} to the ancilla`);
  }
  return table.flatMap((v, x) => (v ? [`Flip the ancilla when x = ${basisLabel(x, n)} (multi-controlled X)`] : []));
}

export default function DeutschJozsaDemo() {
  const [n, setN] = useState(3);
  const [kind, setKind] = useState<OracleKind>('parity');
  const [mask, setMask] = useState(5);
  const [seed, setSeed] = useState(7);
  const [index, setIndex] = useState(0);

  const effectiveMask = mask % (1 << n) || 1;
  const table = truthTable(n, kind, effectiveMask, seed);
  const { steps, inputProbs, verdict } = deutschJozsa(n, table);
  const step = steps[index]!;

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Oracle construction">
        <div className="grid grid-cols-2 gap-2">
          <Select label="Input qubits" value={n} onChange={(v) => { setN(v); setIndex(0); }} options={[1, 2, 3, 4].map((v) => ({ value: v, label: String(v) }))} />
          <Select<OracleKind> label="Function type" value={kind} onChange={(v) => { setKind(v); setIndex(0); }} options={[
            { value: 'constant0', label: 'Constant 0' }, { value: 'constant1', label: 'Constant 1' },
            { value: 'parity', label: 'Balanced: parity' }, { value: 'random', label: 'Balanced: random' },
          ]} />
        </div>
        {kind === 'parity' && n > 1 && (
          <Slider label="Parity mask s in f(x) = s·x" value={effectiveMask} min={1} max={(1 << n) - 1} step={1} display={basisLabel(effectiveMask, n)} onChange={(v) => { setMask(v); setIndex(0); }} />
        )}
        {kind === 'random' && <Button className="mt-2" onClick={() => { setSeed(seed + 1); setIndex(0); }}>Shuffle truth table</Button>}
        <p className="label mt-3">Gates inside U_f</p>
        <ul className="max-h-32 list-disc overflow-y-auto pl-5 text-sm text-indigo-200">
          {construction(n, kind, effectiveMask, table).map((line) => <li key={line}>{line}</li>)}
        </ul>
        <p className="label mt-3">Truth table</p>
        <div className="flex flex-wrap gap-1 font-mono text-xs">
          {table.map((v, x) => <span key={x} className={`rounded px-1.5 py-1 ${v ? 'bg-fuchsia-500/30' : 'bg-white/5'}`}>{basisLabel(x, n)}→{v}</span>)}
        </div>
      </Card>

      <Card title={`${index + 1}. ${step.title}`}>
        <StepPlayer count={steps.length} index={index} onChange={(i) => { setIndex(i); if (i === steps.length - 1) completeExperiment('deutsch-jozsa'); }} />
        <p className="my-2 text-sm text-indigo-100">{step.detail}</p>
        <Tex block math={step.latex} />
        <p className="label mt-2">State (last qubit is the ancilla)</p>
        <p className="break-words font-mono text-xs">{ketString(step.state)}</p>
      </Card>

      <Card title="Final measurement of the input register">
        <ProbabilityBars labels={inputProbs.map((_, y) => `|${basisLabel(y, n)}⟩`)} values={inputProbs} />
        <div className="mt-3"><Callout tone="success">Verdict: f is <strong>{verdict}</strong>.</Callout></div>
      </Card>

      <Card title="Why this is interesting" className="prose-lab">
        <p>A deterministic classical algorithm may need 2^(n−1) + 1 = {(1 << (n - 1)) + 1} queries in the worst case. The quantum circuit always needs one.</p>
        <p>The promise matters: the answer is only guaranteed for functions that really are constant or balanced. A randomised classical algorithm also does well here with a few queries, so this is a proof-of-principle separation, not a practical speed-up.</p>
      </Card>
    </div>
  );
}
