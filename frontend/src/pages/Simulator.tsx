import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Callout, Card, PageHeader, ProbabilityBars, Select, Slider, Tex } from '../components/ui';
import { LazyBloch } from '../visualizations/LazyBloch';
import { abs2, arg, format } from '../quantum/complex';
import { applyGate, blochAngles, fromBloch, type State } from '../quantum/state';
import { qubitBloch } from '../quantum/density';
import { BASIS_LABELS, qubitProbabilities, type Basis } from '../quantum/measurement';
import type { SingleGate } from '../quantum/gates';
import { useAnimationFrame } from '../hooks/useAnimationFrame';
import { addExperiment } from '../features/notebook';
import { completeExperiment, markVisited } from '../features/progress';
import { downloadJson } from '../services/files';

const deg = (r: number) => `${((r * 180) / Math.PI).toFixed(1)}°`;

export const PRESET_STATES: { label: string; theta: number; phi: number }[] = [
  { label: '|0⟩', theta: 0, phi: 0 },
  { label: '|1⟩', theta: Math.PI, phi: 0 },
  { label: '|+⟩', theta: Math.PI / 2, phi: 0 },
  { label: '|−⟩', theta: Math.PI / 2, phi: Math.PI },
  { label: '|+i⟩', theta: Math.PI / 2, phi: Math.PI / 2 },
  { label: '|−i⟩', theta: Math.PI / 2, phi: (3 * Math.PI) / 2 },
];

export default function Simulator() {
  const [angles, setAngles] = useState({ theta: Math.PI / 3, phi: Math.PI / 4 });
  const [psi, setPsi] = useState<State>(() => fromBloch(Math.PI / 3, Math.PI / 4));
  const [running, setRunning] = useState(false);
  const [axis, setAxis] = useState<'RX' | 'RY' | 'RZ'>('RZ');
  const [omega, setOmega] = useState(1.5);
  const [rotation, setRotation] = useState(Math.PI / 2);
  const [saved, setSaved] = useState('');

  useEffect(() => markVisited('simulator'), []);

  const prepare = (theta: number, phi: number) => {
    setRunning(false);
    setAngles({ theta, phi });
    setPsi(fromBloch(theta, phi));
    setSaved('');
  };

  const evolve = (gate: SingleGate, t = rotation) => {
    const next = applyGate(psi, gate, [0], t);
    setPsi(next);
    setAngles(blochAngles(next));
    setSaved('');
    completeExperiment('simulator-gate');
  };

  useAnimationFrame((dt) => {
    setPsi((current) => {
      const next = applyGate(current, axis, [0], omega * dt);
      setAngles(blochAngles(next));
      return next;
    });
  }, running);

  const [a, b] = psi as [State[number], State[number]];
  const globalPhase = abs2(a) > 1e-12 ? arg(a) : arg(b) - angles.phi;
  const hasGlobalPhase = Math.abs(Math.sin(globalPhase / 2)) > 1e-6;
  const snapshot = () => ({
    theta: angles.theta,
    phi: angles.phi,
    amplitudes: psi.map((z) => ({ re: z.re, im: z.im })),
    probabilities: { Z: qubitProbabilities(psi, 0, 'Z'), X: qubitProbabilities(psi, 0, 'X'), Y: qubitProbabilities(psi, 0, 'Y') },
  });

  return (
    <>
      <PageHeader kicker="Laboratory" title="Quantum Simulator">
        Prepare any pure qubit state, apply gates or let a Hamiltonian evolve it. The sphere is drawn from the simulated
        statevector. For several qubits use the <Link className="text-cyan-300 underline" to="/circuits">circuit builder</Link>.
      </PageHeader>

      <div className="grid gap-4 lg:grid-cols-[1.15fr_1fr]">
        <Card title="Bloch sphere">
          <LazyBloch vector={qubitBloch(psi, 0)} height={400} />
          <p className="text-center text-xs text-indigo-400">Drag to rotate · pinch or scroll to zoom</p>
        </Card>

        <div className="space-y-4">
          <Card title="Prepare state">
            <Slider label="θ (polar angle)" value={angles.theta} min={0} max={Math.PI} step={0.001}
              display={deg(angles.theta)} onChange={(t) => prepare(t, angles.phi)} />
            <Slider label="φ (azimuthal angle)" value={angles.phi} min={0} max={2 * Math.PI} step={0.001}
              display={deg(angles.phi)} onChange={(p) => prepare(angles.theta, p)} />
            <div className="mt-2 flex flex-wrap gap-2">
              {PRESET_STATES.map((s) => <Button key={s.label} onClick={() => prepare(s.theta, s.phi)}>{s.label}</Button>)}
            </div>
          </Card>

          <Card title="Apply gates">
            <div className="flex flex-wrap gap-2">
              {(['I', 'X', 'Y', 'Z', 'H', 'S', 'T'] as SingleGate[]).map((g) => <Button key={g} onClick={() => evolve(g)}>{g}</Button>)}
            </div>
            <div className="mt-3">
              <Slider label="Rotation angle" value={rotation} min={-Math.PI} max={Math.PI} display={deg(rotation)} onChange={setRotation} />
              <div className="flex flex-wrap gap-2">
                {(['RX', 'RY', 'RZ', 'P'] as SingleGate[]).map((g) => <Button key={g} onClick={() => evolve(g)}>{g}</Button>)}
              </div>
            </div>
          </Card>
        </div>
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="State and amplitudes">
          <Tex block math={'|\\psi\\rangle=\\cos\\tfrac{\\theta}{2}|0\\rangle+e^{i\\phi}\\sin\\tfrac{\\theta}{2}|1\\rangle'} />
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 font-mono text-sm">
            <dt>α (amplitude of |0⟩)</dt><dd>{format(a, 4)}</dd>
            <dt>β (amplitude of |1⟩)</dt><dd>{format(b, 4)}</dd>
            <dt>|α|² + |β|²</dt><dd>{(abs2(a) + abs2(b)).toFixed(6)}</dd>
          </dl>
          {hasGlobalPhase && (
            <div className="mt-3">
              <Callout>
                The amplitudes carry an overall (global) phase of {deg(globalPhase)} relative to the formula above. A global
                phase cannot be observed, so the Bloch point is the same.
              </Callout>
            </div>
          )}
        </Card>
        <Card title="Born-rule probabilities">
          {(['Z', 'X', 'Y'] as Basis[]).map((basis) => (
            <div key={basis} className="mb-3">
              <p className="label">{basis} basis</p>
              <ProbabilityBars labels={[...BASIS_LABELS[basis]]} values={qubitProbabilities(psi, 0, basis)} />
            </div>
          ))}
        </Card>
        <Card title="Hamiltonian evolution">
          <p className="mb-3 text-sm text-indigo-200">
            Under <Tex math={'H=\\tfrac{\\hbar\\omega}{2}\\,\\sigma_k'} /> the state evolves by{' '}
            <Tex math={'U(t)=e^{-i\\omega t\\sigma_k/2}'} />: the Bloch vector precesses about axis k.
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Select label="Axis" value={axis} onChange={setAxis}
              options={[{ value: 'RX', label: 'x (σx)' }, { value: 'RY', label: 'y (σy)' }, { value: 'RZ', label: 'z (σz)' }]} />
            <Slider label="ω (rad/s)" value={omega} min={0.2} max={6} step={0.1} onChange={setOmega} />
          </div>
          <Button variant="primary" className="mt-2" onClick={() => setRunning(!running)}>{running ? 'Pause evolution' : 'Run evolution'}</Button>
        </Card>
        <Card title="Record this state">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => {
              addExperiment({ title: `Qubit state θ=${deg(angles.theta)}, φ=${deg(angles.phi)}`, category: 'simulator', data: snapshot() });
              setSaved('Saved to your research notebook.');
            }}>Save to notebook</Button>
            <Button onClick={() => downloadJson('qlab-state.json', snapshot())}>Export JSON</Button>
          </div>
          <p role="status" className="mt-2 text-sm text-emerald-300">{saved}</p>
        </Card>
      </div>
    </>
  );
}
