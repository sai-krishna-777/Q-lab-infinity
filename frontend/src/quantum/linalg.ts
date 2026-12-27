/** Dense complex linear algebra for small quantum systems. */
import {
  Complex, ZERO, ONE, abs, abs2, add, arg, c, conj, div, expi, mul, scale, sqrt, sub,
} from './complex';

export type Vector = Complex[];
export type Matrix = Complex[][];

export const zeros = (rows: number, cols = rows): Matrix =>
  Array.from({ length: rows }, () => Array.from({ length: cols }, () => ZERO));

export const identity = (n: number): Matrix =>
  Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? ONE : ZERO)));

export function matMul(a: Matrix, b: Matrix): Matrix {
  if (a[0]!.length !== b.length) throw new Error('Incompatible matrix dimensions');
  return a.map((row) =>
    b[0]!.map((_, j) => row.reduce((sum, v, k) => add(sum, mul(v, b[k]![j]!)), ZERO)),
  );
}

export function matVec(a: Matrix, v: Vector): Vector {
  if (a[0]!.length !== v.length) throw new Error('Incompatible dimensions');
  return a.map((row) => row.reduce((sum, m, k) => add(sum, mul(m, v[k]!)), ZERO));
}

export const matAdd = (a: Matrix, b: Matrix): Matrix =>
  a.map((row, i) => row.map((v, j) => add(v, b[i]![j]!)));

export const matSub = (a: Matrix, b: Matrix): Matrix =>
  a.map((row, i) => row.map((v, j) => sub(v, b[i]![j]!)));

export const matScale = (a: Matrix, k: Complex): Matrix => a.map((row) => row.map((v) => mul(v, k)));

export const dagger = (a: Matrix): Matrix => a[0]!.map((_, j) => a.map((row) => conj(row[j]!)));

export const trace = (a: Matrix): Complex => a.reduce((sum, row, i) => add(sum, row[i]!), ZERO);

/** Kronecker (tensor) product A ⊗ B. */
export function kron(a: Matrix, b: Matrix): Matrix {
  const out: Matrix = [];
  for (const rowA of a) {
    for (const rowB of b) {
      out.push(rowA.flatMap((x) => rowB.map((y) => mul(x, y))));
    }
  }
  return out;
}

export const kronVec = (a: Vector, b: Vector): Vector => a.flatMap((x) => b.map((y) => mul(x, y)));

/** ⟨u|v⟩ (conjugate-linear in the first argument). */
export function inner(u: Vector, v: Vector): Complex {
  if (u.length !== v.length) throw new Error('Vectors must have equal length');
  return u.reduce((sum, x, i) => add(sum, mul(conj(x), v[i]!)), ZERO);
}

/** |u⟩⟨v| */
export const outer = (u: Vector, v: Vector): Matrix => u.map((x) => v.map((y) => mul(x, conj(y))));

export const norm = (v: Vector): number => Math.sqrt(v.reduce((s, x) => s + abs2(x), 0));

export function normalize(v: Vector): Vector {
  const n = norm(v);
  if (n < 1e-12) throw new Error('Cannot normalise the zero vector');
  return v.map((x) => scale(x, 1 / n));
}

export function isHermitian(a: Matrix, eps = 1e-9): boolean {
  return a.length === a[0]!.length &&
    a.every((row, i) => row.every((v, j) => abs(sub(v, conj(a[j]![i]!))) < eps));
}

export function isUnitary(a: Matrix, eps = 1e-9): boolean {
  if (a.length !== a[0]!.length) return false;
  const p = matMul(dagger(a), a);
  return p.every((row, i) => row.every((v, j) => abs(sub(v, i === j ? ONE : ZERO)) < eps));
}

/** Determinant by Gaussian elimination with partial pivoting. */
export function det(a: Matrix): Complex {
  const m = a.map((r) => r.slice());
  const n = m.length;
  let result: Complex = ONE;
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let r = col + 1; r < n; r++) if (abs(m[r]![col]!) > abs(m[pivot]![col]!)) pivot = r;
    if (abs(m[pivot]![col]!) < 1e-14) return ZERO;
    if (pivot !== col) {
      [m[pivot], m[col]] = [m[col]!, m[pivot]!];
      result = scale(result, -1);
    }
    result = mul(result, m[col]![col]!);
    for (let r = col + 1; r < n; r++) {
      const f = div(m[r]![col]!, m[col]![col]!);
      for (let k = col; k < n; k++) m[r]![k] = sub(m[r]![k]!, mul(f, m[col]![k]!));
    }
  }
  return result;
}

export interface EigenResult {
  values: Complex[];
  /** vectors[i] is the normalised eigenvector belonging to values[i]. */
  vectors: Vector[];
}

/** Complex Jacobi eigen-decomposition of a Hermitian matrix (real eigenvalues, ascending). */
export function eigHermitian(input: Matrix): { values: number[]; vectors: Vector[] } {
  const n = input.length;
  let a = input.map((r) => r.slice());
  let v = identity(n);
  for (let sweep = 0; sweep < 60; sweep++) {
    let off = 0;
    for (let p = 0; p < n; p++) for (let q = p + 1; q < n; q++) off += abs2(a[p]![q]!);
    if (off < 1e-24) break;
    for (let p = 0; p < n; p++) {
      for (let q = p + 1; q < n; q++) {
        const r = abs(a[p]![q]!);
        if (r < 1e-15) continue;
        const phi = arg(a[p]![q]!);
        const theta = 0.5 * Math.atan2(2 * r, a[p]![p]!.re - a[q]![q]!.re);
        const cs = Math.cos(theta);
        const sn = Math.sin(theta);
        const j = identity(n);
        j[p]![p] = c(cs);
        j[p]![q] = c(-sn);
        j[q]![p] = scale(expi(-phi), sn);
        j[q]![q] = scale(expi(-phi), cs);
        a = matMul(dagger(j), matMul(a, j));
        v = matMul(v, j);
      }
    }
  }
  const order = a.map((row, i) => ({ value: row[i]!.re, i })).sort((x, y) => x.value - y.value);
  return {
    values: order.map((o) => o.value),
    vectors: order.map((o) => v.map((row) => row[o.i]!)),
  };
}

/** Eigen-decomposition of an arbitrary 2×2 complex matrix via the characteristic polynomial. */
export function eig2(m: Matrix): EigenResult {
  if (m.length !== 2 || m[0]!.length !== 2) throw new Error('eig2 expects a 2×2 matrix');
  const [[a, b], [cc, d]] = m as [[Complex, Complex], [Complex, Complex]];
  const half = scale(add(a, d), 0.5);
  const determinant = sub(mul(a, d), mul(b, cc));
  const root = sqrt(sub(mul(half, half), determinant));
  const values = [add(half, root), sub(half, root)];
  if (abs(b) < 1e-12 && abs(cc) < 1e-12) {
    return { values: [a, d], vectors: [[ONE, ZERO], [ZERO, ONE]] };
  }
  const vectors = values.map((l) =>
    normalize(abs(b) >= abs(cc) ? [b, sub(l, a)] : [sub(l, d), cc]),
  );
  return { values, vectors };
}

/** Modified Gram–Schmidt. Returns an orthonormal basis of the span; its length is the rank. */
export function gramSchmidt(vectors: Vector[], eps = 1e-9): Vector[] {
  const basis: Vector[] = [];
  for (const original of vectors) {
    let v = original.slice();
    // Two passes keep the result orthogonal even for nearly parallel inputs.
    for (let pass = 0; pass < 2; pass++) {
      for (const e of basis) {
        const overlap = inner(e, v);
        v = v.map((x, i) => sub(x, mul(overlap, e[i]!)));
      }
    }
    const length = norm(v);
    if (length > eps * Math.max(1, norm(original))) basis.push(v.map((x) => scale(x, 1 / length)));
  }
  return basis;
}
