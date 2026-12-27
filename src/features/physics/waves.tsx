/** Wave–particle duality, Schrödinger dynamics, tunnelling and the uncertainty principle. */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Button, Card, Callout, Select, Slider, Stat, Tex } from '../../components/ui';
import { LineChart } from '../../components/charts';
import { useAnimationFrame } from '../../hooks/useAnimationFrame';
import { CONSTANTS, Schrodinger1D, deBroglie, doubleSlit, transmission } from '../../quantum/physics';
import { sampleIndex } from '../../quantum/measurement';
import { completeExperiment } from '../progress';

const SCREEN = 0.02; // half-width of the screen in metres

export function WaveParticle() {
  const [nm, setNm] = useState(550);
  const [sep, setSep] = useState(0.25);
  const [width, setWidth] = useState(0.06);
  const [visibility, setVisibility] = useState(1);
  const [hits, setHits] = useState(0);
  const [speed, setSpeed] = useState(1e6);
  const canvas = useRef<HTMLCanvasElement>(null);

  const curve = useMemo(() => Array.from({ length: 401 }, (_, i) => {
    const x = -SCREEN + (i / 400) * 2 * SCREEN;
    return [x * 1000, doubleSlit(x, nm * 1e-9, sep * 1e-3, width * 1e-3, 1, visibility)] as [number, number];
  }), [nm, sep, width, visibility]);

  useEffect(() => {
    canvas.current?.getContext('2d')?.clearRect(0, 0, 600, 160);
    setHits(0);
  }, [curve]);

  const fire = (count: number) => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const weights = curve.map((p) => p[1]);
    ctx.fillStyle = 'rgba(103,232,249,0.85)';
    for (let i = 0; i < count; i++) {
      const k = sampleIndex(weights);
      ctx.fillRect(((k + Math.random() - 0.5) / 400) * 600, Math.random() * 158, 2, 2);
    }
    setHits((h) => h + count);
    completeExperiment('double-slit');
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Double slit (screen 1 m away)">
        <Slider label="Wavelength" value={nm} min={380} max={750} step={1} display={`${nm} nm`} onChange={setNm} />
        <Slider label="Slit separation d" value={sep} min={0.1} max={0.6} step={0.01} display={`${sep.toFixed(2)} mm`} onChange={setSep} />
        <Slider label="Slit width a" value={width} min={0.02} max={0.1} step={0.005} display={`${width.toFixed(3)} mm`} onChange={setWidth} />
        <Slider label="Fringe visibility V (1 = no which-path information)" value={visibility} min={0} max={1} onChange={setVisibility} />
        <Tex block math={'I(\\theta)\\propto\\Big(\\tfrac{\\sin\\beta}{\\beta}\\Big)^2\\,\\tfrac{1+V\\cos\\delta}{2},\\ \\ \\beta=\\tfrac{\\pi a\\sin\\theta}{\\lambda},\\ \\delta=\\tfrac{2\\pi d\\sin\\theta}{\\lambda}'} />
        <p className="text-sm text-indigo-200">Fringe spacing λL/d = {((nm * 1e-9) / (sep * 1e-3) * 1000).toFixed(2)} mm.</p>
      </Card>
      <Card title="Intensity, then one particle at a time">
        <LineChart xLabel="position on screen (mm)" yLabel="relative intensity" yDomain={[0, 1]} series={[{ label: 'probability density (scaled)', color: '#22d3ee', points: curve, fill: true }]} />
        <canvas ref={canvas} width={600} height={160} className="mt-3 w-full rounded-lg bg-black/60" aria-label="Particle detections" />
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {[1, 50, 1000].map((k) => <Button key={k} onClick={() => fire(k)}>Fire {k}</Button>)}
          <span className="font-mono text-sm">{hits} detections</span>
        </div>
      </Card>
      <Card title="de Broglie wavelength" className="lg:col-span-2">
        <Tex block math={'\\lambda=\\frac{h}{p}=\\frac{h}{mv}'} />
        <Slider label="Electron speed (non-relativistic)" value={speed} min={1e4} max={2e7} step={1e4} display={`${speed.toExponential(2)} m/s`} onChange={setSpeed} />
        <div className="grid gap-2 sm:grid-cols-2">
          <Stat label="Electron" value={`${(deBroglie(CONSTANTS.electronMass, speed) * 1e9).toPrecision(3)} nm`} />
          <Stat label="A 0.15 kg ball at 30 m/s" value={`${deBroglie(0.15, 30).toExponential(2)} m`} hint="far too small to show interference" />
        </div>
      </Card>
    </div>
  );
}

type PotentialKind = 'free' | 'barrier' | 'step' | 'well' | 'harmonic';

const GRID = 512;
const LENGTH = 100;

function potential(kind: PotentialKind, x: number, height: number, width: number): number {
  if (kind === 'barrier') return Math.abs(x) < width / 2 ? height : 0;
  if (kind === 'step') return x > 0 ? height : 0;
  if (kind === 'well') return Math.abs(x) < width * 2 ? -height : 0;
  if (kind === 'harmonic') return 0.5 * 0.01 * x * x;
  return 0;
}

export function WavePacket({ initialKind = 'free' }: { initialKind?: PotentialKind }) {
  const [kind, setKind] = useState<PotentialKind>(initialKind);
  const [height, setHeight] = useState(1.1);
  const [width, setWidth] = useState(2);
  const [momentum, setMomentum] = useState(1.5);
  const [running, setRunning] = useState(false);
  const [, setFrame] = useState(0);

  const sim = useMemo(() => {
    const s = new Schrodinger1D(GRID, LENGTH);
    s.potential = Float64Array.from(s.x, (x) => potential(kind, x, height, width));
    s.gaussian(-18, 3, momentum);
    return s;
  }, [kind, height, width, momentum]);

  useEffect(() => setRunning(false), [sim]);

  useAnimationFrame(() => {
    sim.step(0.02, 8);
    setFrame((f) => f + 1);
    // The grid is periodic: stop before the packet wraps around.
    if (sim.time >= 30 / Math.max(momentum, 0.5)) {
      setRunning(false);
      completeExperiment(`wave-packet-${kind}`);
    }
  }, running);

  const rho = sim.density();
  const peak = Math.max(0.15, ...rho);
  const m = sim.moments();
  const vScale = peak / Math.max(2.5, height);
  const E = (momentum ** 2) / 2 + 1 / (8 * 9);

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
      <Card title="Set up (units ħ = m = 1)">
        <Select<PotentialKind> label="Potential V(x)" value={kind} onChange={setKind} options={[
          { value: 'free', label: 'Free particle' }, { value: 'barrier', label: 'Barrier (tunnelling)' },
          { value: 'step', label: 'Step' }, { value: 'well', label: 'Square well' }, { value: 'harmonic', label: 'Harmonic trap' },
        ]} />
        {(kind === 'barrier' || kind === 'step' || kind === 'well') && <Slider label="Height V₀" value={height} min={0.1} max={2.5} onChange={setHeight} />}
        {(kind === 'barrier' || kind === 'well') && <Slider label="Width" value={width} min={0.4} max={5} step={0.2} onChange={setWidth} />}
        <Slider label="Mean momentum p₀" value={momentum} min={0.5} max={2.5} step={0.1} onChange={setMomentum} />
        <div className="flex gap-2">
          <Button variant="primary" onClick={() => setRunning(!running)}>{running ? 'Pause' : 'Run'}</Button>
          <Button onClick={() => { setRunning(false); sim.gaussian(-18, 3, momentum); setFrame((f) => f + 1); }}>Restart</Button>
        </div>
        <p className="mt-2 text-xs text-indigo-300">Mean energy ⟨E⟩ ≈ {E.toFixed(3)} (kinetic).</p>
      </Card>
      <Card title={`|ψ(x,t)|² at t = ${sim.time.toFixed(2)}`}>
        <LineChart height={300} xLabel="x" yLabel="probability density" yDomain={[Math.min(0, kind === 'well' ? -height * vScale : 0), peak * 1.1]} series={[
          { label: '|ψ|²', color: '#22d3ee', fill: true, points: Array.from(sim.x, (x, i) => [x, rho[i]!]) },
          { label: 'V(x) (scaled)', color: '#f472b6', points: Array.from(sim.x, (x, i) => [x, sim.potential[i]! * vScale]) },
        ]} />
        <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
          <Stat label="Norm" value={sim.norm().toFixed(6)} />
          <Stat label="⟨x⟩" value={m.x.toFixed(2)} />
          <Stat label="Δx·Δp" value={(m.dx * m.dp).toFixed(3)} hint="≥ 0.5" />
          <Stat label="P(x > right edge)" value={sim.probabilityRightOf(kind === 'barrier' ? width / 2 : 0).toFixed(3)} />
        </div>
        <p className="mt-2 text-xs text-indigo-400">Split-operator (Fourier) method on a 512-point periodic grid; the run stops before wrap-around.</p>
      </Card>
    </div>
  );
}

export function SchrodingerModule() {
  return (
    <div className="space-y-4">
      <Card title="The time-dependent Schrödinger equation">
        <Tex block math={'i\\hbar\\frac{\\partial\\psi}{\\partial t}=\\Big[-\\frac{\\hbar^2}{2m}\\frac{\\partial^2}{\\partial x^2}+V(x)\\Big]\\psi'} />
        <p className="text-sm text-indigo-200">The evolution is linear and unitary: total probability stays exactly 1. A localised packet spreads because it contains a range of momenta.</p>
      </Card>
      <WavePacket />
    </div>
  );
}

export function Tunnelling() {
  const [V0, setV0] = useState(3);
  const [a, setA] = useState(1);
  const [E, setE] = useState(1.5);
  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Rectangular barrier (ħ = m = 1)">
          <Slider label="Barrier height V₀" value={V0} min={0.5} max={8} step={0.1} onChange={setV0} />
          <Slider label="Barrier width a" value={a} min={0.2} max={4} step={0.1} onChange={setA} />
          <Slider label="Particle energy E" value={E} min={0.05} max={12} step={0.05} onChange={setE} />
          <Tex block math={'T=\\Big[1+\\frac{V_0^2\\sinh^2(\\kappa a)}{4E(V_0-E)}\\Big]^{-1},\\quad\\kappa=\\sqrt{2(V_0-E)}\\quad(E<V_0)'} />
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Transmission T" value={transmission(E, V0, a).toFixed(5)} />
            <Stat label="Reflection R" value={(1 - transmission(E, V0, a)).toFixed(5)} />
          </div>
          {E < V0 && <Callout>E is below the barrier: a classical particle would always reflect.</Callout>}
        </Card>
        <Card title="Transmission versus energy">
          <LineChart xLabel="E" yLabel="T" yDomain={[0, 1]} series={[
            { label: 'T(E)', color: '#22d3ee', points: Array.from({ length: 300 }, (_, i) => [0.04 * (i + 1), transmission(0.04 * (i + 1), V0, a)]) },
            { label: 'V₀', color: '#f472b6', dashed: true, points: [[V0, 0], [V0, 1]] },
          ]} />
          <p className="text-xs text-indigo-300">Above V₀ the peaks with T = 1 are transmission resonances (sin k′a = 0).</p>
        </Card>
      </div>
      <WavePacket initialKind="barrier" />
    </div>
  );
}

export function Uncertainty() {
  const [sigma, setSigma] = useState(1);
  const sim = useMemo(() => {
    const s = new Schrodinger1D(GRID, 60);
    s.gaussian(0, sigma, 0);
    return s;
  }, [sigma]);
  const rho = sim.density();
  const m = sim.moments();
  const momentum = Array.from({ length: 201 }, (_, i) => {
    const p = -4 + i * 0.04;
    return [p, Math.sqrt((2 * sigma * sigma) / Math.PI) * Math.exp(-2 * sigma * sigma * p * p)] as [number, number];
  });
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Card title="Squeeze position, spread momentum" className="lg:col-span-2">
        <Tex block math={'\\Delta x\\,\\Delta p\\ge\\frac{\\hbar}{2}\\qquad\\text{and in general}\\qquad\\Delta A\\,\\Delta B\\ge\\tfrac12\\big|\\langle[A,B]\\rangle\\big|'} />
        <Slider label="Position width σ" value={sigma} min={0.3} max={4} onChange={setSigma} />
        <div className="grid grid-cols-3 gap-2">
          <Stat label="Δx (numerical)" value={m.dx.toFixed(3)} />
          <Stat label="Δp (numerical)" value={m.dp.toFixed(3)} />
          <Stat label="Product" value={(m.dx * m.dp).toFixed(4)} hint="Gaussian saturates 0.5" />
        </div>
      </Card>
      <Card title="Position density |ψ(x)|²">
        <LineChart xDomain={[-12, 12]} xLabel="x" series={[{ label: '|ψ(x)|²', color: '#22d3ee', fill: true, points: Array.from(sim.x, (x, i) => [x, rho[i]!] as [number, number]).filter(([x]) => Math.abs(x) <= 12) }]} />
      </Card>
      <Card title="Momentum density |φ(p)|²">
        <LineChart xLabel="p (ħ = 1)" series={[{ label: '|φ(p)|²', color: '#a78bfa', fill: true, points: momentum }]} />
      </Card>
    </div>
  );
}
