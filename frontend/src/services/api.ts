/** Typed client for the FastAPI backend. Core labs run in the browser; this adds Qiskit and storage. */
import { orderedOps, type Circuit } from '../quantum/circuit';
import { readJson, writeJson } from './storage';
import type { RemoteExperiment } from '../types';

const configured = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '');
export const API_BASE = configured && !/^https?:\/\//.test(configured) ? `https://${configured}` : configured;

/** Random per-browser key that partitions notebook entries on the server. */
function workspaceKey(): string {
  let key = readJson<string>('qlab.workspace', '');
  if (!/^[0-9a-f]{32}$/.test(key)) {
    // getRandomValues (unlike randomUUID) is also available on http:// LAN addresses.
    key = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
    writeJson('qlab.workspace', key);
  }
  return key;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', 'X-Workspace-Key': workspaceKey(), ...init.headers },
      signal: AbortSignal.timeout(70_000),
    });
  } catch {
    throw new Error('The Q-LAB backend is not reachable. Browser simulation still works.');
  }
  if (!response.ok) {
    const body = (await response.json().catch(() => null)) as { detail?: unknown } | null;
    throw new Error(typeof body?.detail === 'string' ? body.detail : `Request failed (${response.status})`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}

const post = <T,>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) });

const payload = (circuit: Circuit) => ({
  num_qubits: circuit.numQubits,
  ops: orderedOps(circuit).map((o) => ({ gate: o.gate, qubits: o.qubits, theta: o.theta ?? 0 })),
});

export type { RemoteExperiment };

export const api = {
  health: () => request<{ status: string; version: string; qiskit: string; qiskit_aer: string }>('/api/health'),
  simulate: (c: Circuit) => post<{
    statevector: { re: number; im: number }[]; probabilities: number[]; depth: number;
    gate_count: number; max_engine_difference: number;
  }>('/api/circuit/simulate', payload(c)),
  shots: (c: Circuit, shots: number) =>
    post<{ counts: Record<string, number>; shots: number; backend: string }>('/api/circuit/shots', { ...payload(c), shots }),
  experiments: {
    list: () => request<RemoteExperiment[]>('/api/experiments'),
    create: (e: { title: string; category: string; notes: string; data: Record<string, unknown> }) =>
      post<RemoteExperiment>('/api/experiments', e),
    remove: (id: string) => request<void>(`/api/experiments/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  },
};
