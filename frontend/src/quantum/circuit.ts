/** Circuit model, execution, metrics and export. */
import { GATES, type GateName, isTwoGate } from './gates';
import { type State, applyGate, basisState } from './state';

export interface Op {
  id: string;
  gate: GateName;
  /** [target] for single-qubit gates, [control, target] (or the swapped pair) for two-qubit gates. */
  qubits: number[];
  theta?: number;
  column: number;
}

export interface Circuit {
  numQubits: number;
  ops: Op[];
}

export const MIN_CIRCUIT_QUBITS = 1;
export const MAX_CIRCUIT_QUBITS = 8;
export const MAX_OPS = 200;

let counter = 0;
export const newId = (): string => `op${Date.now().toString(36)}-${(counter++).toString(36)}`;

export const emptyCircuit = (n = 2): Circuit => ({ numQubits: n, ops: [] });

export const orderedOps = (circuit: Circuit): Op[] =>
  [...circuit.ops].sort((a, b) => a.column - b.column);

export const columnCount = (circuit: Circuit): number =>
  circuit.ops.reduce((m, op) => Math.max(m, op.column + 1), 0);

/** Run the circuit from |0…0⟩ (or `initial`), optionally only through `upToColumn`. */
export function runCircuit(circuit: Circuit, upToColumn = Infinity, initial?: State): State {
  return orderedOps(circuit)
    .filter((op) => op.column < upToColumn)
    .reduce((s, op) => applyGate(s, op.gate, op.qubits, op.theta), initial ?? basisState(circuit.numQubits));
}

/** Circuit depth: length of the longest chain of gates that share qubits. */
export function depth(circuit: Circuit): number {
  const level = new Array<number>(circuit.numQubits).fill(0);
  for (const op of orderedOps(circuit)) {
    const next = Math.max(...op.qubits.map((q) => level[q]!)) + 1;
    op.qubits.forEach((q) => (level[q] = next));
  }
  return Math.max(0, ...level);
}

export const span = (qubits: number[]): [number, number] => [Math.min(...qubits), Math.max(...qubits)];

export function isFree(circuit: Circuit, column: number, qubits: number[], ignoreId?: string): boolean {
  const [lo, hi] = span(qubits);
  return !circuit.ops.some((op) => {
    if (op.column !== column || op.id === ignoreId) return false;
    const [a, b] = span(op.qubits);
    return a <= hi && b >= lo;
  });
}

/** Place a gate at `column`, sliding right until the wires it spans are free. */
export function addOp(circuit: Circuit, gate: GateName, qubits: number[], column: number, theta?: number): Circuit {
  if (circuit.ops.length >= MAX_OPS) return circuit;
  if (new Set(qubits).size !== qubits.length || qubits.some((q) => q < 0 || q >= circuit.numQubits)) {
    return circuit;
  }
  let col = column;
  while (!isFree(circuit, col, qubits)) col++;
  const op: Op = { id: newId(), gate, qubits, column: col };
  if (GATES[gate].hasAngle) op.theta = theta ?? Math.PI / 2;
  return { ...circuit, ops: [...circuit.ops, op] };
}

export const appendOp = (circuit: Circuit, gate: GateName, qubits: number[], theta?: number): Circuit => {
  const [lo, hi] = span(qubits);
  const column = circuit.ops.reduce((m, op) => {
    const [a, b] = span(op.qubits);
    return a <= hi && b >= lo ? Math.max(m, op.column + 1) : m;
  }, 0);
  return addOp(circuit, gate, qubits, column, theta);
};

export const removeOp = (circuit: Circuit, id: string): Circuit => ({
  ...circuit,
  ops: circuit.ops.filter((o) => o.id !== id),
});

/** Change the qubit count; gates touching removed wires are dropped. */
export function resize(circuit: Circuit, n: number): Circuit {
  const size = Math.max(MIN_CIRCUIT_QUBITS, Math.min(MAX_CIRCUIT_QUBITS, n));
  return { numQubits: size, ops: circuit.ops.filter((op) => op.qubits.every((q) => q < size)) };
}

/** Build a circuit from a compact description, laying gates out as early as possible. */
export function build(n: number, steps: [GateName, number[], number?][]): Circuit {
  return steps.reduce((circ, [g, q, t]) => appendOp(circ, g, q, t), emptyCircuit(n));
}

const QISKIT_NAME: Record<GateName, string> = {
  I: 'id', X: 'x', Y: 'y', Z: 'z', H: 'h', S: 's', T: 't', RX: 'rx', RY: 'ry', RZ: 'rz', P: 'p',
  CNOT: 'cx', CZ: 'cz', SWAP: 'swap', CP: 'cp',
};

const gateLine = (op: Op): string => {
  const args = GATES[op.gate].hasAngle ? [(op.theta ?? 0).toPrecision(12), ...op.qubits] : op.qubits;
  return `qc.${QISKIT_NAME[op.gate]}(${args.join(', ')})`;
};

export function toQiskit(circuit: Circuit, shots = 1024): string {
  return [
    '"""Exported from Q-LAB INFINITY.',
    '',
    'Q-LAB lists qubit 0 as the LEFTMOST bit; Qiskit lists it as the RIGHTMOST.',
    'reverse_qargs() and the [::-1] below convert Qiskit output to Q-LAB ordering.',
    'Requires: pip install qiskit qiskit-aer',
    '"""',
    'from qiskit import QuantumCircuit, transpile',
    'from qiskit.quantum_info import Statevector',
    'from qiskit_aer import AerSimulator',
    '',
    `qc = QuantumCircuit(${circuit.numQubits})`,
    ...orderedOps(circuit).map(gateLine),
    '',
    'statevector = Statevector.from_instruction(qc).reverse_qargs()',
    'print("Statevector:", statevector.data)',
    '',
    'measured = qc.copy()',
    'measured.measure_all()',
    'simulator = AerSimulator()',
    `result = simulator.run(transpile(measured, simulator), shots=${shots}).result()`,
    'counts = {bits[::-1]: n for bits, n in result.get_counts().items()}',
    'print("Counts:", counts)',
    '',
  ].join('\n');
}

export function toQasm(circuit: Circuit): string {
  const lines = orderedOps(circuit).map((op) => {
    const name = op.gate === 'P' ? 'u1' : op.gate === 'CP' ? 'cu1' : QISKIT_NAME[op.gate];
    const angle = GATES[op.gate].hasAngle ? `(${(op.theta ?? 0).toPrecision(12)})` : '';
    return `${name}${angle} ${op.qubits.map((q) => `q[${q}]`).join(',')};`;
  });
  return ['OPENQASM 2.0;', 'include "qelib1.inc";', `qreg q[${circuit.numQubits}];`, ...lines, ''].join('\n');
}

/** Validate untrusted JSON (imported file or localStorage) into a Circuit. */
export function parseCircuit(data: unknown): Circuit {
  const d = data as Partial<Circuit> | null;
  if (!d || typeof d.numQubits !== 'number' || !Number.isInteger(d.numQubits) || !Array.isArray(d.ops)) {
    throw new Error('Not a Q-LAB circuit file');
  }
  if (d.numQubits < MIN_CIRCUIT_QUBITS || d.numQubits > MAX_CIRCUIT_QUBITS || d.ops.length > MAX_OPS) {
    throw new Error(`Circuits are limited to ${MAX_CIRCUIT_QUBITS} qubits and ${MAX_OPS} gates`);
  }
  let circuit = emptyCircuit(d.numQubits);
  const sorted = [...(d.ops as Partial<Op>[])].sort((a, b) => (a?.column ?? 0) - (b?.column ?? 0));
  for (const op of sorted) {
    const info = op && typeof op.gate === 'string' && Object.hasOwn(GATES, op.gate) ? GATES[op.gate] : undefined;
    const ok = info && Array.isArray(op.qubits) && op.qubits.length === info.arity &&
      op.qubits.every((q) => Number.isInteger(q) && q >= 0 && q < d.numQubits!) &&
      new Set(op.qubits).size === op.qubits.length &&
      Number.isInteger(op.column) && op.column! >= 0 && op.column! < MAX_OPS &&
      (!info.hasAngle || Number.isFinite(op.theta));
    if (!ok) throw new Error('Circuit file contains an invalid gate');
    circuit = addOp(circuit, op.gate!, [...op.qubits!], op.column!, op.theta);
  }
  return circuit;
}

export const PRESETS: Record<string, { title: string; circuit: () => Circuit }> = {
  bell: { title: 'Bell pair |Φ+⟩', circuit: () => build(2, [['H', [0]], ['CNOT', [0, 1]]]) },
  ghz: { title: 'GHZ (3 qubits)', circuit: () => build(3, [['H', [0]], ['CNOT', [0, 1]], ['CNOT', [1, 2]]]) },
  superposition: { title: 'Uniform superposition', circuit: () => build(3, [['H', [0]], ['H', [1]], ['H', [2]]]) },
  interference: { title: 'Interferometer H–P–H', circuit: () => build(1, [['H', [0]], ['P', [0], Math.PI / 3], ['H', [0]]]) },
  grover2: {
    title: 'Grover, 2 qubits (finds |11⟩)',
    circuit: () => build(2, [
      ['H', [0]], ['H', [1]], ['CZ', [0, 1]], ['H', [0]], ['H', [1]], ['X', [0]], ['X', [1]],
      ['CZ', [0, 1]], ['X', [0]], ['X', [1]], ['H', [0]], ['H', [1]],
    ]),
  },
  qft3: {
    title: 'QFT on |101⟩',
    circuit: () => build(3, [
      ['X', [0]], ['X', [2]], ['H', [0]], ['CP', [1, 0], Math.PI / 2], ['CP', [2, 0], Math.PI / 4],
      ['H', [1]], ['CP', [2, 1], Math.PI / 2], ['H', [2]], ['SWAP', [0, 2]],
    ]),
  },
};

export const describeOp = (op: Op): string =>
  `${GATES[op.gate].title} on ${isTwoGate(op.gate) ? `q${op.qubits[0]} → q${op.qubits[1]}` : `q${op.qubits[0]}`}`;
