/** Quantum teleportation on three qubits: q0 = message, q1 = Alice's half, q2 = Bob's half. */
import { fromBloch, type State, applyGate, basisState } from '../state';
import { kronVec, type Matrix } from '../linalg';
import { project, qubitProbabilities, sampleIndex, type Rng } from '../measurement';
import { reducedDensity } from '../density';

export interface TeleportStep {
  title: string;
  detail: string;
  latex: string;
  state: State;
  /** Bob's reduced density matrix at this point, given what has happened so far. */
  bob: Matrix;
}

export interface TeleportRun {
  input: State;
  m0: 0 | 1;
  m1: 0 | 1;
  steps: TeleportStep[];
  output: State;
  fidelity: number;
  /** Bob's state before he receives the two classical bits (averaged over outcomes). */
  bobWithoutBits: Matrix;
}

export function teleport(theta: number, phi: number, rng: Rng = Math.random): TeleportRun {
  const input = fromBloch(theta, phi);
  const steps: TeleportStep[] = [];
  const push = (title: string, detail: string, latex: string, state: State) =>
    steps.push({ title, detail, latex, state, bob: reducedDensity(state, [2]) });

  let s = kronVec(input, basisState(2));
  push('Prepare the input', 'Alice holds an unknown qubit on q0. q1 and q2 start in |0⟩.',
    '|\\psi\\rangle_0|00\\rangle_{12}', s);
  s = applyGate(applyGate(s, 'H', [1]), 'CNOT', [1, 2]);
  push('Share a Bell pair', 'H on q1 then CNOT q1→q2 entangles Alice and Bob in |Φ+⟩.',
    '|\\psi\\rangle_0\\,\\tfrac{1}{\\sqrt2}(|00\\rangle+|11\\rangle)_{12}', s);
  s = applyGate(applyGate(s, 'CNOT', [0, 1]), 'H', [0]);
  push('Bell-basis rotation', 'CNOT q0→q1 and H on q0 map the Bell basis onto the computational basis.',
    '\\tfrac12\\sum_{m_0m_1}|m_0m_1\\rangle\\,X^{m_1}Z^{m_0}|\\psi\\rangle', s);
  const preMeasurement = s;

  const m0 = sampleIndex(qubitProbabilities(s, 0), rng) as 0 | 1;
  s = project(s, 0, m0);
  const m1 = sampleIndex(qubitProbabilities(s, 1), rng) as 0 | 1;
  s = project(s, 1, m1);
  push('Alice measures', `Alice obtains m0 = ${m0}, m1 = ${m1}. Each of the four results has probability 1/4.`,
    `m_0m_1 = ${m0}${m1}`, s);
  push('Classical communication', `Alice sends the bits ${m0}${m1} over an ordinary channel. Bob cannot act sooner, so nothing travels faster than light.`,
    '\\text{2 classical bits}: A\\to B', s);
  if (m1) s = applyGate(s, 'X', [2]);
  if (m0) s = applyGate(s, 'Z', [2]);
  push('Conditional corrections', `Bob applies ${[m1 ? 'X' : '', m0 ? 'Z' : ''].filter(Boolean).join(' then ') || 'nothing (identity)'}.`,
    'Z^{m_0}X^{m_1}', s);

  const offset = (m0 << 2) | (m1 << 1);
  const output: State = [s[offset]!, s[offset + 1]!];
  const overlapRe = input[0]!.re * output[0]!.re + input[0]!.im * output[0]!.im +
    input[1]!.re * output[1]!.re + input[1]!.im * output[1]!.im;
  const overlapIm = input[0]!.re * output[0]!.im - input[0]!.im * output[0]!.re +
    input[1]!.re * output[1]!.im - input[1]!.im * output[1]!.re;
  const fidelity = overlapRe ** 2 + overlapIm ** 2;
  push('Reconstructed state', `Bob's qubit now equals the input (fidelity ${fidelity.toFixed(6)}). Alice's original was destroyed by measurement, consistent with no-cloning.`,
    '|\\psi\\rangle_2', s);

  return { input, m0, m1, steps, output, fidelity, bobWithoutBits: reducedDensity(preMeasurement, [2]) };
}
