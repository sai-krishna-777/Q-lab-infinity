import { useEffect } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button, Card, PageHeader, Select, Tex } from '../components/ui';
import { Quiz } from '../components/Quiz';
import { LESSONS, LEVELS, PATHS, type Level } from '../features/lessons/content';
import { LABS } from '../features/lessons/labs';
import { completeExperiment, markVisited, useProgress } from '../features/progress';
import { createStore } from '../services/storage';

const levelStore = createStore<Level>('qlab.level', 'beginner', (v): v is Level => LEVELS.includes(v as Level));

export default function Fundamentals() {
  const { topic } = useParams();
  const navigate = useNavigate();
  const level = levelStore.use();
  const progress = useProgress();
  const index = Math.max(0, LESSONS.findIndex((l) => l.id === topic));
  const lesson = LESSONS[index]!;
  const Lab = LABS[lesson.id]!;
  const done = progress.experiments.includes(`lesson-${lesson.id}`);

  useEffect(() => markVisited(`lesson-${lesson.id}`), [lesson.id]);
  const go = (id: string) => {
    navigate(`/fundamentals/${id}`);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <PageHeader kicker="Quantum fundamentals" title={lesson.title} />
      <div className="grid gap-4 xl:grid-cols-[17rem_1fr]">
        <aside className="min-w-0 space-y-3">
          <div className="xl:hidden">
            <Select label="Lesson" value={lesson.id} onChange={go} options={LESSONS.map((l) => ({ value: l.id, label: l.title }))} />
          </div>
          {PATHS.map((path) => (
            <Card key={path.title} title={path.title} className="hidden xl:block">
              <p className="mb-2 text-xs text-indigo-300">{path.blurb}</p>
              <ul className="space-y-1">
                {path.lessons.map((id) => {
                  const l = LESSONS.find((x) => x.id === id)!;
                  const quiz = progress.quizzes[id];
                  return (
                    <li key={id}>
                      <Link to={`/fundamentals/${id}`} className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-sm ${id === lesson.id ? 'bg-cyan-500/20 text-white' : 'text-indigo-200 hover:bg-white/5'}`}>
                        <span>{l.title}</span>
                        {quiz && quiz.best === quiz.total && <Check size={14} className="shrink-0 text-emerald-400" aria-label="Quiz mastered" />}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          ))}
        </aside>

        <div className="min-w-0 space-y-4">
          <Card title="Explanation">
            <div className="mb-2 flex flex-wrap gap-2" role="tablist" aria-label="Level">
              {LEVELS.map((l) => (
                <button key={l} type="button" role="tab" aria-selected={level === l} className={`btn capitalize ${level === l ? 'btn-active' : ''}`} onClick={() => levelStore.set(l)}>{l}</button>
              ))}
            </div>
            <div className="prose-lab">{lesson.text[level].map((p) => <p key={p}>{p}</p>)}</div>
          </Card>
          <Card title="Mathematical formulation">
            {lesson.math.map((m) => <Tex key={m} block math={m} />)}
          </Card>
          <Card title="Interactive visualisation"><Lab key={lesson.id} /></Card>
          <div className="grid gap-4 md:grid-cols-2">
            <Card title="Practical experiment">
              <p className="mb-3 text-sm text-indigo-100">{lesson.experiment}</p>
              <Button disabled={done} onClick={() => completeExperiment(`lesson-${lesson.id}`)}>{done ? <><Check size={15} />Completed</> : 'Mark as completed'}</Button>
            </Card>
            <Card title="Real-world relevance"><p className="text-sm text-indigo-100">{lesson.relevance}</p></Card>
          </div>
          <Card title="Knowledge check"><Quiz key={lesson.id} id={lesson.id} questions={lesson.quiz} /></Card>
          <div className="flex justify-between gap-2">
            <Button disabled={index === 0} onClick={() => go(LESSONS[index - 1]!.id)}><ChevronLeft size={15} />Previous</Button>
            <Button disabled={index === LESSONS.length - 1} onClick={() => go(LESSONS[index + 1]!.id)}>Next<ChevronRight size={15} /></Button>
          </div>
        </div>
      </div>
    </>
  );
}
