import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button, Callout, Card, PageHeader } from '../components/ui';
import { API_BASE, api } from '../services/api';
import { markVisited } from '../features/progress';

const ENDPOINTS: [string, string, string][] = [
  ['GET', '/api/health', 'Backend and Qiskit versions'],
  ['GET', '/api/gates', 'Gate matrices'],
  ['POST', '/api/circuit/simulate', 'Qiskit statevector, cross-checked with NumPy'],
  ['POST', '/api/circuit/shots', 'Qiskit Aer shot sampling'],
  ['POST', '/api/circuit/export', 'Qiskit Python code'],
  ['POST', '/api/state/reduced', 'Reduced density matrix, purity, entropy'],
  ['POST', '/api/measurement/sample', 'Single-qubit X/Y/Z measurement'],
  ['POST', '/api/algorithms/{grover|shor|teleport|deutsch-jozsa|qft}', 'Algorithm simulations'],
  ['GET/POST/DELETE', '/api/experiments', 'Research notebook'],
  ['GET', '/api/experiments/export?format=csv|json', 'Notebook export'],
];

export default function Documentation() {
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  useEffect(() => markVisited('docs'), []);

  const check = () => api.health()
    .then((h) => setStatus({ ok: true, text: `Backend ${h.version} online · Qiskit ${h.qiskit} · Aer ${h.qiskit_aer}` }))
    .catch((e: Error) => setStatus({ ok: false, text: e.message }));

  return (
    <>
      <PageHeader kicker="Documentation" title="How to use Q-LAB INFINITY" />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Getting started" className="prose-lab">
          <ul>
            <li>Begin with <Link className="text-cyan-300 underline" to="/fundamentals/bits-qubits">Fundamentals</Link> and choose a level.</li>
            <li>Explore one qubit in the <Link className="text-cyan-300 underline" to="/simulator">Simulator</Link>, then gates and circuits.</li>
            <li>Rotate the Bloch sphere by dragging; zoom with the wheel, a pinch or the buttons.</li>
            <li>In the circuit builder you can drag gates or tap a gate and then a slot.</li>
            <li>Progress, circuits and notes are stored in this browser only.</li>
          </ul>
        </Card>
        <Card title="Conventions" className="prose-lab">
          <ul>
            <li><strong>Qubit order:</strong> q0 is the leftmost bit of |q0 q1 …⟩ and the top wire. Qiskit uses the reverse order; the API and exported code convert it.</li>
            <li><strong>Rotations:</strong> R<sub>k</sub>(θ) = exp(−iθσ<sub>k</sub>/2).</li>
            <li><strong>QFT:</strong> positive exponent, normalised by 1/√N.</li>
            <li><strong>Entropy:</strong> von Neumann entropy in bits.</li>
            <li><strong>Physics module:</strong> natural units ħ = m = 1 unless physical units are shown.</li>
          </ul>
        </Card>
        <Card title="Where computation happens" className="prose-lab">
          <p>The labs run a TypeScript statevector engine in your browser, so they keep working without a server. The Python backend adds Qiskit and Aer execution, verification and persistent notes.</p>
          <p>The engine is tested against statevectors produced by Qiskit for random circuits.</p>
          <Button onClick={check}>Check backend</Button>
          {status && <div className="mt-2" role="status"><Callout tone={status.ok ? 'success' : 'warn'}>{status.text}</Callout></div>}
        </Card>
        <Card title="Limits and approximations" className="prose-lab">
          <ul>
            <li>Circuit builder: 8 qubits and 200 gates. API: 10 qubits and 500 gates.</li>
            <li>All shots are pseudo-random classical samples.</li>
            <li>Shor is limited to N ≤ 127 and simulates modular exponentiation by its effect, not as gates.</li>
            <li>Wave packets use a 512-point periodic grid.</li>
            <li>Noise models are textbook single-qubit channels, not calibrated device models.</li>
          </ul>
        </Card>
        <Card title="REST API" className="lg:col-span-2">
          <p className="mb-3 text-sm text-indigo-200">
            Interactive Swagger documentation: <a className="text-cyan-300 underline" href={`${API_BASE}/api/docs`} target="_blank" rel="noopener noreferrer">{API_BASE}/api/docs</a> (the backend must be running).
          </p>
          <div className="scroll-x">
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead className="text-indigo-300"><tr><th className="p-1.5">Method</th><th className="p-1.5">Path</th><th className="p-1.5">Purpose</th></tr></thead>
              <tbody className="font-mono text-xs">
                {ENDPOINTS.map(([method, path, purpose]) => (
                  <tr key={path} className="border-t border-white/10"><td className="p-1.5">{method}</td><td className="p-1.5">{path}</td><td className="p-1.5 font-sans">{purpose}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <pre className="mt-3 overflow-x-auto rounded-lg bg-black/50 p-3 text-xs">{`curl -X POST ${API_BASE || 'http://localhost:8000'}/api/circuit/shots \\
  -H "Content-Type: application/json" \\
  -d '{"num_qubits":2,"ops":[{"gate":"H","qubits":[0]},{"gate":"CNOT","qubits":[0,1]}],"shots":1000}'`}</pre>
        </Card>
      </div>
    </>
  );
}
