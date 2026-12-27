import { describe, expect, it } from 'vitest';
import { groverSteps, optimalIterations, successTheory } from '../src/quantum/algorithms/grover';
import { continuedFraction, periodDistribution, shorAttempt, trueOrder, validateN } from '../src/quantum/algorithms/shor';
import { teleport } from '../src/quantum/algorithms/teleportation';
import { deutschJozsa, truthTable } from '../src/quantum/algorithms/deutschJozsa';
import { applyQft, dftOfBasis, qftSteps } from '../src/quantum/algorithms/qft';
import { basisState, probabilities, totalProbability } from '../src/quantum/state';
import { seededRng } from '../src/quantum/measurement';
import { Schrodinger1D, boxWavefunction, finiteWell, finiteWellWavefunction, oscillatorWavefunction, transmission } from '../src/quantum/physics';

describe('Grover', () => {
  it('matches sin²((2k+1)θ) at every iteration', () => {
    for (const [n, marked] of [[2, [3]], [4, [6]], [5, [3, 17]]] as [number, number[]][]) {
      const k = optimalIterations(n, marked.length) + 2;
      for (const step of groverSteps(n, marked, k)) {
        if (step.kind === 'diffusion') expect(step.success).toBeCloseTo(successTheory(n, marked.length, step.iteration), 9);
        expect(totalProbability(step.state)).toBeCloseTo(1, 9);
      }
    }
  });
});

describe('Shor', () => {
  it('finds the period peaks for a = 7, N = 15', () => {
    const p = periodDistribution(7, 15);
    expect(p.reduce((a, b) => a + b, 0)).toBeCloseTo(1);
    expect(p.flatMap((v, i) => (v > 1e-9 ? [i] : []))).toEqual([0, 64, 128, 192]);
  });

  it('expands continued fractions', () => {
    expect(continuedFraction(192, 256).convergents.at(-1)).toEqual({ numerator: 3, denominator: 4 });
  });

  it('factors composites and only reports true factors', () => {
    for (const n of [15, 21, 35, 91]) {
      const rng = seededRng(n);
      let found = false;
      for (let i = 0; i < 60; i++) {
        const a = 2 + Math.floor(rng() * (n - 3));
        const r = shorAttempt(n, a, rng);
        if (r.factors) expect(r.factors[0] * r.factors[1]).toBe(n);
        if (r.factors && r.lucky === null) found = true;
        if (r.period !== null) expect(r.period % trueOrder(a, n)).toBe(0);
      }
      expect(found).toBe(true);
    }
  });

  it('rejects unsuitable N', () => {
    for (const n of [16, 17, 25, 1000]) expect(validateN(n)).not.toBeNull();
    expect(validateN(15)).toBeNull();
  });
});

describe('teleportation', () => {
  it('has unit fidelity for every measurement outcome', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed <= 60; seed++) {
      const run = teleport(1.234, 4.2, seededRng(seed * 7919));
      seen.add(`${run.m0}${run.m1}`);
      expect(run.fidelity).toBeCloseTo(1, 9);
      expect(run.bobWithoutBits[0]![0]!.re).toBeCloseTo(0.5, 9);
      expect(run.bobWithoutBits[0]![1]!.re).toBeCloseTo(0, 9);
    }
    expect(seen.size).toBe(4);
  });
});

describe('Deutsch–Jozsa', () => {
  it('separates constant from balanced oracles', () => {
    for (let n = 1; n <= 5; n++) {
      expect(deutschJozsa(n, truthTable(n, 'constant0')).verdict).toBe('constant');
      expect(deutschJozsa(n, truthTable(n, 'constant1')).verdict).toBe('constant');
      expect(deutschJozsa(n, truthTable(n, 'parity', 1)).verdict).toBe('balanced');
      const random = truthTable(n, 'random', 0, n * 13);
      expect(random.reduce((a, b) => a + b, 0)).toBe(1 << (n - 1));
      expect(deutschJozsa(n, random).inputProbs[0]).toBeCloseTo(0, 9);
    }
  });
});

describe('QFT', () => {
  it('equals the discrete Fourier transform and inverts', () => {
    for (let n = 1; n <= 5; n++) {
      for (let j = 0; j < 1 << n; j++) {
        const out = applyQft(basisState(n, j));
        dftOfBasis(n, j).forEach((a, k) => {
          expect(out[k]!.re).toBeCloseTo(a.re, 9);
          expect(out[k]!.im).toBeCloseTo(a.im, 9);
        });
        expect(probabilities(applyQft(out, true))[j]).toBeCloseTo(1, 9);
      }
      expect(qftSteps(n, 0).length).toBeGreaterThan(n);
    }
  });
});

describe('quantum physics solvers', () => {
  const integrate = (f: (x: number) => number, a: number, b: number, n = 4000) => {
    const h = (b - a) / n;
    let s = 0;
    for (let i = 0; i < n; i++) s += f(a + (i + 0.5) * h);
    return s * h;
  };

  it('eigenfunctions are normalised and orthogonal', () => {
    for (let n = 1; n <= 4; n++) expect(integrate((x) => boxWavefunction(n, x, 2) ** 2, 0, 2)).toBeCloseTo(1, 5);
    for (let n = 0; n <= 6; n++) expect(integrate((x) => oscillatorWavefunction(n, x) ** 2, -10, 10)).toBeCloseTo(1, 6);
    expect(integrate((x) => oscillatorWavefunction(1, x) * oscillatorWavefunction(3, x), -10, 10)).toBeCloseTo(0, 6);
  });

  it('finite-well states satisfy normalisation and continuity', () => {
    const states = finiteWell(20, 1.2);
    expect(states.length).toBe(Math.floor((1.2 * Math.sqrt(40)) / (Math.PI / 2)) + 1);
    for (const s of states) {
      expect(integrate((x) => finiteWellWavefunction(s, 1.2, x) ** 2, -12, 12, 20000)).toBeCloseTo(1, 3);
      expect(finiteWellWavefunction(s, 1.2, 1.2 - 1e-7)).toBeCloseTo(finiteWellWavefunction(s, 1.2, 1.2 + 1e-7), 4);
    }
  });

  it('transmission is continuous at E = V0 and bounded', () => {
    expect(transmission(5 - 1e-6, 5, 1)).toBeCloseTo(transmission(5, 5, 1), 4);
    expect(transmission(5 + 1e-6, 5, 1)).toBeCloseTo(transmission(5, 5, 1), 4);
    for (let E = 0.1; E < 20; E += 0.3) {
      expect(transmission(E, 5, 1)).toBeGreaterThan(0);
      expect(transmission(E, 5, 1)).toBeLessThanOrEqual(1 + 1e-12);
    }
  });

  it('split-operator evolution is unitary and obeys Ehrenfest and uncertainty', () => {
    const sim = new Schrodinger1D(512, 100);
    sim.gaussian(-15, 2, 1.5);
    sim.step(0.02, 200);
    expect(sim.norm()).toBeCloseTo(1, 9);
    const m = sim.moments();
    expect(m.x).toBeCloseTo(-15 + 1.5 * 4, 2);
    expect(m.p).toBeCloseTo(1.5, 3);
    expect(m.dx * m.dp).toBeGreaterThanOrEqual(0.5 - 1e-6);
  });
});
