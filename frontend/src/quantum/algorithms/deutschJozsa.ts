/** Deutsch–Jozsa with an explicit ancilla and bit oracle U_f|x⟩|y⟩ = |x⟩|y ⊕ f(x)⟩. */
import { ZERO } from '../complex';
import { singleMatrix } from '../gates';
import { type State, applyMatrix, basisState } from '../state';
import { sampleIndex, seededRng } from '../measurement';

export type OracleKind = 'constant0' | 'constant1' | 'parity' | 'random';

/** Truth table of f: {0,1}^n → {0,1}, guaranteed constant or balanced. */
export function truthTable(n: number, kind: OracleKind, mask = 1, seed = 1): number[] {
  const size = 1 << n;
  if (kind === 'constant0') return new Array<number>(size).fill(0);
  if (kind === 'constant1') return new Array<number>(size).fill(1);
  if (kind === 'parity') {
    const s = mask % size || 1;
    return Array.from({ length: size }, (_, x) => {
      let v = x & s;
      let parity = 0;
      while (v) {
        parity ^= v & 1;
        v >>= 1;
      }
      return parity;
    });
  }
  const table: number[] = Array.from({ length: size }, (_, i) => (i < size / 2 ? 0 : 1));
  const rng = seededRng(seed);
  for (let i = size - 1; i > 0; i--) {
    const j = sampleIndex(new Array<number>(i + 1).fill(1), rng);
    [table[i], table[j]] = [table[j]!, table[i]!];
  }
  return table;
}

export function applyOracle(state: State, table: number[]): State {
  return state.map((_, i) => state[table[i >> 1] ? i ^ 1 : i] ?? ZERO);
}

export interface DJStep {
  title: string;
  detail: string;
  latex: string;
  state: State;
}

export function deutschJozsa(n: number, table: number[]) {
  if (n < 1 || n > 6 || table.length !== 1 << n) throw new Error('Unsupported oracle size');
  const H = singleMatrix('H');
  const steps: DJStep[] = [];
  const push = (title: string, detail: string, latex: string, state: State) =>
    steps.push({ title, detail, latex, state });
  let s = basisState(n + 1, 1);
  push('Initialise', 'Input register in |0…0⟩ and the ancilla in |1⟩.', '|0\\rangle^{\\otimes n}|1\\rangle', s);
  for (let q = 0; q <= n; q++) s = applyMatrix(s, H, q);
  push('Superposition', 'Hadamard on every qubit. All inputs are now present at once, ancilla in |−⟩.',
    '\\frac{1}{\\sqrt{2^n}}\\sum_x|x\\rangle|-\\rangle', s);
  s = applyOracle(s, table);
  push('Oracle (phase kickback)', 'One query writes f(x) into the sign of each amplitude.',
    '\\frac{1}{\\sqrt{2^n}}\\sum_x(-1)^{f(x)}|x\\rangle|-\\rangle', s);
  for (let q = 0; q < n; q++) s = applyMatrix(s, H, q);
  push('Interference', 'Hadamard on the input register makes the signed amplitudes interfere.',
    '\\sum_y\\Big[\\tfrac{1}{2^n}\\sum_x(-1)^{f(x)+x\\cdot y}\\Big]|y\\rangle|-\\rangle', s);
  const inputProbs = Array.from({ length: 1 << n }, (_, y) =>
    [0, 1].reduce((p, b) => p + s[(y << 1) | b]!.re ** 2 + s[(y << 1) | b]!.im ** 2, 0),
  );
  const verdict: 'constant' | 'balanced' = inputProbs[0]! > 0.5 ? 'constant' : 'balanced';
  push('Measure', `P(0…0) = ${inputProbs[0]!.toFixed(4)}, so f is ${verdict}.`,
    'P(0^n)=\\Big|\\tfrac{1}{2^n}\\sum_x(-1)^{f(x)}\\Big|^2', s);
  return { steps, inputProbs, verdict };
}
