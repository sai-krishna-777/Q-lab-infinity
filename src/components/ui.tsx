/** Shared building blocks used by every page. */
import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react';
import katex from 'katex';
import { abs2, arg, format, type Complex } from '../quantum/complex';
import { basisLabel, numQubits, type State } from '../quantum/state';
import type { Matrix } from '../quantum/linalg';

export function PageHeader({ kicker, title, children }: { kicker?: string; title: string; children?: ReactNode }) {
  return (
    <header className="mb-6">
      {kicker && <p className="mb-1 text-xs font-semibold uppercase tracking-[0.25em] text-cyan-300">{kicker}</p>}
      <h1 className="bg-gradient-to-r from-white via-cyan-200 to-violet-300 bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
        {title}
      </h1>
      {children && <div className="mt-2 max-w-3xl text-sm leading-relaxed text-indigo-200/80">{children}</div>}
    </header>
  );
}

export function Card({ title, actions, className = '', children }: {
  title?: ReactNode; actions?: ReactNode; className?: string; children: ReactNode;
}) {
  return (
    <section className={`glass min-w-0 p-4 sm:p-5 ${className}`}>
      {(title || actions) && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          {title && <h2 className="text-base font-semibold text-white">{title}</h2>}
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function Button({ variant = 'secondary', active, className = '', ...props }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary'; active?: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`btn ${variant === 'primary' ? 'btn-primary' : ''} ${active ? 'btn-active' : ''} ${className}`}
      {...props}
    />
  );
}

export function Slider({ label, value, min, max, step = 0.01, onChange, display }: {
  label: ReactNode; value: number; min: number; max: number; step?: number;
  onChange: (v: number) => void; display?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <label className="label" htmlFor={id}>{label}</label>
        <span className="font-mono text-sm text-cyan-200">{display ?? value.toFixed(2)}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value}
        onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

export function Select<T extends string | number>({ label, value, onChange, options }: {
  label: string; value: T; onChange: (v: T) => void; options: { value: T; label: string }[];
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label className="label" htmlFor={id}>{label}</label>
      <select id={id} className="field" value={String(value)}
        onChange={(e) => onChange(options.find((o) => String(o.value) === e.target.value)!.value)}>
        {options.map((o) => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
      </select>
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange, label }: {
  tabs: { id: T; label: string }[]; value: T; onChange: (id: T) => void; label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="mb-4 flex flex-wrap gap-2">
      {tabs.map((t) => (
        <button key={t.id} type="button" role="tab" aria-selected={value === t.id}
          className={`btn ${value === t.id ? 'btn-active' : ''}`} onClick={() => onChange(t.id)}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: string }) {
  return (
    <div className="min-w-0 rounded-xl border border-indigo-400/20 bg-black/20 p-3">
      <div className="text-[0.7rem] uppercase tracking-wider text-indigo-300/80">{label}</div>
      <div className="mt-1 break-words font-mono text-lg text-white">{value}</div>
      {hint && <div className="text-xs text-indigo-300/70">{hint}</div>}
    </div>
  );
}

export function Callout({ tone = 'info', children }: { tone?: 'info' | 'warn' | 'success'; children: ReactNode }) {
  const styles = {
    info: 'border-cyan-400/40 bg-cyan-400/10',
    warn: 'border-amber-400/40 bg-amber-400/10',
    success: 'border-emerald-400/40 bg-emerald-400/10',
  };
  return <div role="note" className={`rounded-xl border p-3 text-sm leading-relaxed ${styles[tone]}`}>{children}</div>;
}

/** KaTeX-rendered mathematics. Only pass application-authored strings. */
export function Tex({ math, block = false }: { math: string; block?: boolean }) {
  const html = katex.renderToString(math, { displayMode: block, throwOnError: false, trust: false });
  return block
    ? <div className="scroll-x" dangerouslySetInnerHTML={{ __html: html }} />
    : <span dangerouslySetInnerHTML={{ __html: html }} />;
}

export function MatrixView({ matrix, digits = 3, label }: { matrix: Matrix; digits?: number; label?: string }) {
  return (
    <div className="scroll-x">
      <table className="border-x-2 border-indigo-300/60 font-mono text-xs sm:text-sm" aria-label={label ?? 'matrix'}>
        <tbody>
          {matrix.map((row, i) => (
            <tr key={i}>
              {row.map((v, j) => <td key={j} className="whitespace-nowrap px-2 py-1 text-right">{format(v, digits)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** "0.707|00⟩ + 0.707|11⟩" */
export function ketString(state: State, maxTerms = 8): string {
  const n = numQubits(state);
  const terms = state
    .map((a, i) => ({ a, i }))
    .filter(({ a }) => abs2(a) > 1e-9);
  const shown = terms.slice(0, maxTerms).map(({ a, i }) => {
    const f = format(a);
    return `${/[+−]/.test(f.slice(1)) ? `(${f})` : f}|${basisLabel(i, n)}⟩`;
  });
  return shown.join(' + ').replace(/\+ -/g, '− ') + (terms.length > maxTerms ? ` + … (${terms.length - maxTerms} more)` : '');
}

export function ProbabilityBars({ labels, values, overlay, overlayLabel = 'sampled' }: {
  labels: string[]; values: number[]; overlay?: number[]; overlayLabel?: string;
}) {
  return (
    <div className="max-h-96 space-y-1.5 overflow-y-auto pr-1">
      {overlay && (
        <div className="flex gap-4 text-xs text-indigo-300">
          <span><i className="mr-1 inline-block h-2 w-3 rounded bg-cyan-400" />theoretical</span>
          <span><i className="mr-1 inline-block h-2 w-3 rounded bg-fuchsia-400" />{overlayLabel}</span>
        </div>
      )}
      {labels.map((label, i) => (
        <div key={label} className="flex items-center gap-2 text-xs">
          <span className="w-16 shrink-0 text-right font-mono">{label}</span>
          <div className="min-w-0 flex-1 space-y-0.5">
            <div className="h-2.5 overflow-hidden rounded bg-white/5">
              <div className="h-full rounded bg-gradient-to-r from-cyan-400 to-indigo-500 transition-[width] duration-300"
                style={{ width: `${Math.max(0, Math.min(1, values[i]!)) * 100}%` }} />
            </div>
            {overlay && (
              <div className="h-2.5 overflow-hidden rounded bg-white/5">
                <div className="h-full rounded bg-fuchsia-400 transition-[width] duration-300"
                  style={{ width: `${Math.max(0, Math.min(1, overlay[i]!)) * 100}%` }} />
              </div>
            )}
          </div>
          <span className="w-14 shrink-0 font-mono text-cyan-100">{(values[i]! * 100).toFixed(1)}%</span>
          {overlay && <span className="w-14 shrink-0 font-mono text-fuchsia-200">{(overlay[i]! * 100).toFixed(1)}%</span>}
        </div>
      ))}
    </div>
  );
}

export function StateTable({ state, hideZeros = false }: { state: State; hideZeros?: boolean }) {
  const n = numQubits(state);
  const rows = state.map((a: Complex, i) => ({ a, i })).filter(({ a }) => !hideZeros || abs2(a) > 1e-9);
  return (
    <div className="max-h-80 overflow-auto">
      <table className="w-full min-w-[17rem] text-left font-mono text-xs sm:text-sm">
        <thead className="sticky top-0 bg-deep text-indigo-300">
          <tr><th className="px-2 py-1">Basis</th><th className="px-2 py-1">Amplitude</th><th className="px-2 py-1">Prob.</th><th className="px-2 py-1">Phase</th></tr>
        </thead>
        <tbody>
          {rows.map(({ a, i }) => (
            <tr key={i} className="border-t border-white/5">
              <td className="px-2 py-1">|{basisLabel(i, n)}⟩</td>
              <td className="px-2 py-1">{format(a)}</td>
              <td className="px-2 py-1">{(abs2(a) * 100).toFixed(2)}%</td>
              <td className="px-2 py-1">{abs2(a) > 1e-9 ? `${((arg(a) * 180) / Math.PI).toFixed(1)}°` : '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
