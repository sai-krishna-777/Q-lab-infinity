import { useEffect, useRef } from 'react';

/** Calls `frame(dtSeconds)` once per animation frame while `running` is true. */
export function useAnimationFrame(frame: (dt: number) => void, running: boolean): void {
  const callback = useRef(frame);
  callback.current = frame;
  useEffect(() => {
    if (!running) return;
    let last = performance.now();
    let id = requestAnimationFrame(function loop(now) {
      callback.current(Math.min(0.05, (now - last) / 1000));
      last = now;
      id = requestAnimationFrame(loop);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);
}
