/** Visual circuit editor. Pointer events give one drag-and-drop path for mouse, pen and touch. */
import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Copy, Download, Minus, Plus, Trash2, Upload } from 'lucide-react';
import { CELL, LEFT, CircuitDiagram, formatAngle } from '../components/CircuitDiagram';
import { Button, Callout, Card, PageHeader, ProbabilityBars, Select, Slider, Stat, StateTable, ketString } from '../components/ui';
import {
  MAX_CIRCUIT_QUBITS, PRESETS, addOp, columnCount, depth, emptyCircuit, parseCircuit, removeOp, resize,
  runCircuit, toQasm, toQiskit, describeOp, type Circuit, type Op,
} from '../quantum/circuit';
import { GATES, SINGLE_GATES, TWO_GATES, isTwoGate, type GateName } from '../quantum/gates';
import { basisLabel, probabilities } from '../quantum/state';
import { blochLength, qubitBloch } from '../quantum/density';
import { sampleCounts } from '../quantum/measurement';
import { api } from '../services/api';
import { createStore } from '../services/storage';
import { copyText, downloadJson, downloadText, toCsv } from '../services/files';
import { addExperiment } from '../features/notebook';
import { completeExperiment, markVisited } from '../features/progress';

const saved = createStore<Circuit>('qlab.circuit', PRESETS.bell!.circuit(), (v): v is Circuit => {
  try {
    parseCircuit(v);
    return true;
  } catch {
    return false;
  }
});

interface Drag {
  gate?: GateName;
  op?: Op;
  grabbed?: number;
  startX: number;
  startY: number;
  x: number;
  y: number;
  moved: boolean;
}

export default function Circuits() {
  const [params, setParams] = useSearchParams();
  const circuit = saved.use();
  const [armed, setArmed] = useState<GateName | null>(null);
  const [pending, setPending] = useState<{ gate: GateName; control: number; column: number } | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [drag, setDrag] = useState<Drag | null>(null);
  const [step, setStep] = useState<number | null>(null);
  const [shots, setShots] = useState(1000);
  const [counts, setCounts] = useState<{ values: number[]; source: string } | null>(null);
  const [message, setMessage] = useState<{ tone: 'info' | 'warn' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [format, setFormat] = useState<'qiskit' | 'qasm'>('qiskit');
  const suppressClick = useRef(false);

  const change = (next: Circuit) => {
    saved.set(next);
    setCounts(null);
    setStep(null);
    setMessage(null);
    completeExperiment('circuit-edit');
  };

  useEffect(() => markVisited('circuits'), []);
  useEffect(() => {
    const preset = PRESETS[params.get('preset') ?? ''];
    if (preset) {
      saved.set(preset.circuit());
      setParams({}, { replace: true });
    }
  }, [params, setParams]);

  const cols = columnCount(circuit);
  const gridCols = Math.max(8, cols + 2);
  const runTo = step ?? cols;
  const state = useMemo(() => runCircuit(circuit, runTo), [circuit, runTo]);
  const probs = probabilities(state);
  const selectedOp = circuit.ops.find((o) => o.id === selected) ?? null;

  const opAt = (q: number, col: number) => circuit.ops.find((o) => o.column === col && o.qubits.includes(q));
  const partner = (q: number) => (q + 1 < circuit.numQubits ? q + 1 : q - 1);

  const clickCell = (q: number, col: number) => {
    if (pending) {
      if (q !== pending.control) change(addOp(circuit, pending.gate, [pending.control, q], pending.column));
      setPending(null);
      return;
    }
    const existing = opAt(q, col);
    if (existing) {
      setSelected(existing.id === selected ? null : existing.id);
      return;
    }
    setSelected(null);
    if (!armed) return;
    if (isTwoGate(armed)) {
      if (circuit.numQubits < 2) return;
      setPending({ gate: armed, control: q, column: col });
    } else change(addOp(circuit, armed, [q], col));
  };

  const drop = (d: Drag, q: number, col: number) => {
    if (d.gate) {
      if (isTwoGate(d.gate)) {
        if (circuit.numQubits < 2) return;
        change(addOp(circuit, d.gate, [q, partner(q)], col));
      } else change(addOp(circuit, d.gate, [q], col));
    } else if (d.op) {
      const delta = q - d.grabbed!;
      const qubits = d.op.qubits.map((x) => x + delta);
      if (qubits.some((x) => x < 0 || x >= circuit.numQubits)) return;
      change(addOp(removeOp(circuit, d.op.id), d.op.gate, qubits, col, d.op.theta));
      setSelected(null);
    }
  };

  // The window listeners read the newest closure through this ref.
  const dropRef = useRef(drop);
  dropRef.current = drop;
  const dragRef = useRef(drag);
  dragRef.current = drag;

  const dragging = drag !== null;
  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => setDrag((d) => d && {
      ...d, x: e.clientX, y: e.clientY,
      moved: d.moved || Math.hypot(e.clientX - d.startX, e.clientY - d.startY) > 8,
    });
    const up = (e: PointerEvent) => {
      const d = dragRef.current;
      if (d?.moved) {
        suppressClick.current = true;
        const cell = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>('[data-cell]');
        if (cell) dropRef.current(d, Number(cell.dataset.q), Number(cell.dataset.col));
      }
      setDrag(null);
    };
    const cancel = () => setDrag(null);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [dragging]);

  const beginDrag = (e: ReactPointerEvent, payload: Pick<Drag, 'gate' | 'op' | 'grabbed'>) => {
    suppressClick.current = false;
    if (e.button !== 0) return;
    (e.target as Element).releasePointerCapture?.(e.pointerId);
    setDrag({ ...payload, startX: e.clientX, startY: e.clientY, x: e.clientX, y: e.clientY, moved: false });
  };
  const guard = (fn: () => void) => () => {
    if (suppressClick.current) suppressClick.current = false;
    else fn();
  };

  const updateOp = (op: Op, patch: Partial<Op>) => {
    const next = { ...op, ...patch };
    if (patch.qubits) {
      change(addOp(removeOp(circuit, op.id), next.gate, next.qubits, next.column, next.theta));
      setSelected(null);
    } else change({ ...circuit, ops: circuit.ops.map((o) => (o.id === op.id ? next : o)) });
  };

  const remote = async (kind: 'verify' | 'aer') => {
    setBusy(true);
    setMessage({ tone: 'info', text: 'Contacting the Python backend…' });
    try {
      if (kind === 'verify') {
        const full = runCircuit(circuit);
        const res = await api.simulate(circuit);
        const diff = Math.max(...res.statevector.map((z, i) => Math.hypot(z.re - full[i]!.re, z.im - full[i]!.im)));
        setMessage({
          tone: diff < 1e-8 ? 'success' : 'warn',
          text: diff < 1e-8
            ? `Qiskit agrees with the browser engine (largest amplitude difference ${diff.toExponential(1)}). Depth ${res.depth}, ${res.gate_count} gates.`
            : `Mismatch between Qiskit and browser engine: ${diff}`,
        });
      } else {
        const res = await api.shots(circuit, shots);
        setStep(null);
        setCounts({ values: probs.map((_, i) => res.counts[basisLabel(i, circuit.numQubits)] ?? 0), source: 'Qiskit Aer' });
        setMessage({ tone: 'success', text: `Qiskit Aer returned ${res.shots} simulated shots.` });
      }
    } catch (error) {
      setMessage({ tone: 'warn', text: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const code = format === 'qiskit' ? toQiskit(circuit, shots) : toQasm(circuit);
  const visible = probs.map((_, i) => i).filter((i) => circuit.numQubits <= 5 || probs[i]! > 1e-9 || (counts?.values[i] ?? 0) > 0);
  const total = counts ? counts.values.reduce((a, b) => a + b, 0) : 0;

  return (
    <>
      <PageHeader kicker="Laboratory" title="Quantum Circuits">
        Drag a gate onto a wire, or tap a gate and then tap a slot. For two-qubit gates tap the control wire, then the target.
        Tap a placed gate to edit or delete it.
      </PageHeader>

      <Card>
        <div className="flex flex-wrap items-center gap-2">
          {[...SINGLE_GATES, ...TWO_GATES].map((g) => (
            <button key={g} type="button" aria-pressed={armed === g} title={GATES[g].title}
              disabled={isTwoGate(g) && circuit.numQubits < 2}
              className={`btn min-w-12 touch-none select-none font-mono ${armed === g ? 'btn-active' : ''}`}
              onPointerDown={(e) => beginDrag(e, { gate: g })}
              onClick={guard(() => {
                setArmed(armed === g ? null : g);
                setPending(null);
                setSelected(null);
              })}>
              {g}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap items-end gap-2">
          <Button onClick={() => change(resize(circuit, circuit.numQubits - 1))} disabled={circuit.numQubits <= 1}><Minus size={15} />Qubit</Button>
          <Button onClick={() => change(resize(circuit, circuit.numQubits + 1))} disabled={circuit.numQubits >= MAX_CIRCUIT_QUBITS}><Plus size={15} />Qubit</Button>
          <Button onClick={() => { change(emptyCircuit(circuit.numQubits)); setSelected(null); setPending(null); }}><Trash2 size={15} />Reset</Button>
          <div className="w-60 max-w-full">
            <Select label="Load example" value="" onChange={(k) => k && change(PRESETS[k]!.circuit())}
              options={[{ value: '', label: 'Choose…' }, ...Object.entries(PRESETS).map(([k, p]) => ({ value: k, label: p.title }))]} />
          </div>
        </div>

        {pending && <div className="mt-3"><Callout>Now tap the <strong>target</strong> wire for {pending.gate} (control q{pending.control}).</Callout></div>}

        <div className="scroll-x mt-3 rounded-lg border border-indigo-400/15 bg-black/30 py-2">
          <div className="relative" style={{ width: LEFT + gridCols * CELL, height: circuit.numQubits * CELL }}>
            <CircuitDiagram circuit={circuit} columns={gridCols} highlight={selected} dimAfter={step ?? undefined} />
            {Array.from({ length: circuit.numQubits }, (_, q) => Array.from({ length: gridCols }, (_, col) => {
              const op = opAt(q, col);
              return (
                <button key={`${q}-${col}`} type="button" data-cell data-q={q} data-col={col}
                  aria-label={op ? `${describeOp(op)}, column ${col + 1}` : `Empty slot, qubit ${q}, column ${col + 1}`}
                  className={`absolute rounded-lg border border-transparent hover:border-cyan-400/50 ${op ? 'cursor-grab touch-none' : ''} ${pending && pending.control === q && pending.column === col ? 'border-cyan-300 bg-cyan-400/20' : ''}`}
                  style={{ left: LEFT + col * CELL, top: q * CELL, width: CELL, height: CELL }}
                  onPointerDown={op ? (e) => beginDrag(e, { op, grabbed: q }) : undefined}
                  onClick={guard(() => clickCell(q, col))} />
              );
            }))}
          </div>
        </div>

        {selectedOp && (
          <div className="mt-3 rounded-xl border border-cyan-400/30 p-3">
            <p className="mb-2 text-sm font-semibold">{describeOp(selectedOp)}</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {selectedOp.qubits.map((q, i) => (
                <Select key={i} label={selectedOp.qubits.length === 1 ? 'Qubit' : i === 0 ? 'Control / first' : 'Target / second'} value={q}
                  onChange={(v) => {
                    const qubits = selectedOp.qubits.map((old, j) => (j === i ? v : old === v ? q : old));
                    updateOp(selectedOp, { qubits });
                  }}
                  options={Array.from({ length: circuit.numQubits }, (_, k) => ({ value: k, label: `q${k}` }))} />
              ))}
              {GATES[selectedOp.gate].hasAngle && (
                <Slider label="Angle" value={selectedOp.theta ?? 0} min={-2 * Math.PI} max={2 * Math.PI} step={Math.PI / 48}
                  display={formatAngle(selectedOp.theta ?? 0)} onChange={(theta) => updateOp(selectedOp, { theta })} />
              )}
            </div>
            <Button className="mt-2" onClick={() => { change(removeOp(circuit, selectedOp.id)); setSelected(null); }}><Trash2 size={15} />Delete gate</Button>
          </div>
        )}
      </Card>

      {drag?.moved && (
        <div aria-hidden="true" className="pointer-events-none fixed z-50 -translate-x-1/2 -translate-y-1/2 rounded-lg border border-cyan-300 bg-deep px-3 py-2 font-mono"
          style={{ left: drag.x, top: drag.y }}>{drag.gate ?? drag.op?.gate}</div>
      )}

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Qubits" value={circuit.numQubits} />
        <Stat label="Gate count" value={circuit.ops.length} />
        <Stat label="Circuit depth" value={depth(circuit)} />
        <Stat label="Hilbert dimension" value={1 << circuit.numQubits} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <Card title="Execution">
          <Slider label="Execute up to column" value={runTo} min={0} max={cols} step={1} display={`${runTo} / ${cols}`}
            onChange={(v) => { setStep(v); setCounts(null); }} />
          <p className="mb-3 break-words font-mono text-sm">{ketString(state)}</p>
          <ProbabilityBars labels={visible.map((i) => `|${basisLabel(i, circuit.numQubits)}⟩`)} values={visible.map((i) => probs[i]!)}
            overlay={counts ? visible.map((i) => counts.values[i]! / total) : undefined} overlayLabel={counts?.source} />
        </Card>

        <Card title="Statevector">
          <StateTable state={state} hideZeros={circuit.numQubits > 4} />
          <p className="label mt-4">Single-qubit reduced states</p>
          <div className="scroll-x">
            <table className="w-full font-mono text-xs">
              <thead className="text-indigo-300"><tr><th className="text-left">Qubit</th><th>⟨X⟩</th><th>⟨Y⟩</th><th>⟨Z⟩</th><th>Purity</th></tr></thead>
              <tbody>
                {Array.from({ length: circuit.numQubits }, (_, q) => {
                  const v = qubitBloch(state, q);
                  return (
                    <tr key={q} className="border-t border-white/5 text-center">
                      <td className="text-left">q{q}</td><td>{v.x.toFixed(3)}</td><td>{v.y.toFixed(3)}</td><td>{v.z.toFixed(3)}</td>
                      <td>{((1 + blochLength(v) ** 2) / 2).toFixed(3)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Measure and verify">
          <Select label="Shots" value={shots} onChange={setShots} options={[10, 100, 1000, 10000].map((v) => ({ value: v, label: v.toLocaleString('en-US') }))} />
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="primary" onClick={() => { setStep(null); setMessage(null); setCounts({ values: sampleCounts(probabilities(runCircuit(circuit)), shots), source: 'browser samples' }); }}>Sample in browser</Button>
            <Button disabled={busy} onClick={() => remote('aer')}>Run on Qiskit Aer</Button>
            <Button disabled={busy} onClick={() => remote('verify')}>Verify with Qiskit</Button>
          </div>
          {message && <div className="mt-3" role="status"><Callout tone={message.tone}>{message.text}</Callout></div>}
          {counts && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Button onClick={() => downloadText('qlab-counts.csv', toCsv(['bitstring', 'count', 'theoretical_probability'],
                counts.values.map((n, i) => [`'${basisLabel(i, circuit.numQubits)}`, n, probs[i]])), 'text/csv')}>Counts CSV</Button>
              <Button onClick={() => {
                addExperiment({
                  title: `Circuit run (${circuit.numQubits} qubits, ${total} shots)`, category: 'circuit',
                  data: { circuit, source: counts.source, counts: Object.fromEntries(counts.values.map((n, i) => [basisLabel(i, circuit.numQubits), n]).filter(([, n]) => n)) },
                });
                setMessage({ tone: 'success', text: 'Saved to your research notebook.' });
              }}>Save to notebook</Button>
            </div>
          )}
          <p className="mt-3 text-xs text-indigo-400">All sampling is classical pseudo-random simulation, not quantum hardware.</p>
        </Card>

        <Card title="Export and import">
          <Select label="Format" value={format} onChange={setFormat}
            options={[{ value: 'qiskit', label: 'Qiskit (Python)' }, { value: 'qasm', label: 'OpenQASM 2.0' }]} />
          <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-black/50 p-3 text-xs" data-testid="code">{code}</pre>
          <div className="mt-2 flex flex-wrap gap-2">
            <Button onClick={async () => setMessage((await copyText(code)) ? { tone: 'success', text: 'Code copied.' } : { tone: 'warn', text: 'Copy failed; select the text manually.' })}><Copy size={15} />Copy</Button>
            <Button onClick={() => downloadText(format === 'qiskit' ? 'qlab_circuit.py' : 'qlab_circuit.qasm', code)}><Download size={15} />Download</Button>
            <Button onClick={() => downloadJson('qlab-circuit.json', circuit)}><Download size={15} />JSON</Button>
            <label className="btn">
              <Upload size={15} />Import JSON
              <input type="file" accept="application/json,.json" className="sr-only" onChange={async (e) => {
                const file = e.target.files?.[0];
                e.target.value = '';
                if (!file) return;
                try {
                  if (file.size > 100_000) throw new Error('File is too large');
                  change(parseCircuit(JSON.parse(await file.text())));
                  setSelected(null);
                } catch (error) {
                  setMessage({ tone: 'warn', text: `Import failed: ${(error as Error).message}` });
                }
              }} />
            </label>
          </div>
        </Card>
      </div>
    </>
  );
}
