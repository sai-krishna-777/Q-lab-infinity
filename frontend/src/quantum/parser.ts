/**
 * Safe recursive-descent parser for complex expressions such as "1/sqrt(2)", "-0.5i" or "e^(i*pi/4)".
 * No eval() is used.
 */
import { Complex, I, ONE, add, c, div, exp, mul, scale, sqrt, sub, abs, arg } from './complex';

export function parseComplex(input: string): Complex {
  const text = input.replace(/\s+/g, '').replace(/−/g, '-').replace(/π/g, 'pi');
  if (!text) throw new Error('Empty value');
  if (text.length > 200) throw new Error('Expression is too long');
  let pos = 0;

  const peek = () => text[pos] ?? '';
  const eat = (s: string) => {
    if (text.startsWith(s, pos)) {
      pos += s.length;
      return true;
    }
    return false;
  };

  const power = (a: Complex, b: Complex): Complex => {
    if (abs(a) === 0) return abs(b) === 0 ? ONE : c(0);
    return exp(mul(b, c(Math.log(abs(a)), arg(a))));
  };

  function expression(): Complex {
    let v = term();
    for (;;) {
      if (eat('+')) v = add(v, term());
      else if (eat('-')) v = sub(v, term());
      else return v;
    }
  }

  function term(): Complex {
    let v = unary();
    for (;;) {
      if (eat('*')) v = mul(v, unary());
      else if (eat('/')) v = div(v, unary());
      else if (/[a-z(]/i.test(peek())) v = mul(v, unary()); // implicit: 2i, 3pi, 2(1+i)
      else return v;
    }
  }

  function unary(): Complex {
    if (eat('-')) return scale(unary(), -1);
    if (eat('+')) return unary();
    const base = primary();
    return eat('^') ? power(base, unary()) : base;
  }

  function primary(): Complex {
    const num = /^\d*\.?\d+/.exec(text.slice(pos));
    if (num) {
      pos += num[0].length;
      return c(parseFloat(num[0]));
    }
    if (eat('(')) {
      const v = expression();
      if (!eat(')')) throw new Error('Missing closing parenthesis');
      return v;
    }
    for (const [name, fn] of [
      ['sqrt', sqrt], ['exp', exp],
      ['cos', (z: Complex) => scale(add(exp(mul(I, z)), exp(mul(scale(I, -1), z))), 0.5)],
      ['sin', (z: Complex) => div(sub(exp(mul(I, z)), exp(mul(scale(I, -1), z))), c(0, 2))],
    ] as const) {
      if (eat(name)) {
        if (peek() !== '(') throw new Error(`${name} needs parentheses`);
        return fn(primary());
      }
    }
    if (eat('pi')) return c(Math.PI);
    if (eat('i')) return I;
    if (eat('e')) return c(Math.E);
    throw new Error(`Unexpected "${peek() || 'end of input'}"`);
  }

  const value = expression();
  if (pos !== text.length) throw new Error(`Unexpected "${peek()}"`);
  if (!Number.isFinite(value.re) || !Number.isFinite(value.im)) throw new Error('Result is not finite');
  return value;
}
