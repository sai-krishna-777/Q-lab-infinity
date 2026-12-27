import { useState } from 'react';
import { Button, Callout, Card, Select, Stat, Tex } from '../../components/ui';
import { StepPlayer } from '../../components/StepPlayer';
import { LineChart } from '../../components/charts';
import { gcd, modPow, shorAttempt, validateN, type ShorAttempt } from '../../quantum/algorithms/shor';
import { completeExperiment } from '../progress';

const EXAMPLES = [15, 21, 33, 35, 39, 51, 55, 57, 65, 77, 85, 91, 119];

/** Keep the tallest value per bin so sharp peaks stay visible. */
function peaks(distribution: number[], bins = 512): [number, number][] {
  if (distribution.length <= bins) return distribution.map((p, y) => [y, p]);
  const size = distribution.length / bins;
  return Array.from({ length: bins }, (_, b) => {
    let best = Math.floor(b * size);
    for (let y = best; y < Math.floor((b + 1) * size); y++) if (distribution[y]! > distribution[best]!) best = y;
    return [best, distribution[best]!];
  });
}

const randomBase = (n: number) => 2 + Math.floor(Math.random() * (n - 3));

export default function ShorDemo() {
  const [n, setN] = useState(15);
  const [a, setA] = useState(7);
  const [result, setResult] = useState<ShorAttempt | null>(null);
  const [index, setIndex] = useState(0);
  const [tries, setTries] = useState(0);

  const invalid = validateN(n);
  const badBase = !Number.isInteger(a) || a < 2 || a >= n;

  const reset = () => {
    setResult(null);
    setIndex(0);
    setTries(0);
  };

  const run = () => {
    setResult(shorAttempt(n, a));
    setTries(tries + 1);
    setIndex(0);
    completeExperiment('shor');
  };

  const autoRun = () => {
    let base = a;
    for (let i = 1; i <= 40; i++) {
      const r = shorAttempt(n, base);
      if (r.factors && r.lucky === null) {
        setA(base);
        setResult(r);
        setTries(tries + i);
        setIndex(0);
        completeExperiment('shor');
        return;
      }
      if (i % 3 === 0 || r.lucky !== null) {
        do base = randomBase(n); while (gcd(base, n) > 1);
      }
    }
  };

  const steps: { title: string; body: React.ReactNode }[] = [];
  if (result) {
    steps.push({ title: '1. Classical pre-checks', body: (
      <p>N = {n} is odd, composite and not a prime power, so period finding applies.</p>
    ) });
    steps.push({ title: '2. Choose a base and test the GCD', body: (
      <>
        <Tex block math={`\\gcd(${result.a},${n})=${gcd(result.a, n)}`} />
        <p>{result.lucky ? result.message : 'The base is coprime to N, so it has a multiplicative order r.'}</p>
      </>
    ) });
    if (result.lucky === null) {
      steps.push({ title: '3. Modular exponentiation', body: (
        <>
          <p className="mb-2">A circuit computes f(x) = {result.a}^x mod {n} for all x in superposition. The sequence repeats with period r:</p>
          <div className="flex flex-wrap gap-1 font-mono text-xs">
            {Array.from({ length: 24 }, (_, x) => (
              <span key={x} className={`rounded px-1.5 py-1 ${modPow(result.a, x, n) === 1 ? 'bg-cyan-500/30' : 'bg-white/5'}`}>f({x})={modPow(result.a, x, n)}</span>
            ))}
          </div>
        </>
      ) });
      steps.push({ title: '4. Quantum Fourier transform', body: (
        <>
          <Tex block math={`\\tfrac{1}{\\sqrt Q}\\sum_x|x\\rangle|a^x\\bmod N\\rangle\\xrightarrow{\\ \\mathrm{QFT}^{-1}\\ } \\text{peaks at } y\\approx \\tfrac{sQ}{r},\\quad Q=2^{${result.t}}=${1 << result.t}`} />
          <p className="mb-2">The counting register uses t = {result.t} qubits (2^t ≥ N²). This is its exact outcome distribution:</p>
          <LineChart xLabel="measured value y" yLabel="probability" series={[{ label: 'P(y)', color: '#22d3ee', points: peaks(result.distribution), fill: true }]} />
        </>
      ) });
      steps.push({ title: '5. Measurement', body: (
        <div className="grid grid-cols-2 gap-2">
          <Stat label="Measured y" value={result.y} hint={`probability ${(result.probability * 100).toFixed(2)}%`} />
          <Stat label="y / Q" value={`${result.y}/${1 << result.t}`} hint={((result.y ?? 0) / (1 << result.t)).toFixed(6)} />
        </div>
      ) });
      steps.push({ title: '6. Continued fractions', body: (
        <>
          <p>Expansion of y/Q: [{result.terms.join(', ')}]. Each convergent s/r is a candidate; we take the first denominator r &lt; N with a^r ≡ 1 (mod N).</p>
          <div className="scroll-x mt-2">
            <table className="font-mono text-sm">
              <thead className="text-indigo-300"><tr><th className="px-3 text-left">s/r</th><th className="px-3">a^r mod N</th></tr></thead>
              <tbody>
                {result.convergents.filter((c) => c.denominator < n).map((c, i) => (
                  <tr key={i} className={c.denominator === result.period ? 'text-emerald-300' : ''}>
                    <td className="px-3">{c.numerator}/{c.denominator}</td>
                    <td className="px-3 text-center">{modPow(result.a, c.denominator, n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) });
      steps.push({ title: '7. GCD and factors', body: (
        <>
          {result.period !== null && result.period % 2 === 0 && (
            <Tex block math={`\\gcd(${result.a}^{${result.period / 2}}\\pm1,\\;${n}):\\quad ${result.a}^{${result.period / 2}}\\equiv ${modPow(result.a, result.period / 2, n)} \\pmod{${n}}`} />
          )}
          <p>{result.message}</p>
        </>
      ) });
    }
  }

  const current = steps[Math.min(index, Math.max(0, steps.length - 1))];

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.6fr]">
      <Card title="Integer to factor">
        <Select label="Examples" value={EXAMPLES.includes(n) ? n : 0} onChange={(v) => { if (v) { setN(v); setA(v === 15 ? 7 : 2); reset(); } }}
          options={[{ value: 0, label: 'Custom' }, ...EXAMPLES.map((v) => ({ value: v, label: `N = ${v}` }))]} />
        <div className="mt-2 grid grid-cols-2 gap-2">
          <div>
            <label className="label" htmlFor="shor-n">N</label>
            <input id="shor-n" className="field" type="number" min={15} max={127} value={n} onChange={(e) => { setN(Number(e.target.value)); reset(); }} />
          </div>
          <div>
            <label className="label" htmlFor="shor-a">Base a</label>
            <input id="shor-a" className="field" type="number" min={2} max={n - 1} value={a} onChange={(e) => { setA(Number(e.target.value)); reset(); }} />
          </div>
        </div>
        {invalid ? <div className="mt-3"><Callout tone="warn">{invalid}</Callout></div> : badBase && <div className="mt-3"><Callout tone="warn">Choose a base with 1 &lt; a &lt; N.</Callout></div>}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button variant="primary" disabled={!!invalid || badBase} onClick={run}>{result ? 'Measure again' : 'Run period finding'}</Button>
          <Button disabled={!!invalid} onClick={() => { let b = randomBase(n); while (gcd(b, n) > 1) b = randomBase(n); setA(b); reset(); }}>Random coprime base</Button>
          <Button disabled={!!invalid || badBase} onClick={autoRun}>Repeat until factored</Button>
        </div>
        {result?.factors && <div className="mt-3" role="status"><Callout tone="success">{n} = {result.factors[0]} × {result.factors[1]} <span className="text-indigo-300">(measurement attempts: {tries})</span></Callout></div>}
        {result && !result.factors && <div className="mt-3" role="status"><Callout tone="warn">{result.message}</Callout></div>}
      </Card>

      <Card title={current?.title ?? 'Step-by-step'}>
        {current ? (
          <>
            <StepPlayer count={steps.length} index={Math.min(index, steps.length - 1)} onChange={setIndex} />
            <div className="mt-3 min-w-0 text-sm text-indigo-100">{current.body}</div>
          </>
        ) : <p className="text-sm text-indigo-300">Choose N and a base, then run period finding.</p>}
      </Card>

      <Card title="What this is, and what it is not" className="lg:col-span-2 prose-lab">
        <ul>
          <li>This is an exact classical simulation of the measurement statistics. Its cost grows exponentially with the size of N, so it is <strong>not</strong> an attack on any real cryptography.</li>
          <li>Real RSA moduli are 2048 bits or more. Running Shor on them needs a large fault-tolerant quantum computer with error correction.</li>
          <li>The modular-exponentiation circuit (the expensive part of Shor) is simulated by its effect on the register rather than decomposed into gates.</li>
          <li>The algorithm is probabilistic: some measurements or bases fail (y = 0, odd r, or a^(r/2) ≡ −1) and are simply repeated.</li>
        </ul>
      </Card>
    </div>
  );
}
