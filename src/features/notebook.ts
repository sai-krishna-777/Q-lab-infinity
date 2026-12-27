/** Local-first research notebook. */
import { createStore } from '../services/storage';
import { downloadJson, downloadText, toCsv } from '../services/files';
import type { Experiment } from '../types';

export type { Experiment };

const isList = (v: unknown): v is Experiment[] =>
  Array.isArray(v) && v.every((e) => e && typeof e.id === 'string' && typeof e.title === 'string');

const store = createStore<Experiment[]>('qlab.notebook', [], isList);

export const useNotebook = () => store.use();

export function addExperiment(input: { title: string; category?: string; notes?: string; data?: Record<string, unknown> }): Experiment {
  const entry: Experiment = {
    id: `${Date.now().toString(36)}-${Math.floor(Math.random() * 1e9).toString(36)}`,
    title: input.title.trim().slice(0, 200) || 'Untitled experiment',
    category: (input.category ?? 'general').slice(0, 50),
    notes: (input.notes ?? '').slice(0, 10_000),
    data: input.data ?? {},
    createdAt: new Date().toISOString(),
  };
  store.set([entry, ...store.get()]);
  return entry;
}

export const deleteExperiment = (id: string): void => store.set(store.get().filter((e) => e.id !== id));

export function exportNotebook(kind: 'csv' | 'json'): void {
  const entries = store.get();
  if (kind === 'json') {
    downloadJson('qlab-experiments.json', entries);
    return;
  }
  downloadText(
    'qlab-experiments.csv',
    toCsv(['id', 'created_at', 'title', 'category', 'notes', 'data_json'],
      entries.map((e) => [e.id, e.createdAt, e.title, e.category, e.notes, e.data])),
    'text/csv',
  );
}
