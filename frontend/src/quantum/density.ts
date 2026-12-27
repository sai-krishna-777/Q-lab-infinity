/** Density matrices, partial trace, entropy, noise channels and two-qubit correlations. */
import { c, abs, mul, sub, type Complex, ZERO, add } from './complex';
import {
  type Matrix, dagger, eigHermitian, matAdd, matMul, matScale, outer, trace, zeros, kron,
} from './linalg';
import { singleMatrix } from './gates';
import { type State, numQubits, applyMatrix } from './state';

export const densityFromState = (state: State): Matrix => outer(state, state);

/**
 * Partial trace of an n-qubit density matrix, keeping the qubits in `keep`
 * (qubit 0 = most significant bit). Everything else is traced out.
 */
export function partialTrace(rho: Matrix, keep: number[]): Matrix {
  const n = Math.round(Math.log2(rho.length));
  const traced = Array.from({ length: n }, (_, q) => q).filter((q) => !keep.includes(q));
  const compose = (keptIndex: number, tracedIndex: number): number => {
    let full = 0;
    keep.forEach((q, i) => {
      if ((keptIndex >> (keep.length - 1 - i)) & 1) full |= 1 << (n - 1 - q);
    });
    traced.forEach((q, i) => {
      if ((tracedIndex >> (traced.length - 1 - i)) & 1) full |= 1 << (n - 1 - q);
    });
    return full;
  };
  const dim = 1 << keep.length;
  const out = zeros(dim);
  for (let i = 0; i < dim; i++) {
    for (let j = 0; j < dim; j++) {
      let sum: Complex = ZERO;
      for (let k = 0; k < 1 << traced.length; k++) sum = add(sum, rho[compose(i, k)]![compose(j, k)]!);
      out[i]![j] = sum;
    }
  }
  return out;
}

export const reducedDensity = (state: State, keep: number[]): Matrix =>
  partialTrace(densityFromState(state), keep);

export const purity = (rho: Matrix): number => trace(matMul(rho, rho)).re;

/** Von Neumann entropy S(ρ) = −Tr ρ log₂ρ, in bits. */
export function entropy(rho: Matrix): number {
  const s = eigHermitian(rho).values.reduce((sum, l) => (l > 1e-12 ? sum - l * Math.log2(l) : sum), 0);
  return Math.max(0, s);
}

export interface BlochVector {
  x: number;
  y: number;
  z: number;
}

/** r = (Tr ρX, Tr ρY, Tr ρZ) for a single-qubit ρ. */
export const blochVector = (rho: Matrix): BlochVector => ({
  x: 2 * rho[1]![0]!.re,
  y: 2 * rho[1]![0]!.im,
  z: rho[0]![0]!.re - rho[1]![1]!.re,
});

export const rhoFromBloch = ({ x, y, z }: BlochVector): Matrix => [
  [c((1 + z) / 2), c(x / 2, -y / 2)],
  [c(x / 2, y / 2), c((1 - z) / 2)],
];

export const qubitBloch = (state: State, qubit: number): BlochVector =>
  blochVector(reducedDensity(state, [qubit]));

export const blochLength = (v: BlochVector): number => Math.hypot(v.x, v.y, v.z);

/** Concurrence of a pure two-qubit state: 2|ad − bc|. */
export function concurrence(state: State): number {
  if (state.length !== 4) throw new Error('Concurrence here is defined for two qubits');
  const [a, b, cc, d] = state as [Complex, Complex, Complex, Complex];
  return 2 * abs(sub(mul(a, d), mul(b, cc)));
}

export const applyKraus = (rho: Matrix, kraus: Matrix[]): Matrix =>
  kraus.reduce<Matrix>(
    (sum, k) => matAdd(sum, matMul(k, matMul(rho, dagger(k)))),
    zeros(rho.length),
  );

export const unitaryEvolve = (rho: Matrix, u: Matrix): Matrix => matMul(u, matMul(rho, dagger(u)));

const clamp01 = (p: number) => Math.min(1, Math.max(0, p));

/** T1 relaxation: |1⟩ decays to |0⟩ with probability γ. */
export function amplitudeDamping(gamma: number): Matrix[] {
  const g = clamp01(gamma);
  return [
    [[c(1), ZERO], [ZERO, c(Math.sqrt(1 - g))]],
    [[ZERO, c(Math.sqrt(g))], [ZERO, ZERO]],
  ];
}

/** Pure dephasing: coherences shrink by √(1−λ), populations are unchanged. */
export function phaseDamping(lambda: number): Matrix[] {
  const l = clamp01(lambda);
  return [
    [[c(1), ZERO], [ZERO, c(Math.sqrt(1 - l))]],
    [[ZERO, ZERO], [ZERO, c(Math.sqrt(l))]],
  ];
}

/** ρ → (1−p)ρ + p I/2 */
export function depolarizing(p: number): Matrix[] {
  const q = clamp01(p);
  return [
    matScale(singleMatrix('I'), c(Math.sqrt(1 - (3 * q) / 4))),
    matScale(singleMatrix('X'), c(Math.sqrt(q) / 2)),
    matScale(singleMatrix('Y'), c(Math.sqrt(q) / 2)),
    matScale(singleMatrix('Z'), c(Math.sqrt(q) / 2)),
  ];
}

/** Statistical mixture Σ p_i |ψ_i⟩⟨ψ_i| (weights are normalised). */
export function mixture(states: State[], weights: number[]): Matrix {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0) throw new Error('Weights must have a positive sum');
  return states.reduce<Matrix>(
    (sum, s, i) => matAdd(sum, matScale(densityFromState(s), c(weights[i]! / total))),
    zeros(states[0]!.length),
  );
}

export const expectation = (rho: Matrix, observable: Matrix): number =>
  trace(matMul(rho, observable)).re;

/** Observable cos(a)·Z + sin(a)·X (measurement direction in the x–z plane). */
export const planeObservable = (angle: number): Matrix => [
  [c(Math.cos(angle)), c(Math.sin(angle))],
  [c(Math.sin(angle)), c(-Math.cos(angle))],
];

/** E(a,b) = ⟨A(a) ⊗ B(b)⟩ for a pure two-qubit state. */
export const correlation = (state: State, a: number, b: number): number =>
  expectation(densityFromState(state), kron(planeObservable(a), planeObservable(b)));

/** CHSH combination S = E(a,b) − E(a,b') + E(a',b) + E(a',b'). Classical bound |S| ≤ 2. */
export const chsh = (state: State, a = 0, a2 = Math.PI / 2, b = Math.PI / 4, b2 = (3 * Math.PI) / 4): number =>
  correlation(state, a, b) - correlation(state, a, b2) + correlation(state, a2, b) + correlation(state, a2, b2);

/** Outcome probabilities (++, +−, −+, −−) when A and B measure along angles a and b. */
export function jointProbabilities(state: State, a: number, b: number): number[] {
  const n = numQubits(state);
  if (n !== 2) throw new Error('Two qubits required');
  const rotated = applyMatrix(applyMatrix(state, singleMatrix('RY', -a), 0), singleMatrix('RY', -b), 1);
  return rotated.map((z) => z.re * z.re + z.im * z.im);
}
