/** Born-rule sampling and projective measurement in the X, Y and Z bases. */
import { scale, abs2, ZERO } from './complex';
import { singleMatrix } from './gates';
import { type State, applyMatrix, numQubits } from './state';
import { matMul, dagger, type Matrix } from './linalg';

export type Basis = 'Z' | 'X' | 'Y';
export type Rng = () => number;

/** Small seedable PRNG (mulberry32) so experiments can be reproduced. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sampleIndex(probs: number[], rng: Rng = Math.random): number {
  const total = probs.reduce((a, b) => a + b, 0);
  let r = rng() * total;
  for (let i = 0; i < probs.length; i++) {
    r -= probs[i]!;
    if (r < 0) return i;
  }
  for (let i = probs.length - 1; i >= 0; i--) if (probs[i]! > 0) return i;
  return 0;
}

export function sampleCounts(probs: number[], shots: number, rng: Rng = Math.random): number[] {
  if (!Number.isInteger(shots) || shots < 1 || shots > 1_000_000) throw new Error('Invalid shot count');
  const counts = new Array<number>(probs.length).fill(0);
  for (let s = 0; s < shots; s++) {
    const i = sampleIndex(probs, rng);
    counts[i] = counts[i]! + 1;
  }
  return counts;
}

/** Unitary that maps the chosen basis onto the computational basis. */
export function basisChange(basis: Basis): Matrix {
  if (basis === 'X') return singleMatrix('H');
  if (basis === 'Y') return matMul(singleMatrix('H'), singleMatrix('P', -Math.PI / 2));
  return singleMatrix('I');
}

export const BASIS_LABELS: Record<Basis, [string, string]> = {
  Z: ['|0⟩', '|1⟩'],
  X: ['|+⟩', '|−⟩'],
  Y: ['|+i⟩', '|−i⟩'],
};

/** Born probabilities [p0, p1] of measuring `qubit` in `basis`. */
export function qubitProbabilities(state: State, qubit: number, basis: Basis = 'Z'): [number, number] {
  const rotated = applyMatrix(state, basisChange(basis), qubit);
  const mask = 1 << (numQubits(state) - 1 - qubit);
  let p0 = 0;
  let p1 = 0;
  rotated.forEach((a, i) => {
    if (i & mask) p1 += abs2(a);
    else p0 += abs2(a);
  });
  return [p0, p1];
}

/** State after obtaining `outcome` when measuring `qubit` in `basis` (projection + renormalisation). */
export function project(state: State, qubit: number, outcome: 0 | 1, basis: Basis = 'Z'): State {
  const u = basisChange(basis);
  const rotated = applyMatrix(state, u, qubit);
  const mask = 1 << (numQubits(state) - 1 - qubit);
  const kept = rotated.map((a, i) => (((i & mask) !== 0) === (outcome === 1) ? a : ZERO));
  const p = kept.reduce((s, a) => s + abs2(a), 0);
  if (p < 1e-12) throw new Error('Outcome has zero probability');
  return applyMatrix(kept.map((a) => scale(a, 1 / Math.sqrt(p))), dagger(u), qubit);
}

export interface MeasurementResult {
  outcome: 0 | 1;
  probability: number;
  collapsed: State;
}

export function measureQubit(
  state: State, qubit: number, basis: Basis = 'Z', rng: Rng = Math.random,
): MeasurementResult {
  const probs = qubitProbabilities(state, qubit, basis);
  const outcome = sampleIndex(probs, rng) as 0 | 1;
  return { outcome, probability: probs[outcome], collapsed: project(state, qubit, outcome, basis) };
}

/** Standard error of an estimated probability after `shots` samples. */
export const standardError = (p: number, shots: number): number => Math.sqrt((p * (1 - p)) / shots);

export const totalVariationDistance = (p: number[], counts: number[]): number => {
  const shots = counts.reduce((a, b) => a + b, 0);
  return 0.5 * p.reduce((s, pi, i) => s + Math.abs(pi - counts[i]! / shots), 0);
};
