/** Minimal immutable complex-number arithmetic used by the whole simulator. */
export interface Complex {
  readonly re: number;
  readonly im: number;
}

export const c = (re: number, im = 0): Complex => ({ re, im });
export const ZERO: Complex = c(0);
export const ONE: Complex = c(1);
export const I: Complex = c(0, 1);

export const add = (a: Complex, b: Complex): Complex => c(a.re + b.re, a.im + b.im);
export const sub = (a: Complex, b: Complex): Complex => c(a.re - b.re, a.im - b.im);
export const mul = (a: Complex, b: Complex): Complex =>
  c(a.re * b.re - a.im * b.im, a.re * b.im + a.im * b.re);
export const scale = (a: Complex, k: number): Complex => c(a.re * k, a.im * k);
export const conj = (a: Complex): Complex => c(a.re, -a.im);
export const abs2 = (a: Complex): number => a.re * a.re + a.im * a.im;
export const abs = (a: Complex): number => Math.hypot(a.re, a.im);
export const arg = (a: Complex): number => Math.atan2(a.im, a.re);
/** e^{iθ} */
export const expi = (theta: number): Complex => c(Math.cos(theta), Math.sin(theta));

export function div(a: Complex, b: Complex): Complex {
  const d = abs2(b);
  if (d === 0) throw new Error('Division by zero');
  return c((a.re * b.re + a.im * b.im) / d, (a.im * b.re - a.re * b.im) / d);
}

/** Principal square root. */
export function sqrt(a: Complex): Complex {
  const r = abs(a);
  const re = Math.sqrt((r + a.re) / 2);
  const im = Math.sign(a.im || 1) * Math.sqrt(Math.max(0, (r - a.re) / 2));
  return c(re, im);
}

export const exp = (a: Complex): Complex => scale(expi(a.im), Math.exp(a.re));

export const approxEqual = (a: Complex, b: Complex, eps = 1e-9): boolean =>
  Math.abs(a.re - b.re) < eps && Math.abs(a.im - b.im) < eps;

/** Human readable form, e.g. "0.707", "-0.500i", "0.500+0.500i". */
export function format(z: Complex, digits = 3): string {
  const tiny = 0.5 * 10 ** -digits;
  const re = Math.abs(z.re) < tiny ? 0 : z.re;
  const im = Math.abs(z.im) < tiny ? 0 : z.im;
  if (im === 0) return re.toFixed(digits);
  if (re === 0) return `${im.toFixed(digits)}i`;
  return `${re.toFixed(digits)}${im > 0 ? '+' : '−'}${Math.abs(im).toFixed(digits)}i`;
}
