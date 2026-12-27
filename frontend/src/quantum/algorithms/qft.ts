/** Quantum Fourier transform built from H, controlled-phase and SWAP gates. */
import { expi, scale, type Complex } from '../complex';
import { build, type Circuit } from '../circuit';
import { type GateName } from '../gates';
import { type State, applyGate, basisState } from '../state';

export interface QftGate {
  gate: GateName;
  qubits: number[];
  theta?: number;
  note: string;
}

export function qftGates(n: number, inverse = false): QftGate[] {
  const gates: QftGate[] = [];
  for (let j = 0; j < n; j++) {
    gates.push({ gate: 'H', qubits: [j], note: `Hadamard on q${j}: phase e^{2πi·0.x${j}}` });
    for (let k = j + 1; k < n; k++) {
      gates.push({
        gate: 'CP', qubits: [k, j], theta: Math.PI / 2 ** (k - j),
        note: `Controlled phase π/${2 ** (k - j)} from q${k} onto q${j}`,
      });
    }
  }
  for (let i = 0; i < Math.floor(n / 2); i++) {
    gates.push({ gate: 'SWAP', qubits: [i, n - 1 - i], note: `SWAP q${i} ↔ q${n - 1 - i} to fix bit order` });
  }
  if (!inverse) return gates;
  return gates.reverse().map((g) => (g.theta === undefined ? g : { ...g, theta: -g.theta, note: `${g.note} (inverse)` }));
}

export const applyQft = (state: State, inverse = false): State =>
  qftGates(Math.round(Math.log2(state.length)), inverse).reduce(
    (s, g) => applyGate(s, g.gate, g.qubits, g.theta), state,
  );

export const qftCircuit = (n: number, inverse = false): Circuit =>
  build(n, qftGates(n, inverse).map((g) => [g.gate, g.qubits, g.theta]));

/** Textbook definition: QFT|j⟩ = N^-1/2 Σ_k e^{2πijk/N}|k⟩. Used to verify the circuit. */
export function dftOfBasis(n: number, j: number): State {
  const N = 1 << n;
  return Array.from({ length: N }, (_, k): Complex => scale(expi((2 * Math.PI * j * k) / N), 1 / Math.sqrt(N)));
}

export interface QftStep {
  title: string;
  state: State;
}

export function qftSteps(n: number, input: number, inverse = false, initial?: State): QftStep[] {
  let s = initial ?? basisState(n, input);
  const steps: QftStep[] = [{ title: 'Input state', state: s }];
  for (const g of qftGates(n, inverse)) {
    s = applyGate(s, g.gate, g.qubits, g.theta);
    steps.push({ title: g.note, state: s });
  }
  return steps;
}
