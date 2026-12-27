import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Orbit, Rocket } from 'lucide-react';
import { Button, Card, ProbabilityBars, Stat, ketString } from '../components/ui';
import { ParticleBackground } from '../components/ParticleBackground';
import { LazyBloch } from '../visualizations/LazyBloch';
import { applyGate, basisState, probabilities, type State } from '../quantum/state';
import { qubitBloch } from '../quantum/density';
import type { SingleGate } from '../quantum/gates';
import { ALGORITHMS, EXPERIMENTS } from '../features/catalog';
import { LESSONS, PATHS } from '../features/lessons/content';
import { TOPICS } from '../features/research';
import { resetProgress, useProgress } from '../features/progress';

const HIGHLIGHTS = ['error-correction', 'neutral-atoms', 'cryptography'];

function Meter({ label, value, total }: { label: string; value: number; total: number }) {
  return (
    <div>
      <div className="flex justify-between text-sm"><span>{label}</span><span className="font-mono text-cyan-200">{value}/{total}</span></div>
      <div className="mt-1 h-2 overflow-hidden rounded bg-white/5" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={total}>
        <div className="h-full rounded bg-gradient-to-r from-cyan-400 to-violet-500" style={{ width: `${(value / total) * 100}%` }} />
      </div>
    </div>
  );
}

export default function Home() {
  const progress = useProgress();
  const [state, setState] = useState<State>(() => applyGate(basisState(1), 'H', [0]));
  const visitedLessons = LESSONS.filter((l) => progress.visited.includes(`lesson-${l.id}`)).length;
  const mastered = LESSONS.filter((l) => {
    const q = progress.quizzes[l.id];
    return q && q.best === q.total;
  }).length;
  const algorithms = ALGORITHMS.filter((a) => progress.visited.includes(`algorithm-${a.id}`)).length;
  const next = LESSONS.find((l) => !progress.quizzes[l.id]) ?? LESSONS[0]!;

  return (
    <div className="space-y-6">
      <section className="glass relative overflow-hidden">
        <ParticleBackground />
        <div className="relative grid items-center gap-4 p-5 sm:p-8 lg:grid-cols-2">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <p className="text-xs font-semibold uppercase tracking-[0.35em] text-cyan-300">Explore · Experiment · Innovate</p>
            <h1 className="mt-3 text-4xl font-extrabold leading-tight text-white sm:text-5xl">
              Q-LAB <span className="bg-gradient-to-r from-cyan-300 via-blue-400 to-violet-400 bg-clip-text text-transparent">INFINITY</span>
            </h1>
            <p className="mt-4 max-w-lg leading-relaxed text-indigo-100">
              A quantum computing laboratory in your browser. Build circuits, watch states move on the Bloch sphere,
              step through real algorithms and check every number for yourself.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/simulator" className="btn btn-primary !min-h-12 !px-5"><Rocket size={18} />Launch quantum simulator</Link>
              <Link to={`/fundamentals/${next.id}`} className="btn !min-h-12 !px-5">Start learning <ArrowRight size={16} /></Link>
            </div>
          </motion.div>
          <div>
            <LazyBloch vector={qubitBloch(state, 0)} height={320} />
            <p className="text-center font-mono text-sm">|ψ⟩ = {ketString(state)}</p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              {(['H', 'X', 'Y', 'Z', 'S', 'T'] as SingleGate[]).map((g) => <Button key={g} onClick={() => setState(applyGate(state, g, [0]))}>{g}</Button>)}
              <Button onClick={() => setState(basisState(1))}>Reset</Button>
            </div>
            <div className="mx-auto mt-3 max-w-sm"><ProbabilityBars labels={['|0⟩', '|1⟩']} values={probabilities(state)} /></div>
          </div>
        </div>
      </section>

      <section aria-labelledby="experiments">
        <h2 id="experiments" className="mb-3 text-xl font-semibold text-white">Featured experiments</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {EXPERIMENTS.map((e) => (
            <Link key={e.to} to={e.to} className="glass block p-4 transition hover:-translate-y-0.5 hover:border-cyan-400/60">
              <p className="font-semibold text-white">{e.title}</p>
              <p className="mt-1 text-sm text-indigo-200">{e.note}</p>
            </Link>
          ))}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <Card title="Learning modules">
          <div className="grid gap-3 sm:grid-cols-3">
            {PATHS.map((p) => (
              <Link key={p.title} to={`/fundamentals/${p.lessons[0]}`} className="rounded-xl border border-indigo-400/20 p-3 hover:border-cyan-400/60">
                <p className="text-sm font-semibold text-white">{p.title}</p>
                <p className="mt-1 text-xs text-indigo-300">{p.blurb}</p>
                <p className="mt-2 text-xs text-cyan-300">{p.lessons.length} lessons</p>
              </Link>
            ))}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Link className="btn" to="/physics">Quantum physics</Link>
            <Link className="btn" to="/mathematics">Mathematics lab</Link>
            <Link className="btn" to="/circuits">Circuit builder</Link>
          </div>
        </Card>

        <Card title="Your progress" actions={<Button onClick={() => { if (window.confirm('Reset all learning progress on this device?')) resetProgress(); }}>Reset</Button>}>
          <div className="space-y-3">
            <Meter label="Lessons opened" value={visitedLessons} total={LESSONS.length} />
            <Meter label="Quizzes mastered" value={mastered} total={LESSONS.length} />
            <Meter label="Algorithms explored" value={algorithms} total={ALGORITHMS.length} />
            <Stat label="Hands-on actions recorded" value={progress.experiments.length} />
            <Link to={`/fundamentals/${next.id}`} className="block text-sm text-cyan-300 underline">Suggested next: {next.title}</Link>
          </div>
        </Card>
      </div>

      <section aria-labelledby="algorithms">
        <h2 id="algorithms" className="mb-3 text-xl font-semibold text-white">Featured algorithms</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {ALGORITHMS.map((a) => (
            <Link key={a.id} to={`/algorithms/${a.id}`} className="glass block p-4 hover:border-violet-400/70">
              <Orbit size={18} className="text-violet-300" aria-hidden="true" />
              <p className="mt-2 font-semibold text-white">{a.short}</p>
              <p className="mt-1 text-xs text-indigo-200">{a.summary}</p>
            </Link>
          ))}
        </div>
      </section>

      <Card title="Research highlights" actions={<Link to="/research" className="btn">Open research hub</Link>}>
        <div className="grid gap-3 md:grid-cols-3">
          {HIGHLIGHTS.map((id) => {
            const topic = TOPICS.find((t) => t.id === id)!;
            return (
              <Link key={id} to={`/research?topic=${id}`} className="rounded-xl border border-indigo-400/20 p-3 hover:border-cyan-400/60">
                <p className="font-semibold text-white">{topic.title}</p>
                <p className="mt-1 text-sm text-indigo-200">{topic.principle}</p>
              </Link>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
