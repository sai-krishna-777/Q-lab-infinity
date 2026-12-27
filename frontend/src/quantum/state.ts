/**
 * Statevector simulation.
 * Convention: qubit 0 is the MOST significant bit (leftmost in |q0 q1 …⟩, top wire in circuits).
 */
import { Complex, ZERO, ONE, abs, abs2, add, arg, c, expi, mul, scale } from './complex';
import { type Matrix, type Vector, inner, normalize } from './linalg';
import { type GateName, type SingleGate, type TwoGate, isTwoGate, singleMatrix } from './gates';

export type State = Vector;

export const MAX_QUBITS = 10;

export const numQubits = (state: State): number => Math.round(Math.log2(state.length));

export function basisState(n: number, index = 0): State {
  if (!Number.isInteger(n) || n < 1 || n > 16) throw new Error('Qubit count out of range');
  const s: State = Array.from({ length: 1 << n }, () => ZERO);
  s[index] = ONE;
  return s;
}

export const basisLabel = (index: number, n: number): string => index.toString(2).padStart(n, '0');

/** |ψ⟩ = cos(θ/2)|0⟩ + e^{iφ} sin(θ/2)|1⟩ */
export const fromBloch = (theta: number, phi: number): State => [
  c(Math.cos(theta / 2)),
  scale(expi(phi), Math.sin(theta / 2)),
];

/** Bloch angles of a pure single-qubit state (global phase removed). */
export function blochAngles(state: State): { theta: number; phi: number } {
  const [a, b] = state as [Complex, Complex];
  const theta = 2 * Math.atan2(abs(b), abs(a));
  let phi = abs(a) < 1e-9 || abs(b) < 1e-9 ? 0 : arg(b) - arg(a);
  phi = ((phi % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI);
  if (2 * Math.PI - phi < 1e-9) phi = 0;
  return { theta, phi };
}

const bitMask = (n: number, q: number): number => {
  if (!Number.isInteger(q) || q < 0 || q >= n) throw new Error(`Qubit ${q} does not exist`);
  return 1 << (n - 1 - q);
};

/** Apply a 2×2 matrix to `target`, optionally only where `control` is |1⟩. */
export function applyMatrix(state: State, u: Matrix, target: number, control?: number): State {
  const n = numQubits(state);
  const t = bitMask(n, target);
  const ctl = control === undefined ? 0 : bitMask(n, control);
  if (control === target) throw new Error('Control and target must differ');
  const out = state.slice();
  const [[u00, u01], [u10, u11]] = u as [[Complex, Complex], [Complex, Complex]];
  for (let i = 0; i < state.length; i++) {
    if (i & t || (ctl && !(i & ctl))) continue;
    const j = i | t;
    const a = state[i]!;
    const b = state[j]!;
    out[i] = add(mul(u00, a), mul(u01, b));
    out[j] = add(mul(u10, a), mul(u11, b));
  }
  return out;
}

export function applySwap(state: State, qa: number, qb: number): State {
  const n = numQubits(state);
  const a = bitMask(n, qa);
  const b = bitMask(n, qb);
  if (qa === qb) throw new Error('SWAP needs two different qubits');
  return state.map((_, i) => {
    const bitA = i & a ? 1 : 0;
    const bitB = i & b ? 1 : 0;
    return state[bitA === bitB ? i : i ^ a ^ b]!;
  });
}

/** Apply any library gate. For controlled gates `qubits` is [control, target]. */
export function applyGate(state: State, gate: GateName, qubits: number[], theta = 0): State {
  if (isTwoGate(gate)) {
    const [p, q] = qubits as [number, number];
    switch (gate as TwoGate) {
      case 'CNOT': return applyMatrix(state, singleMatrix('X'), q, p);
      case 'CZ': return applyMatrix(state, singleMatrix('Z'), q, p);
      case 'CP': return applyMatrix(state, singleMatrix('P', theta), q, p);
      case 'SWAP': return applySwap(state, p, q);
    }
  }
  return applyMatrix(state, singleMatrix(gate as SingleGate, theta), qubits[0]!);
}

export const probabilities = (state: State): number[] => state.map(abs2);

export const totalProbability = (state: State): number => state.reduce((s, a) => s + abs2(a), 0);

export const fidelity = (a: State, b: State): number => abs2(inner(a, b));

export { normalize };
