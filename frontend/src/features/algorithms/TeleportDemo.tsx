import { useState } from 'react';
import { CircuitDiagram } from '../../components/CircuitDiagram';
import { StepPlayer } from '../../components/StepPlayer';
import { Button, Callout, Card, Slider, Stat, Tex, ketString } from '../../components/ui';
import { LazyBloch } from '../../visualizations/LazyBloch';
import { build } from '../../quantum/circuit';
import { teleport } from '../../quantum/algorithms/teleportation';
import { blochVector, densityFromState } from '../../quantum/density';
import { completeExperiment } from '../progress';

const circuit = build(3, [['H', [1]], ['CNOT', [1, 2]], ['CNOT', [0, 1]], ['H', [0]]]);

export default function TeleportDemo() {
  const [theta, setTheta] = useState(1.1);
  const [phi, setPhi] = useState(0.7);
  const [run, setRun] = useState(() => teleport(1.1, 0.7));
  const [index, setIndex] = useState(0);
  const step = run.steps[index]!;

  const restart = (t = theta, p = phi) => {
    setRun(teleport(t, p));
    setIndex(0);
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Alice's unknown state">
        <Slider label="θ" value={theta} min={0} max={Math.PI} onChange={(v) => { setTheta(v); restart(v, phi); }} />
        <Slider label="φ" value={phi} min={0} max={2 * Math.PI} onChange={(v) => { setPhi(v); restart(theta, v); }} />
        <p className="break-words font-mono text-sm">|ψ⟩ = {ketString(run.input)}</p>
        <LazyBloch vector={blochVector(densityFromState(run.input))} height={240} />
      </Card>

      <Card title={`Bob's qubit (q2) at this step`}>
        <LazyBloch vector={blochVector(step.bob)} height={240} />
        <p className="text-center text-xs text-indigo-300">Before the corrections Bob's qubit is random or rotated. Only the final state matches |ψ⟩.</p>
        <Button className="mt-2" variant="primary" onClick={() => { restart(); completeExperiment('teleportation'); }}>Run again (new measurement outcome)</Button>
      </Card>

      <Card title={`${index + 1}. ${step.title}`} className="lg:col-span-2">
        <StepPlayer count={run.steps.length} index={index} onChange={setIndex} />
        <p className="my-2 text-sm text-indigo-100">{step.detail}</p>
        <Tex block math={step.latex} />
        <p className="label mt-2">Three-qubit state |q0 q1 q2⟩</p>
        <p className="break-words font-mono text-sm">{ketString(step.state)}</p>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <Stat label="m0" value={index >= 3 ? run.m0 : '—'} />
          <Stat label="m1" value={index >= 3 ? run.m1 : '—'} />
          <Stat label="Fidelity" value={index === run.steps.length - 1 ? run.fidelity.toFixed(6) : '—'} />
        </div>
      </Card>

      <Card title="Circuit before measurement">
        <div className="scroll-x"><CircuitDiagram circuit={circuit} /></div>
        <p className="mt-2 text-sm text-indigo-200">Then q0 and q1 are measured, and X^m1 followed by Z^m0 are applied to q2.</p>
      </Card>

      <Card title="No faster-than-light signalling">
        <p className="mb-2 text-sm text-indigo-200">Averaged over Alice's four outcomes, before her bits arrive, Bob holds:</p>
        <p className="font-mono text-sm">ρ_B = diag({run.bobWithoutBits[0]![0]!.re.toFixed(2)}, {run.bobWithoutBits[1]![1]!.re.toFixed(2)})</p>
        <div className="mt-2"><Callout>This is I/2 whatever |ψ⟩ is, so it carries no information. Teleportation moves a state, not matter or energy, and needs a classical channel.</Callout></div>
      </Card>
    </div>
  );
}
