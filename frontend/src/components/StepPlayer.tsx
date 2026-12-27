import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Pause, Play, SkipBack, SkipForward } from 'lucide-react';

export function StepPlayer({ count, index, onChange }: { count: number; index: number; onChange: (i: number) => void }) {
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    if (index >= count - 1) {
      setPlaying(false);
      return;
    }
    const timer = setTimeout(() => onChange(index + 1), 1100);
    return () => clearTimeout(timer);
  }, [playing, index, count, onChange]);

  const go = (i: number) => {
    setPlaying(false);
    onChange(Math.max(0, Math.min(count - 1, i)));
  };

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" className="btn !px-2.5" aria-label="First step" onClick={() => go(0)}><SkipBack size={16} /></button>
        <button type="button" className="btn !px-2.5" aria-label="Previous step" disabled={index === 0} onClick={() => go(index - 1)}><ChevronLeft size={16} /></button>
        <button type="button" className="btn btn-primary !px-3" aria-label={playing ? 'Pause' : 'Play'}
          onClick={() => {
            if (!playing && index >= count - 1) onChange(0);
            setPlaying(!playing);
          }}>
          {playing ? <Pause size={16} /> : <Play size={16} />}
        </button>
        <button type="button" className="btn !px-2.5" aria-label="Next step" disabled={index >= count - 1} onClick={() => go(index + 1)}><ChevronRight size={16} /></button>
        <button type="button" className="btn !px-2.5" aria-label="Last step" onClick={() => go(count - 1)}><SkipForward size={16} /></button>
        <span className="font-mono text-sm text-indigo-200" role="status">Step {index + 1} / {count}</span>
      </div>
      <input type="range" min={0} max={count - 1} value={index} aria-label="Step" onChange={(e) => go(Number(e.target.value))} />
    </div>
  );
}
