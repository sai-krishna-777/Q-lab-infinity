/**
 * One-dimensional quantum mechanics.
 * Numerical routines use natural units ħ = m = 1 unless a function says otherwise.
 */
import { fft } from './fft';

export const CONSTANTS = {
  h: 6.62607015e-34,
  hbar: 1.054571817e-34,
  electronMass: 9.1093837015e-31,
  eV: 1.602176634e-19,
} as const;

/** de Broglie wavelength (m) of a particle with mass (kg) and speed (m/s), non-relativistic. */
export const deBroglie = (mass: number, speed: number): number => CONSTANTS.h / (mass * speed);

/**
 * Double-slit intensity on a distant screen (Fraunhofer), normalised to 1 at the centre.
 * `visibility` V ∈ [0,1] models which-path information: V = 1 full interference, V = 0 none.
 */
export function doubleSlit(x: number, wavelength: number, separation: number, width: number, distance: number, visibility = 1): number {
  const sin = x / Math.hypot(x, distance);
  const beta = (Math.PI * width * sin) / wavelength;
  const envelope = Math.abs(beta) < 1e-9 ? 1 : (Math.sin(beta) / beta) ** 2;
  const delta = (2 * Math.PI * separation * sin) / wavelength;
  return (envelope * (1 + visibility * Math.cos(delta))) / 2;
}

/** Particle in an infinite well of width L: ψ_n(x) = √(2/L) sin(nπx/L). */
export const boxWavefunction = (n: number, x: number, L: number): number =>
  x < 0 || x > L ? 0 : Math.sqrt(2 / L) * Math.sin((n * Math.PI * x) / L);

/** E_n = n²π²ħ²/(2mL²) in joules. */
export const boxEnergy = (n: number, L: number, mass: number = CONSTANTS.electronMass): number =>
  (n * n * Math.PI ** 2 * CONSTANTS.hbar ** 2) / (2 * mass * L * L);

/** Harmonic-oscillator eigenfunction with m = ω = ħ = 1 (stable normalised Hermite recursion). */
export function oscillatorWavefunction(n: number, x: number): number {
  let prev = 0;
  let current = Math.PI ** -0.25 * Math.exp((-x * x) / 2);
  for (let k = 1; k <= n; k++) {
    const next = Math.sqrt(2 / k) * x * current - Math.sqrt((k - 1) / k) * prev;
    prev = current;
    current = next;
  }
  return current;
}

export const oscillatorEnergy = (n: number, omega = 1): number => (n + 0.5) * omega;

export interface BoundState {
  energy: number;
  parity: 'even' | 'odd';
  k: number;
  kappa: number;
}

/**
 * Bound states of a finite square well V = −V0 for |x| < a (ħ = m = 1).
 * Energies are measured from the bottom of the well (0 < E < V0).
 */
export function finiteWell(V0: number, a: number): BoundState[] {
  if (V0 <= 0 || a <= 0) return [];
  const z0 = a * Math.sqrt(2 * V0);
  const states: BoundState[] = [];
  const count = Math.floor(z0 / (Math.PI / 2)) + 1;
  for (let i = 0; i < count; i++) {
    const even = i % 2 === 0;
    let lo = (i * Math.PI) / 2 + 1e-12;
    let hi = Math.min(((i + 1) * Math.PI) / 2 - 1e-12, z0 - 1e-12);
    if (hi <= lo) continue;
    const f = (z: number) => {
      const rhs = Math.sqrt(Math.max(0, z0 * z0 - z * z));
      return (even ? z * Math.tan(z) : -z / Math.tan(z)) - rhs;
    };
    if (f(lo) > 0 || f(hi) < 0) continue;
    for (let it = 0; it < 100; it++) {
      const mid = (lo + hi) / 2;
      if (f(mid) > 0) hi = mid;
      else lo = mid;
    }
    const z = (lo + hi) / 2;
    const k = z / a;
    states.push({ energy: (k * k) / 2, parity: even ? 'even' : 'odd', k, kappa: Math.sqrt(z0 * z0 - z * z) / a });
  }
  return states;
}

/** Normalised finite-well eigenfunction for a state returned by `finiteWell`. */
export function finiteWellWavefunction(s: BoundState, a: number, x: number): number {
  const { k, kappa, parity } = s;
  const edge = parity === 'even' ? Math.cos(k * a) : Math.sin(k * a);
  const insideIntegral = parity === 'even' ? a + Math.sin(2 * k * a) / (2 * k) : a - Math.sin(2 * k * a) / (2 * k);
  const norm = 1 / Math.sqrt(insideIntegral + (edge * edge) / kappa);
  if (Math.abs(x) <= a) return norm * (parity === 'even' ? Math.cos(k * x) : Math.sin(k * x));
  const sign = parity === 'odd' && x < 0 ? -1 : 1;
  return norm * sign * edge * Math.exp(-kappa * (Math.abs(x) - a));
}

/** Exact transmission probability through a rectangular barrier (height V0, width a, ħ = m = 1). */
export function transmission(E: number, V0: number, a: number): number {
  if (E <= 0) return 0;
  if (V0 === 0) return 1;
  const d = V0 - E;
  if (Math.abs(d) < 1e-9) return 1 / (1 + (a * a * V0) / 2);
  if (d > 0) {
    const kappa = Math.sqrt(2 * d);
    return 1 / (1 + (V0 * V0 * Math.sinh(kappa * a) ** 2) / (4 * E * d));
  }
  const k2 = Math.sqrt(-2 * d);
  return 1 / (1 + (V0 * V0 * Math.sin(k2 * a) ** 2) / (4 * E * -d));
}

/** Split-operator (Strang) solver for iħ ∂ψ/∂t = [−½∂²/∂x² + V(x)]ψ on a periodic grid. */
export class Schrodinger1D {
  readonly x: Float64Array;
  readonly dx: number;
  re: Float64Array;
  im: Float64Array;
  time = 0;
  private readonly k: Float64Array;

  constructor(
    readonly size: number,
    readonly length: number,
    public potential: Float64Array = new Float64Array(size),
  ) {
    this.dx = length / size;
    this.x = Float64Array.from({ length: size }, (_, i) => -length / 2 + i * this.dx);
    this.k = Float64Array.from({ length: size }, (_, i) => ((i < size / 2 ? i : i - size) * 2 * Math.PI) / length);
    this.re = new Float64Array(size);
    this.im = new Float64Array(size);
  }

  /** Gaussian packet with centre x0, position spread sigma and mean momentum p0. */
  gaussian(x0: number, sigma: number, p0: number): void {
    for (let i = 0; i < this.size; i++) {
      const g = Math.exp(-(((this.x[i]! - x0) / (2 * sigma)) ** 2));
      this.re[i] = g * Math.cos(p0 * this.x[i]!);
      this.im[i] = g * Math.sin(p0 * this.x[i]!);
    }
    this.time = 0;
    const s = 1 / Math.sqrt(this.norm());
    for (let i = 0; i < this.size; i++) {
      this.re[i] = this.re[i]! * s;
      this.im[i] = this.im[i]! * s;
    }
  }

  private phase(angle: (i: number) => number): void {
    for (let i = 0; i < this.size; i++) {
      const t = angle(i);
      const c = Math.cos(t);
      const s = Math.sin(t);
      const r = this.re[i]!;
      const m = this.im[i]!;
      this.re[i] = r * c - m * s;
      this.im[i] = r * s + m * c;
    }
  }

  step(dt: number, steps = 1): void {
    for (let n = 0; n < steps; n++) {
      this.phase((i) => (-this.potential[i]! * dt) / 2);
      fft(this.re, this.im, false);
      this.phase((i) => (-(this.k[i]! ** 2) * dt) / 2);
      fft(this.re, this.im, true);
      for (let i = 0; i < this.size; i++) {
        this.re[i] = this.re[i]! / this.size;
        this.im[i] = this.im[i]! / this.size;
      }
      this.phase((i) => (-this.potential[i]! * dt) / 2);
      this.time += dt;
    }
  }

  density(): number[] {
    return Array.from(this.re, (r, i) => r * r + this.im[i]! ** 2);
  }

  norm(): number {
    return this.density().reduce((a, b) => a + b, 0) * this.dx;
  }

  /** Probability found at x > boundary. */
  probabilityRightOf(boundary: number): number {
    return this.density().reduce((s, p, i) => (this.x[i]! > boundary ? s + p * this.dx : s), 0);
  }

  /** ⟨x⟩, Δx, ⟨p⟩, Δp. */
  moments(): { x: number; dx: number; p: number; dp: number } {
    const rho = this.density();
    const norm = rho.reduce((a, b) => a + b, 0);
    const mean = rho.reduce((s, p, i) => s + p * this.x[i]!, 0) / norm;
    const varX = rho.reduce((s, p, i) => s + p * (this.x[i]! - mean) ** 2, 0) / norm;
    const re = Float64Array.from(this.re);
    const im = Float64Array.from(this.im);
    fft(re, im, false);
    const w = Array.from(re, (r, i) => r * r + im[i]! ** 2);
    const wn = w.reduce((a, b) => a + b, 0);
    const meanP = w.reduce((s, p, i) => s + p * this.k[i]!, 0) / wn;
    const varP = w.reduce((s, p, i) => s + p * (this.k[i]! - meanP) ** 2, 0) / wn;
    return { x: mean, dx: Math.sqrt(varX), p: meanP, dp: Math.sqrt(varP) };
  }
}
