/** Bound states: particle in a box, harmonic oscillator, finite well and superposition in time. */
import { useState } from 'react';
import { Button, Card, Slider, Stat, Tex } from '../../components/ui';
import { LineChart } from '../../components/charts';
import { useAnimationFrame } from '../../hooks/useAnimationFrame';
import {
  CONSTANTS, boxEnergy, boxWavefunction, finiteWell, finiteWellWavefunction, oscillatorEnergy, oscillatorWavefunction,
} from '../../quantum/physics';

const sample = (lo: number, hi: number, f: (x: number) => number, n = 300): [number, number][] =>
  Array.from({ length: n + 1 }, (_, i) => {
    const x = lo + ((hi - lo) * i) / n;
    return [x, f(x)];
  });

const amplitudeDomain = (points: [number, number][]): [number, number] => {
  const m = Math.max(...points.map((p) => Math.abs(p[1])), 0.1) * 1.1;
  return [-m, m];
};

export function ParticleInBox() {
  const [n, setN] = useState(2);
  const [nm, setNm] = useState(1);
  const psi = sample(0, nm, (x) => boxWavefunction(n, x, nm));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Electron in an infinite well">
        <Slider label="Quantum number n" value={n} min={1} max={8} step={1} display={String(n)} onChange={setN} />
        <Slider label="Box length L" value={nm} min={0.2} max={5} step={0.1} display={`${nm.toFixed(1)} nm`} onChange={setNm} />
        <Tex block math={'\\psi_n(x)=\\sqrt{\\tfrac2L}\\sin\\tfrac{n\\pi x}{L},\\qquad E_n=\\frac{n^2\\pi^2\\hbar^2}{2mL^2}'} />
        <div className="grid grid-cols-2 gap-2">
          <Stat label={`Energy E${n}`} value={`${(boxEnergy(n, nm * 1e-9) / CONSTANTS.eV).toFixed(4)} eV`} />
          <Stat label="Interior nodes" value={n - 1} />
        </div>
        <p className="mt-2 text-sm text-indigo-200">Confinement quantises energy, and the ground state is not zero. Halving L multiplies every level by four.</p>
      </Card>
      <Card title="Wavefunction and probability density">
        <LineChart xLabel="x (nm)" yDomain={amplitudeDomain(sample(0, nm, (x) => Math.max(Math.abs(boxWavefunction(n, x, nm)), boxWavefunction(n, x, nm) ** 2)))} series={[
          { label: 'ψ', color: '#a78bfa', points: psi },
          { label: '|ψ|²', color: '#22d3ee', fill: true, points: psi.map(([x, y]) => [x, y * y]) },
        ]} />
      </Card>
    </div>
  );
}

export function Oscillator() {
  const [n, setN] = useState(3);
  const turning = Math.sqrt(2 * oscillatorEnergy(n));
  const L = turning + 3;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Quantum harmonic oscillator (ħ = m = ω = 1)">
        <Slider label="Level n" value={n} min={0} max={12} step={1} display={String(n)} onChange={setN} />
        <Tex block math={'\\hat H=\\frac{\\hat p^2}{2m}+\\tfrac12 m\\omega^2\\hat x^2,\\qquad E_n=\\hbar\\omega\\big(n+\\tfrac12\\big)'} />
        <Tex block math={'\\psi_n(x)=\\frac{\\pi^{-1/4}}{\\sqrt{2^n n!}}H_n(x)\\,e^{-x^2/2}'} />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Energy" value={`${oscillatorEnergy(n)} ħω`} />
          <Stat label="Classical turning points" value={`±${turning.toFixed(2)}`} />
        </div>
        <p className="mt-2 text-sm text-indigo-200">Levels are equally spaced, and the particle has a non-zero chance of being beyond the classical turning points.</p>
      </Card>
      <Card title="Eigenfunction">
        <LineChart xLabel="x" yDomain={[-0.8, 0.8]} series={[
          { label: 'ψₙ', color: '#a78bfa', points: sample(-L, L, (x) => oscillatorWavefunction(n, x)) },
          { label: '|ψₙ|²', color: '#22d3ee', fill: true, points: sample(-L, L, (x) => oscillatorWavefunction(n, x) ** 2) },
          { label: 'turning points', color: '#f472b6', dashed: true, points: [[-turning, -0.8], [-turning, 0.8]] },
          { label: ' ', color: '#f472b6', dashed: true, points: [[turning, -0.8], [turning, 0.8]] },
        ]} />
      </Card>
    </div>
  );
}

export function PotentialWells() {
  const [V0, setV0] = useState(12);
  const [a, setA] = useState(1.2);
  const states = finiteWell(V0, a);
  const [chosen, setChosen] = useState(0);
  const index = Math.min(chosen, states.length - 1);
  const s = states[index]!;
  const L = a * 2.5 + 0.5;
  const psi = sample(-L, L, (x) => finiteWellWavefunction(s, a, x), 400);
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Finite square well (ħ = m = 1)">
        <Slider label="Depth V₀" value={V0} min={0.5} max={40} step={0.5} onChange={setV0} />
        <Slider label="Half-width a" value={a} min={0.3} max={2.5} step={0.1} onChange={setA} />
        <p className="text-sm text-indigo-200">{states.length} bound state{states.length === 1 ? '' : 's'}. A one-dimensional well always has at least one.</p>
        <div className="scroll-x mt-2">
          <table className="w-full font-mono text-sm">
            <thead className="text-indigo-300"><tr><th className="text-left">State</th><th>Parity</th><th>E above bottom</th><th>Infinite well</th></tr></thead>
            <tbody>
              {states.map((st, i) => (
                <tr key={i} className={`border-t border-white/5 text-center ${i === index ? 'text-cyan-200' : ''}`}>
                  <td className="text-left"><Button active={i === index} onClick={() => setChosen(i)}>n={i + 1}</Button></td>
                  <td>{st.parity}</td><td>{st.energy.toFixed(3)}</td><td>{(((i + 1) * Math.PI) ** 2 / (8 * a * a)).toFixed(3)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Tex block math={'\\text{even: }k\\tan ka=\\kappa,\\quad\\text{odd: }-k\\cot ka=\\kappa,\\quad k^2+\\kappa^2=2V_0'} />
      </Card>
      <Card title="Wavefunction leaks into the walls">
        <LineChart xLabel="x" yDomain={amplitudeDomain(psi)} series={[
          { label: `ψ${index + 1}`, color: '#22d3ee', points: psi },
          { label: 'walls', color: '#f472b6', dashed: true, points: [[-a, amplitudeDomain(psi)[0]], [-a, amplitudeDomain(psi)[1]]] },
          { label: ' ', color: '#f472b6', dashed: true, points: [[a, amplitudeDomain(psi)[0]], [a, amplitudeDomain(psi)[1]]] },
        ]} />
        <p className="text-xs text-indigo-300">Outside the well ψ decays as e^(−κ|x|). Finite walls always give lower energies than infinite ones.</p>
      </Card>
    </div>
  );
}

export function Superposition() {
  const [mix, setMix] = useState(0.5);
  const [n2, setN2] = useState(2);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  useAnimationFrame((dt) => setT((v) => v + dt * 0.35), running);
  const c1 = Math.sqrt(1 - mix);
  const c2 = Math.sqrt(mix);
  const E = (n: number) => (n * n * Math.PI ** 2) / 2;
  const delta = E(n2) - E(1);
  const density = (x: number) => {
    const a = c1 * boxWavefunction(1, x, 1);
    const b = c2 * boxWavefunction(n2, x, 1);
    return a * a + b * b + 2 * a * b * Math.cos(delta * t);
  };
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Superposing two energy states (box, L = ħ = m = 1)">
        <Slider label="Weight of the excited state |c₂|²" value={mix} min={0} max={1} onChange={setMix} />
        <Slider label="Excited level" value={n2} min={2} max={5} step={1} display={String(n2)} onChange={setN2} />
        <Tex block math={'\\psi(x,t)=c_1\\psi_1e^{-iE_1t/\\hbar}+c_2\\psi_ne^{-iE_nt/\\hbar}'} />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="⟨E⟩" value={((1 - mix) * E(1) + mix * E(n2)).toFixed(3)} />
          <Stat label="Beat period" value={((2 * Math.PI) / delta).toFixed(4)} />
        </div>
        <Button className="mt-3" variant="primary" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Animate'}</Button>
      </Card>
      <Card title="Probability density sloshes over time">
        <LineChart xLabel="x / L" yDomain={[0, 4.2]} series={[{ label: '|ψ(x,t)|²', color: '#22d3ee', fill: true, points: sample(0, 1, density) }]} />
        <p className="text-xs text-indigo-300">A single energy state is stationary. Motion appears only from the interference of different energies.</p>
      </Card>
    </div>
  );
}
