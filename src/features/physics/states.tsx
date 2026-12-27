/** Operators, spin-½ dynamics and density matrices. */
import { useState } from 'react';
import { Button, Card, MatrixView, ProbabilityBars, Select, Slider, Stat, Tex } from '../../components/ui';
import { LazyBloch } from '../../visualizations/LazyBloch';
import { DensityHeatmap } from '../../visualizations/DensityHeatmap';
import { useAnimationFrame } from '../../hooks/useAnimationFrame';
import { abs2, c, type Complex } from '../../quantum/complex';
import { eigHermitian, inner, matMul, matSub, matVec, type Matrix } from '../../quantum/linalg';
import { singleMatrix } from '../../quantum/gates';
import { fromBloch } from '../../quantum/state';
import {
  amplitudeDamping, applyKraus, blochVector, densityFromState, depolarizing, entropy, mixture, phaseDamping, purity,
} from '../../quantum/density';

type Obs = 'X' | 'Y' | 'Z' | 'H';
const matrices: Record<Obs, Matrix> = { X: singleMatrix('X'), Y: singleMatrix('Y'), Z: singleMatrix('Z'), H: singleMatrix('H') };
const obsOptions = (Object.keys(matrices) as Obs[]).map((v) => ({ value: v, label: v === 'H' ? 'H = (X+Z)/√2' : `σ${v.toLowerCase()} (${v})` }));

export function Operators() {
  const [A, setA] = useState<Obs>('Z');
  const [B, setB] = useState<Obs>('X');
  const [theta, setTheta] = useState(1);
  const [phi, setPhi] = useState(0.5);
  const psi = fromBloch(theta, phi);
  const stats = (op: Matrix) => {
    const mean = inner(psi, matVec(op, psi)).re;
    const second = inner(psi, matVec(matMul(op, op), psi)).re;
    return { mean, sd: Math.sqrt(Math.max(0, second - mean * mean)) };
  };
  const eig = eigHermitian(matrices[A]);
  const probs = eig.vectors.map((v) => abs2(inner(v, psi)));
  const commutator = matSub(matMul(matrices[A], matrices[B]), matMul(matrices[B], matrices[A]));
  const comm = inner(psi, matVec(commutator, psi));
  const sA = stats(matrices[A]);
  const sB = stats(matrices[B]);
  const bound = Math.hypot(comm.re, comm.im) / 2;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Observables are Hermitian operators">
        <div className="grid grid-cols-2 gap-2">
          <Select<Obs> label="Observable A" value={A} onChange={setA} options={obsOptions} />
          <Select<Obs> label="Observable B" value={B} onChange={setB} options={obsOptions} />
        </div>
        <Slider label="State θ" value={theta} min={0} max={Math.PI} onChange={setTheta} />
        <Slider label="State φ" value={phi} min={0} max={2 * Math.PI} onChange={setPhi} />
        <Tex block math={'\\langle A\\rangle=\\langle\\psi|A|\\psi\\rangle,\\qquad P(a_i)=|\\langle a_i|\\psi\\rangle|^2'} />
        <p className="label">Outcomes of measuring A</p>
        <ProbabilityBars labels={eig.values.map((v) => v.toFixed(2))} values={probs} />
      </Card>
      <Card title="Expectation values and incompatibility">
        <div className="grid grid-cols-2 gap-2">
          <Stat label="⟨A⟩ ± ΔA" value={`${sA.mean.toFixed(3)} ± ${sA.sd.toFixed(3)}`} />
          <Stat label="⟨B⟩ ± ΔB" value={`${sB.mean.toFixed(3)} ± ${sB.sd.toFixed(3)}`} />
          <Stat label="ΔA·ΔB" value={(sA.sd * sB.sd).toFixed(4)} />
          <Stat label="½|⟨[A,B]⟩|" value={bound.toFixed(4)} hint="Robertson lower bound" />
        </div>
        <p className="label mt-3">Commutator [A,B] = AB − BA</p>
        <MatrixView matrix={commutator} />
        <div className="mt-3"><LazyBloch vector={blochVector(densityFromState(psi))} height={220} /></div>
      </Card>
    </div>
  );
}

export function Spin() {
  const [theta, setTheta] = useState(Math.PI / 3);
  const [field, setField] = useState(0);
  const [omega, setOmega] = useState(2);
  const [t, setT] = useState(0);
  const [running, setRunning] = useState(false);
  useAnimationFrame((dt) => setT((v) => v + dt), running);
  // Spin starts in the x–z plane; the field lies at angle `field` from z, also in that plane.
  const angle = omega * t;
  const n = [Math.sin(field), 0, Math.cos(field)] as const;
  const r = [Math.sin(theta), 0, Math.cos(theta)] as const;
  const dot = n[0] * r[0] + n[2] * r[2];
  const cross = [0, n[2] * r[0] - n[0] * r[2], 0] as const;
  const v = [0, 1, 2].map((i) => r[i]! * Math.cos(angle) + cross[i]! * Math.sin(angle) + n[i]! * dot * (1 - Math.cos(angle)));
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Spin-½ in a magnetic field (Larmor precession)">
        <Slider label="Initial spin angle from z" value={theta} min={0} max={Math.PI} onChange={(x) => { setTheta(x); setT(0); }} />
        <Slider label="Field angle from z" value={field} min={0} max={Math.PI} onChange={(x) => { setField(x); setT(0); }} />
        <Slider label="Larmor frequency ω" value={omega} min={0.5} max={6} step={0.1} onChange={(x) => { setOmega(x); setT(0); }} />
        <Tex block math={'H=\\frac{\\hbar\\omega}{2}\\,\\hat n\\cdot\\vec\\sigma,\\qquad \\frac{d\\langle\\vec\\sigma\\rangle}{dt}=\\omega\\,\\hat n\\times\\langle\\vec\\sigma\\rangle'} />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="⟨Sx⟩/ħ" value={(v[0]! / 2).toFixed(3)} />
          <Stat label="⟨Sy⟩/ħ" value={(v[1]! / 2).toFixed(3)} />
          <Stat label="⟨Sz⟩/ħ" value={(v[2]! / 2).toFixed(3)} />
        </div>
        <Button className="mt-3" variant="primary" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Precess'}</Button>
        <p className="mt-2 text-xs text-indigo-300">For an electron the physical spin magnetic moment points opposite to the spin, which fixes the sign of ω; here ω is taken as given.</p>
      </Card>
      <Card title="Spin expectation on the Bloch sphere">
        <LazyBloch vector={{ x: v[0]!, y: v[1]!, z: v[2]! }} height={360} />
      </Card>
    </div>
  );
}

type Channel = 'none' | 'amplitude' | 'phase' | 'depolarizing';

export function DensityMatrices() {
  const [p, setP] = useState(0.5);
  const [second, setSecond] = useState<'1' | '+'>('+');
  const [channel, setChannel] = useState<Channel>('none');
  const [strength, setStrength] = useState(0.3);
  const zero: Complex[] = [c(1), c(0)];
  const other: Complex[] = second === '1' ? [c(0), c(1)] : [c(Math.SQRT1_2), c(Math.SQRT1_2)];
  let rho = mixture([zero, other], [1 - p, p]);
  if (channel === 'amplitude') rho = applyKraus(rho, amplitudeDamping(strength));
  if (channel === 'phase') rho = applyKraus(rho, phaseDamping(strength));
  if (channel === 'depolarizing') rho = applyKraus(rho, depolarizing(strength));
  const eig = eigHermitian(rho).values;
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Mixtures and noise">
        <Select<'1' | '+'> label="Mix |0⟩ with" value={second} onChange={setSecond} options={[{ value: '+', label: '|+⟩' }, { value: '1', label: '|1⟩' }]} />
        <Slider label="Probability of the second state" value={p} min={0} max={1} onChange={setP} />
        <Select<Channel> label="Then apply a noise channel" value={channel} onChange={setChannel} options={[
          { value: 'none', label: 'None' }, { value: 'amplitude', label: 'Amplitude damping' },
          { value: 'phase', label: 'Phase damping' }, { value: 'depolarizing', label: 'Depolarizing' },
        ]} />
        {channel !== 'none' && <Slider label="Noise strength" value={strength} min={0} max={1} onChange={setStrength} />}
        <Tex block math={'\\rho=\\sum_i p_i|\\psi_i\\rangle\\langle\\psi_i|,\\quad \\rho=\\rho^\\dagger,\\ \\rho\\succeq0,\\ \\mathrm{Tr}\\,\\rho=1,\\quad\\mathcal E(\\rho)=\\sum_kK_k\\rho K_k^\\dagger'} />
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Eigenvalues" value={eig.map((e) => Math.max(0, e).toFixed(3)).join(', ')} />
          <Stat label="Trace" value={(rho[0]![0]!.re + rho[1]![1]!.re).toFixed(3)} />
          <Stat label="Purity Tr ρ²" value={purity(rho).toFixed(3)} />
          <Stat label="Entropy (bits)" value={entropy(rho).toFixed(3)} />
        </div>
      </Card>
      <Card title="Picture of ρ">
        <div className="mx-auto max-w-40"><DensityHeatmap rho={rho} label="ρ" /></div>
        <LazyBloch vector={blochVector(rho)} height={300} />
        <p className="text-xs text-indigo-300">Pure states sit on the surface; mixed states sit inside the sphere.</p>
      </Card>
    </div>
  );
}
