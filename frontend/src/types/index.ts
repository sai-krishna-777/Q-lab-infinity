/** Data shapes shared between the UI, browser storage and the backend API. */

export interface Question {
  q: string;
  options: string[];
  /** Index of the correct option. */
  answer: number;
  why: string;
}

/** A research-notebook entry kept in the browser. */
export interface Experiment {
  id: string;
  title: string;
  category: string;
  notes: string;
  data: Record<string, unknown>;
  createdAt: string;
}

/** The same kind of entry as returned by the backend. */
export interface RemoteExperiment {
  id: string;
  title: string;
  category: string;
  notes: string;
  data: Record<string, unknown>;
  created_at: string;
}

export interface Progress {
  visited: string[];
  experiments: string[];
  quizzes: Record<string, { best: number; total: number }>;
}
