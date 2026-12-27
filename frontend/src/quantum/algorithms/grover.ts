/** Grover search: exact statevector simulation with a phase oracle and the diffusion operator. */
import { scale, add, type Complex, ZERO } from '../complex';
import { singleMatrix } from '../gates';
import { type State, applyMatrix, basisState, numQubits } from '../state';

export const hadamardAll = (state: State): State => {
  let s = state;
  for (let q = 0; q < numQubits(state); q++) s = applyMatrix(s, singleMatrix('H'), q);
  return s;
};

/** O|x⟩ = −|x⟩ for marked x. */
export const oracle = (state: State, marked: number[]): State =>
  state.map((a, i) => (marked.includes(i) ? scale(a, -1) : a));

/** D = 2|s⟩⟨s| − I: inversion about the mean amplitude. */
export function diffusion(state: State): State {
  const mean = scale(state.reduce<Complex>((s, a) => add(s, a), ZERO), 1 / state.length);
  return state.map((a) => add(scale(mean, 2), scale(a, -1)));
}

export const groverAngle = (n: number, markedCount: number): number =>
  Math.asin(Math.sqrt(markedCount / (1 << n)));

/** P(success after k iterations) = sin²((2k+1)θ). */
export const successTheory = (n: number, markedCount: number, k: number): number =>
  Math.sin((2 * k + 1) * groverAngle(n, markedCount)) ** 2;

export const optimalIterations = (n: number, markedCount: number): number =>
  Math.max(0, Math.round(Math.PI / (4 * groverAngle(n, markedCount)) - 0.5));

export interface GroverStep {
  kind: 'init' | 'superposition' | 'oracle' | 'diffusion';
  iteration: number;
  state: State;
  success: number;
}

export function groverSteps(n: number, marked: number[], iterations: number): GroverStep[] {
  if (n < 2 || n > 8) throw new Error('Use 2–8 qubits');
  if (!marked.length || marked.length >= 1 << n || marked.some((m) => m < 0 || m >= 1 << n)) {
    throw new Error('Choose at least one, but not every, basis state');
  }
  const success = (s: State) => marked.reduce((p, m) => p + s[m]!.re ** 2 + s[m]!.im ** 2, 0);
  const steps: GroverStep[] = [];
  const push = (kind: GroverStep['kind'], iteration: number, state: State) =>
    steps.push({ kind, iteration, state, success: success(state) });
  let s = basisState(n);
  push('init', 0, s);
  s = hadamardAll(s);
  push('superposition', 0, s);
  for (let k = 1; k <= iterations; k++) {
    s = oracle(s, marked);
    push('oracle', k, s);
    s = diffusion(s);
    push('diffusion', k, s);
  }
  return steps;
}
