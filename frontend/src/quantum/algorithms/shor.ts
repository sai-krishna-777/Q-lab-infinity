/**
 * Educational Shor factoring for small composites.
 *
 * The quantum step is simulated exactly: after modular exponentiation the joint state is
 * Q^-1/2 Σ_x |x⟩|a^x mod N⟩. Work-register values are orthogonal, so the counting-register
 * distribution after the inverse QFT is Σ_v |Q^-1 Σ_{x: a^x≡v} e^{-2πixy/Q}|², computed here
 * with one FFT per residue v. It costs exponential classical resources as N grows, which is
 * exactly why this is not a practical attack on cryptography.
 */
import { fft } from '../fft';
import { sampleIndex, type Rng } from '../measurement';

export const SHOR_MAX_N = 127;

export function gcd(a: number, b: number): number {
  let x = Math.abs(a);
  let y = Math.abs(b);
  while (y) [x, y] = [y, x % y];
  return x;
}

export function modPow(base: number, exp: number, mod: number): number {
  let result = 1;
  let b = base % mod;
  let e = exp;
  while (e > 0) {
    if (e & 1) result = (result * b) % mod;
    b = (b * b) % mod;
    e >>= 1;
  }
  return result;
}

export const isPrime = (n: number): boolean => {
  if (n < 2) return false;
  for (let i = 2; i * i <= n; i++) if (n % i === 0) return false;
  return true;
};

/** Returns [p, k] if n = p^k with k ≥ 2. */
export function primePower(n: number): [number, number] | null {
  for (let k = 2; 2 ** k <= n; k++) {
    const p = Math.round(n ** (1 / k));
    if (p ** k === n && isPrime(p)) return [p, k];
  }
  return null;
}

/** Why N is unsuitable for the quantum routine, or null when it is fine. */
export function validateN(n: number): string | null {
  if (!Number.isInteger(n) || n < 15 || n > SHOR_MAX_N) return `Choose an integer from 15 to ${SHOR_MAX_N}.`;
  if (n % 2 === 0) return 'N is even, so 2 is a factor. No quantum computer is needed.';
  if (isPrime(n)) return `${n} is prime and has no non-trivial factors.`;
  const pp = primePower(n);
  if (pp) return `${n} = ${pp[0]}^${pp[1]} is a prime power, which classical root-finding solves directly.`;
  return null;
}

export const countingQubits = (n: number): number => Math.ceil(Math.log2(n * n));

/** Exact probability of each counting-register outcome y. */
export function periodDistribution(a: number, n: number, t = countingQubits(n)): number[] {
  const q = 1 << t;
  const classes = new Map<number, number[]>();
  let value = 1;
  for (let x = 0; x < q; x++) {
    const list = classes.get(value);
    if (list) list.push(x);
    else classes.set(value, [x]);
    value = (value * a) % n;
  }
  const probs = new Array<number>(q).fill(0);
  for (const xs of classes.values()) {
    const re = new Float64Array(q);
    const im = new Float64Array(q);
    for (const x of xs) re[x] = 1 / q;
    fft(re, im, false);
    for (let y = 0; y < q; y++) probs[y] = probs[y]! + re[y]! ** 2 + im[y]! ** 2;
  }
  return probs;
}

export interface Convergent {
  numerator: number;
  denominator: number;
}

/** Continued-fraction terms and convergents of y/q. */
export function continuedFraction(y: number, q: number): { terms: number[]; convergents: Convergent[] } {
  const terms: number[] = [];
  const convergents: Convergent[] = [];
  let num = y;
  let den = q;
  let [h0, h1] = [0, 1];
  let [k0, k1] = [1, 0];
  while (den !== 0) {
    const a = Math.floor(num / den);
    terms.push(a);
    [h0, h1] = [h1, a * h1 + h0];
    [k0, k1] = [k1, a * k1 + k0];
    convergents.push({ numerator: h1, denominator: k1 });
    [num, den] = [den, num - a * den];
  }
  return { terms, convergents };
}

export const trueOrder = (a: number, n: number): number => {
  let r = 1;
  let v = a % n;
  while (v !== 1 && r <= n) {
    v = (v * a) % n;
    r++;
  }
  return r;
};

export interface ShorAttempt {
  a: number;
  lucky: number | null;
  t: number;
  y: number | null;
  probability: number;
  terms: number[];
  convergents: Convergent[];
  period: number | null;
  factors: [number, number] | null;
  message: string;
  distribution: number[];
}

export function shorAttempt(n: number, a: number, rng: Rng = Math.random): ShorAttempt {
  const invalid = validateN(n);
  if (invalid) throw new Error(invalid);
  if (!Number.isInteger(a) || a < 2 || a >= n) throw new Error('Choose a base with 1 < a < N.');
  const base: ShorAttempt = {
    a, lucky: null, t: countingQubits(n), y: null, probability: 0, terms: [], convergents: [],
    period: null, factors: null, message: '', distribution: [],
  };
  const g = gcd(a, n);
  if (g > 1) {
    return { ...base, lucky: g, factors: [g, n / g],
      message: `gcd(${a}, ${n}) = ${g} already reveals a factor, so no period finding is needed.` };
  }
  const distribution = periodDistribution(a, n, base.t);
  const y = sampleIndex(distribution, rng);
  const { terms, convergents } = continuedFraction(y, 1 << base.t);
  const out: ShorAttempt = { ...base, y, probability: distribution[y]!, terms, convergents, distribution };
  const candidate = convergents
    .map((cv) => cv.denominator)
    .find((d) => d > 0 && d < n && modPow(a, d, n) === 1);
  if (candidate === undefined) {
    return { ...out, message: 'No convergent denominator satisfies a^r ≡ 1 (mod N). Measure again.' };
  }
  out.period = candidate;
  if (candidate % 2 !== 0) {
    return { ...out, message: `Period r = ${candidate} is odd. Try another base.` };
  }
  const half = modPow(a, candidate / 2, n);
  if (half === n - 1) {
    return { ...out, message: `a^(r/2) ≡ −1 (mod N), giving only trivial factors. Try another base.` };
  }
  const p = gcd(half - 1, n);
  const s = gcd(half + 1, n);
  const f = p > 1 && p < n ? p : s;
  if (f <= 1 || f >= n) return { ...out, message: 'Only trivial factors were found. Try again.' };
  return { ...out, factors: [f, n / f], message: `Success: ${n} = ${f} × ${n / f}.` };
}
