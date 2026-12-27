/** Gate library: matrices and teaching metadata. Two-qubit matrices use basis |q_first q_second⟩. */
import { ONE, ZERO, c, expi, type Complex } from './complex';
import type { Matrix } from './linalg';

export type SingleGate = 'I' | 'X' | 'Y' | 'Z' | 'H' | 'S' | 'T' | 'RX' | 'RY' | 'RZ' | 'P';
export type TwoGate = 'CNOT' | 'CZ' | 'SWAP' | 'CP';
export type GateName = SingleGate | TwoGate;

const h = Math.SQRT1_2;

const m2 = (a: Complex, b: Complex, cc: Complex, d: Complex): Matrix => [[a, b], [cc, d]];

export function singleMatrix(gate: SingleGate, theta = 0): Matrix {
  const cs = Math.cos(theta / 2);
  const sn = Math.sin(theta / 2);
  switch (gate) {
    case 'I': return m2(ONE, ZERO, ZERO, ONE);
    case 'X': return m2(ZERO, ONE, ONE, ZERO);
    case 'Y': return m2(ZERO, c(0, -1), c(0, 1), ZERO);
    case 'Z': return m2(ONE, ZERO, ZERO, c(-1));
    case 'H': return m2(c(h), c(h), c(h), c(-h));
    case 'S': return m2(ONE, ZERO, ZERO, c(0, 1));
    case 'T': return m2(ONE, ZERO, ZERO, expi(Math.PI / 4));
    case 'RX': return m2(c(cs), c(0, -sn), c(0, -sn), c(cs));
    case 'RY': return m2(c(cs), c(-sn), c(sn), c(cs));
    case 'RZ': return m2(expi(-theta / 2), ZERO, ZERO, expi(theta / 2));
    case 'P': return m2(ONE, ZERO, ZERO, expi(theta));
  }
}

export function twoMatrix(gate: TwoGate, theta = 0): Matrix {
  const O = ZERO;
  const l = ONE;
  switch (gate) {
    case 'CNOT': return [[l, O, O, O], [O, l, O, O], [O, O, O, l], [O, O, l, O]];
    case 'CZ': return [[l, O, O, O], [O, l, O, O], [O, O, l, O], [O, O, O, c(-1)]];
    case 'SWAP': return [[l, O, O, O], [O, O, l, O], [O, l, O, O], [O, O, O, l]];
    case 'CP': return [[l, O, O, O], [O, l, O, O], [O, O, l, O], [O, O, O, expi(theta)]];
  }
}

export interface GateInfo {
  name: GateName;
  title: string;
  arity: 1 | 2;
  hasAngle: boolean;
  latex: string;
  action: string;
  explanation: string;
}

export const GATES: Record<GateName, GateInfo> = {
  I: { name: 'I', title: 'Identity', arity: 1, hasAngle: false,
    latex: 'I=\\begin{pmatrix}1&0\\\\0&1\\end{pmatrix}',
    action: 'α|0⟩+β|1⟩ → α|0⟩+β|1⟩',
    explanation: 'Leaves every state unchanged. Useful as a placeholder for an idle time step.' },
  X: { name: 'X', title: 'Pauli-X', arity: 1, hasAngle: false,
    latex: 'X=\\begin{pmatrix}0&1\\\\1&0\\end{pmatrix}',
    action: '|0⟩ ↔ |1⟩',
    explanation: 'The quantum NOT. It swaps the two amplitudes: a π rotation about the Bloch x-axis (up to a global phase).' },
  Y: { name: 'Y', title: 'Pauli-Y', arity: 1, hasAngle: false,
    latex: 'Y=\\begin{pmatrix}0&-i\\\\i&0\\end{pmatrix}',
    action: '|0⟩ → i|1⟩,  |1⟩ → −i|0⟩',
    explanation: 'A bit flip combined with a phase flip (Y = iXZ): a π rotation about the Bloch y-axis.' },
  Z: { name: 'Z', title: 'Pauli-Z', arity: 1, hasAngle: false,
    latex: 'Z=\\begin{pmatrix}1&0\\\\0&-1\\end{pmatrix}',
    action: '|1⟩ → −|1⟩,  |+⟩ ↔ |−⟩',
    explanation: 'Flips the sign of the |1⟩ amplitude: a π rotation about the Bloch z-axis. Z-basis probabilities do not change.' },
  H: { name: 'H', title: 'Hadamard', arity: 1, hasAngle: false,
    latex: 'H=\\frac{1}{\\sqrt2}\\begin{pmatrix}1&1\\\\1&-1\\end{pmatrix}',
    action: '|0⟩ → |+⟩,  |1⟩ → |−⟩',
    explanation: 'Creates and removes equal superpositions. It exchanges the x and z axes of the Bloch sphere.' },
  S: { name: 'S', title: 'Phase (S)', arity: 1, hasAngle: false,
    latex: 'S=\\begin{pmatrix}1&0\\\\0&i\\end{pmatrix}',
    action: '|+⟩ → |+i⟩',
    explanation: 'A quarter turn about z. S² = Z.' },
  T: { name: 'T', title: 'T (π/8)', arity: 1, hasAngle: false,
    latex: 'T=\\begin{pmatrix}1&0\\\\0&e^{i\\pi/4}\\end{pmatrix}',
    action: '|1⟩ → e^{iπ/4}|1⟩',
    explanation: 'An eighth turn about z. T² = S. Adding T to H, S and CNOT gives a universal gate set.' },
  RX: { name: 'RX', title: 'Rotation X', arity: 1, hasAngle: true,
    latex: 'R_x(\\theta)=\\begin{pmatrix}\\cos\\frac\\theta2&-i\\sin\\frac\\theta2\\\\-i\\sin\\frac\\theta2&\\cos\\frac\\theta2\\end{pmatrix}',
    action: 'e^{−iθX/2}',
    explanation: 'Rotates the Bloch vector by θ about the x-axis.' },
  RY: { name: 'RY', title: 'Rotation Y', arity: 1, hasAngle: true,
    latex: 'R_y(\\theta)=\\begin{pmatrix}\\cos\\frac\\theta2&-\\sin\\frac\\theta2\\\\\\sin\\frac\\theta2&\\cos\\frac\\theta2\\end{pmatrix}',
    action: 'e^{−iθY/2}',
    explanation: 'Rotates the Bloch vector by θ about the y-axis. It keeps real amplitudes real.' },
  RZ: { name: 'RZ', title: 'Rotation Z', arity: 1, hasAngle: true,
    latex: 'R_z(\\theta)=\\begin{pmatrix}e^{-i\\theta/2}&0\\\\0&e^{i\\theta/2}\\end{pmatrix}',
    action: 'e^{−iθZ/2}',
    explanation: 'Rotates the Bloch vector by θ about the z-axis, changing only relative (and global) phase.' },
  P: { name: 'P', title: 'Phase shift', arity: 1, hasAngle: true,
    latex: 'P(\\lambda)=\\begin{pmatrix}1&0\\\\0&e^{i\\lambda}\\end{pmatrix}',
    action: '|1⟩ → e^{iλ}|1⟩',
    explanation: 'Adds phase λ to |1⟩. It equals RZ(λ) up to a global phase; Z, S and T are special cases.' },
  CNOT: { name: 'CNOT', title: 'Controlled-NOT', arity: 2, hasAngle: false,
    latex: '\\text{CNOT}=\\begin{pmatrix}1&0&0&0\\\\0&1&0&0\\\\0&0&0&1\\\\0&0&1&0\\end{pmatrix}',
    action: '|c,t⟩ → |c, t⊕c⟩',
    explanation: 'Flips the target when the control is |1⟩. With a superposed control it creates entanglement.' },
  CZ: { name: 'CZ', title: 'Controlled-Z', arity: 2, hasAngle: false,
    latex: '\\text{CZ}=\\text{diag}(1,1,1,-1)',
    action: '|11⟩ → −|11⟩',
    explanation: 'Flips the sign of |11⟩ only. It is symmetric: either qubit can be called the control.' },
  SWAP: { name: 'SWAP', title: 'Swap', arity: 2, hasAngle: false,
    latex: '\\text{SWAP}=\\begin{pmatrix}1&0&0&0\\\\0&0&1&0\\\\0&1&0&0\\\\0&0&0&1\\end{pmatrix}',
    action: '|a,b⟩ → |b,a⟩',
    explanation: 'Exchanges the states of two qubits. It equals three alternating CNOTs.' },
  CP: { name: 'CP', title: 'Controlled phase', arity: 2, hasAngle: true,
    latex: '\\text{CP}(\\lambda)=\\text{diag}(1,1,1,e^{i\\lambda})',
    action: '|11⟩ → e^{iλ}|11⟩',
    explanation: 'Adds phase λ only when both qubits are |1⟩. The building block of the quantum Fourier transform.' },
};

export const SINGLE_GATES: SingleGate[] = ['I', 'X', 'Y', 'Z', 'H', 'S', 'T', 'RX', 'RY', 'RZ', 'P'];
export const TWO_GATES: TwoGate[] = ['CNOT', 'CZ', 'SWAP', 'CP'];
export const isTwoGate = (g: GateName): g is TwoGate => GATES[g].arity === 2;

/** Matrix of any library gate: 2×2 for one qubit, 4×4 for two. */
export const gateMatrix = (gate: GateName, theta = 0): Matrix =>
  isTwoGate(gate) ? twoMatrix(gate, theta) : singleMatrix(gate, theta);
