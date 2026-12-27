/** Learning progress kept in this browser. */
import { createStore } from '../services/storage';
import type { Progress } from '../types';

export type { Progress };

const empty: Progress = { visited: [], experiments: [], quizzes: {} };

const isProgress = (v: unknown): v is Progress => {
  const p = v as Progress | null;
  return !!p && Array.isArray(p.visited) && Array.isArray(p.experiments) && typeof p.quizzes === 'object' && !!p.quizzes;
};

const store = createStore<Progress>('qlab.progress', empty, isProgress);

export const useProgress = () => store.use();

const addOnce = (key: 'visited' | 'experiments', id: string) => {
  const p = store.get();
  if (!p[key].includes(id)) store.set({ ...p, [key]: [...p[key], id] });
};

export const markVisited = (id: string) => addOnce('visited', id);
export const completeExperiment = (id: string) => addOnce('experiments', id);

export function recordQuiz(id: string, score: number, total: number): void {
  const p = store.get();
  const best = Math.max(score, p.quizzes[id]?.best ?? 0);
  store.set({ ...p, quizzes: { ...p.quizzes, [id]: { best, total } } });
}

export const resetProgress = () => store.set(empty);
