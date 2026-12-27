/** Multiple-choice knowledge check; best score is saved to learning progress. */
import { useState } from 'react';
import { recordQuiz } from '../features/progress';
import { Button } from './ui';
import { seededOrder } from '../quantum/shuffle';
import type { Question } from '../types';

export type { Question };

/** Give the component a `key` equal to `id` so answers reset when the topic changes. */
export function Quiz({ id, questions }: { id: string; questions: Question[] }) {
  const [picked, setPicked] = useState<(number | null)[]>(() => questions.map(() => null));
  const [checked, setChecked] = useState(false);
  const score = picked.filter((p, i) => p === questions[i]!.answer).length;

  const submit = () => {
    setChecked(true);
    recordQuiz(id, score, questions.length);
  };

  return (
    <div className="space-y-5">
      {questions.map((question, i) => (
        <fieldset key={question.q}>
          <legend className="mb-2 text-sm font-medium text-white">{i + 1}. {question.q}</legend>
          <div className="grid gap-2">
            {seededOrder(question.options.length, question.q).map((j) => {
              const option = question.options[j]!;
              const state = !checked
                ? picked[i] === j ? 'border-cyan-400 bg-cyan-400/10' : 'border-indigo-400/20'
                : j === question.answer ? 'border-emerald-400 bg-emerald-400/10'
                  : picked[i] === j ? 'border-rose-400 bg-rose-400/10' : 'border-indigo-400/20';
              return (
                <label key={option} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-2.5 text-sm ${state}`}>
                  <input type="radio" name={`${id}-${i}`} className="mt-1" checked={picked[i] === j} disabled={checked}
                    onChange={() => setPicked(picked.map((p, k) => (k === i ? j : p)))} />
                  <span>{option}</span>
                </label>
              );
            })}
          </div>
          {checked && (
            <p className="mt-2 text-sm text-indigo-200">
              <strong>{picked[i] === question.answer ? 'Correct. ' : 'Not quite. '}</strong>{question.why}
            </p>
          )}
        </fieldset>
      ))}
      <div className="flex flex-wrap items-center gap-3">
        {!checked ? (
          <Button variant="primary" onClick={submit} disabled={picked.some((p) => p === null)}>Check answers</Button>
        ) : (
          <>
            <span className="font-mono text-cyan-200" role="status">Score {score}/{questions.length}</span>
            <Button onClick={() => { setChecked(false); setPicked(questions.map(() => null)); }}>Try again</Button>
          </>
        )}
      </div>
    </div>
  );
}
