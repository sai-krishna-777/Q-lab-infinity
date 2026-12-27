import { describe, expect, it } from 'vitest';
import { c } from '../src/quantum/complex';
import { eig2, eigHermitian, gramSchmidt, inner, isHermitian, isUnitary, kron, matVec } from '../src/quantum/linalg';
import { SINGLE_GATES, TWO_GATES, gateMatrix, singleMatrix, type GateName } from '../src/quantum/gates';
import { applyGate, basisState, fromBloch, probabilities, totalProbability, type State } from '../src/quantum/state';
import { PRESETS, appendOp, build, depth, emptyCircuit, parseCircuit, runCircuit, toQiskit } from '../src/quantum/circuit';
import { project, qubitProbabilities, sampleCounts, seededRng, measureQubit } from '../src/quantum/measurement';
import {
  amplitudeDamping, applyKraus, blochVector, chsh, concurrence, densityFromState, depolarizing,
  entropy, partialTrace, phaseDamping, purity, reducedDensity,
} from '../src/quantum/density';
import { parseComplex } from '../src/quantum/parser';
import { seededOrder } from '../src/quantum/shuffle';
import { LESSONS } from '../src/features/lessons/content';
import { relax } from '../src/features/lessons/relax';
import parity from './fixtures/qiskit-parity.json';

const R = Math.SQRT1_2;
const expectState = (state: State, expected: [number, number][]) => {
  expect(state.length).toBe(expected.length);
  state.forEach((a, i) => {
    expect(a.re).toBeCloseTo(expected[i]![0], 9);
    expect(a.im).toBeCloseTo(expected[i]![1], 9);
  });
};
const bell = () => runCircuit(PRESETS.bell!.circuit());

describe('gates', () => {
  it('every library gate is unitary', () => {
    for (const g of [...SINGLE_GATES, ...TWO_GATES] as GateName[]) {
      expect(isUnitary(gateMatrix(g, 0.913))).toBe(true);
    }
  });

  it('Hadamard, Pauli, phase and rotation gates act correctly', () => {
    const zero = basisState(1);
    const one = basisState(1, 1);
    expectState(applyGate(zero, 'H', [0]), [[R, 0], [R, 0]]);
    expectState(applyGate(one, 'H', [0]), [[R, 0], [-R, 0]]);
    expectState(applyGate(zero, 'X', [0]), [[0, 0], [1, 0]]);
    expectState(applyGate(zero, 'Y', [0]), [[0, 0], [0, 1]]);
    expectState(applyGate(one, 'Z', [0]), [[0, 0], [-1, 0]]);
    expectState(applyGate(one, 'S', [0]), [[0, 0], [0, 1]]);
    expectState(applyGate(one, 'T', [0]), [[0, 0], [R, R]]);
    expectState(applyGate(zero, 'RY', [0], Math.PI / 2), [[R, 0], [R, 0]]);
    expectState(applyGate(zero, 'RX', [0], Math.PI), [[0, 0], [0, -1]]);
    expectState(applyGate(zero, 'RZ', [0], Math.PI), [[0, -1], [0, 0]]);
  });

  it('CNOT treats q0 as the most significant bit', () => {
    expectState(applyGate(basisState(2, 2), 'CNOT', [0, 1]), [[0, 0], [0, 0], [0, 0], [1, 0]]);
    expectState(applyGate(basisState(2, 1), 'CNOT', [0, 1]), [[0, 0], [1, 0], [0, 0], [0, 0]]);
  });

  it('matches the matrix form of two-qubit gates', () => {
    const psi = runCircuit(build(2, [['RY', [0], 0.7], ['RX', [1], 1.9], ['T', [1]]]));
    for (const g of TWO_GATES) {
      const direct = applyGate(psi, g, [0, 1], 0.4);
      matVec(gateMatrix(g, 0.4), psi).forEach((v, i) => {
        expect(direct[i]!.re).toBeCloseTo(v.re, 10);
        expect(direct[i]!.im).toBeCloseTo(v.im, 10);
      });
    }
    expect(kron(singleMatrix('X'), singleMatrix('I'))[2]![0]).toEqual(c(1));
  });
});

describe('parity with Qiskit', () => {
  it(`reproduces ${parity.length} random Qiskit circuits, including depth`, () => {
    for (const test of parity) {
      let circuit = emptyCircuit(test.numQubits);
      for (const op of test.ops) circuit = appendOp(circuit, op.gate as GateName, op.qubits, op.theta);
      const state = runCircuit(circuit);
      expectState(state, test.statevector as [number, number][]);
      expect(totalProbability(state)).toBeCloseTo(1, 9);
      expect(depth(circuit)).toBe(test.depth);
    }
  });
});

describe('measurement', () => {
  it('follows the Born rule in all three bases', () => {
    const plus = applyGate(basisState(1), 'H', [0]);
    expect(qubitProbabilities(plus, 0, 'Z')[0]).toBeCloseTo(0.5);
    expect(qubitProbabilities(plus, 0, 'X')[0]).toBeCloseTo(1);
    expect(qubitProbabilities(fromBloch(Math.PI / 2, Math.PI / 2), 0, 'Y')[0]).toBeCloseTo(1);
  });

  it('collapses the state and repeats the same result', () => {
    const rng = seededRng(5);
    const first = measureQubit(bell(), 0, 'Z', rng);
    const second = measureQubit(first.collapsed, 1, 'Z', rng);
    expect(second.outcome).toBe(first.outcome);
    expect(second.probability).toBeCloseTo(1);
    expect(totalProbability(first.collapsed)).toBeCloseTo(1);
    expect(() => project(basisState(1), 0, 1)).toThrow();
  });

  it('samples with the right frequencies', () => {
    const counts = sampleCounts([0.2, 0.8], 100_000, seededRng(11));
    expect(counts[0]! + counts[1]!).toBe(100_000);
    expect(Math.abs(counts[1]! / 100_000 - 0.8)).toBeLessThan(0.01);
    expect(sampleCounts([0, 1, 0, 0], 1000, seededRng(1))).toEqual([0, 1000, 0, 0]);
  });
});

describe('density matrices', () => {
  it('Bell state: pure jointly, maximally mixed locally', () => {
    const rho = densityFromState(bell());
    expect(purity(rho)).toBeCloseTo(1);
    const a = partialTrace(rho, [0]);
    expect(a[0]![0]!.re).toBeCloseTo(0.5);
    expect(a[0]![1]!.re).toBeCloseTo(0);
    expect(purity(a)).toBeCloseTo(0.5);
    expect(entropy(a)).toBeCloseTo(1);
    expect(concurrence(bell())).toBeCloseTo(1);
    expect(chsh(bell())).toBeCloseTo(2 * Math.SQRT2);
  });

  it('product states carry no entanglement', () => {
    const s = runCircuit(build(2, [['RY', [0], 1.2], ['RX', [1], 0.4]]));
    expect(entropy(reducedDensity(s, [0]))).toBeCloseTo(0);
    expect(concurrence(s)).toBeCloseTo(0);
    expect(Math.abs(chsh(s))).toBeLessThanOrEqual(2 + 1e-9);
  });

  it('partial trace keeps the requested qubit', () => {
    const s = runCircuit(build(3, [['X', [2]], ['H', [0]]]));
    expect(partialTrace(densityFromState(s), [2])[1]![1]!.re).toBeCloseTo(1);
    expect(blochVector(reducedDensity(s, [0])).x).toBeCloseTo(1);
    expect(reducedDensity(s, [0, 2])[1]![1]!.re).toBeCloseTo(0.5);
  });

  it('noise channels preserve trace and reduce purity', () => {
    const rho = densityFromState(applyGate(basisState(1), 'H', [0]));
    for (const kraus of [amplitudeDamping(0.3), phaseDamping(0.4), depolarizing(0.5)]) {
      const out = applyKraus(rho, kraus);
      expect(out[0]![0]!.re + out[1]![1]!.re).toBeCloseTo(1);
      expect(purity(out)).toBeLessThan(1);
    }
    expect(blochVector(applyKraus(rho, depolarizing(1))).x).toBeCloseTo(0);
  });
});

describe('linear algebra and parsing', () => {
  it('diagonalises Hermitian matrices', () => {
    const m = [[c(2), c(1, -1)], [c(1, 1), c(3)]];
    expect(isHermitian(m)).toBe(true);
    const { values, vectors } = eigHermitian(m);
    expect(values[0]).toBeCloseTo(1);
    expect(values[1]).toBeCloseTo(4);
    vectors.forEach((v, i) => {
      matVec(m, v).forEach((x, k) => {
        expect(x.re).toBeCloseTo(values[i]! * v[k]!.re, 8);
        expect(x.im).toBeCloseTo(values[i]! * v[k]!.im, 8);
      });
    });
    expect(eig2(singleMatrix('Y')).values.map((v) => v.re).sort()).toEqual([-1, 1]);
  });

  it('parses complex expressions without eval', () => {
    expect(parseComplex('1/sqrt(2)').re).toBeCloseTo(R);
    expect(parseComplex('e^(i*pi/4)').im).toBeCloseTo(R);
    expect(parseComplex('-0.5i').im).toBe(-0.5);
    expect(parseComplex('2 - 3i')).toEqual(c(2, -3));
    expect(parseComplex('-2^2').re).toBeCloseTo(-4);
    expect(() => parseComplex('alert(1)')).toThrow();
  });
});

describe('circuit model', () => {
  it('rejects invalid imported files', () => {
    expect(() => parseCircuit({ numQubits: 99, ops: [] })).toThrow();
    expect(() => parseCircuit({ numQubits: 2, ops: [{ gate: '__proto__', qubits: [0], column: 0 }] })).toThrow();
    expect(() => parseCircuit({ numQubits: 2, ops: [{ gate: 'CNOT', qubits: [0, 0], column: 0 }] })).toThrow();
  });

  it('round-trips and exports Qiskit code', () => {
    const circuit = PRESETS.qft3!.circuit();
    const copy = parseCircuit(JSON.parse(JSON.stringify(circuit)));
    expect(probabilities(runCircuit(copy))).toEqual(probabilities(runCircuit(circuit)));
    expect(toQiskit(circuit)).toContain('qc.cp(1.57079632679, 1, 0)');
    expect(toQiskit(circuit)).toContain('qc = QuantumCircuit(3)');
  });
});

describe('Gram–Schmidt and CHSH bound', () => {
  it('returns an orthonormal basis whose size is the rank', () => {
    const basis = gramSchmidt([[c(1), c(0, 1), c(0)], [c(2), c(0, 2), c(0)], [c(1), c(1), c(1)]]);
    expect(basis.length).toBe(2);
    expect(inner(basis[0]!, basis[1]!).re).toBeCloseTo(0, 10);
    expect(inner(basis[0]!, basis[1]!).im).toBeCloseTo(0, 10);
    expect(inner(basis[1]!, basis[1]!).re).toBeCloseTo(1, 10);
  });

  it('2√(1+C²) is reached by optimal angles for partially entangled states', () => {
    for (const t of [0.3, 0.9, Math.PI / 2]) {
      const psi = runCircuit(build(2, [['RY', [0], t], ['CNOT', [0, 1]]]));
      const b = Math.atan(concurrence(psi));
      expect(Math.abs(chsh(psi, 0, Math.PI / 2, b, -b + Math.PI))).toBeCloseTo(2 * Math.sqrt(1 + concurrence(psi) ** 2), 9);
    }
  });
});

describe('lessons', () => {
  it('every quiz answer is valid and correct answers are spread over the positions', () => {
    const slots = [0, 0, 0, 0];
    for (const question of LESSONS.flatMap((l) => l.quiz)) {
      const order = seededOrder(question.options.length, question.q);
      expect([...order].sort()).toEqual(question.options.map((_, i) => i));
      expect(new Set(question.options).size).toBe(question.options.length);
      const slot = order.indexOf(question.answer);
      expect(slot).toBeGreaterThanOrEqual(0);
      slots[slot]! += 1;
    }
    const total = slots.reduce((a, b) => a + b, 0);
    for (const count of slots) expect(count / total).toBeLessThan(0.45);
  });

  it('relaxation decays populations with T1 and coherences with T2', () => {
    const [t, T1, T2] = [30, 100, 60];
    const excited = relax(fromBloch(Math.PI, 0), t, T1, T2);
    expect(excited[1]![1]!.re).toBeCloseTo(Math.exp(-t / T1), 10);
    const plus = relax(fromBloch(Math.PI / 2, 0), t, T1, T2);
    expect(plus[0]![1]!.re).toBeCloseTo(0.5 * Math.exp(-t / T2), 10);
  });
});
