import { useCallback, useRef, useState } from 'react';

/** Returns a callback ref and the measured width of the element it is attached to. */
export function useElementWidth<T extends HTMLElement>(initial = 0): [(node: T | null) => void, number] {
  const [width, setWidth] = useState(initial);
  const observer = useRef<ResizeObserver | null>(null);
  const ref = useCallback((node: T | null) => {
    observer.current?.disconnect();
    if (!node) return;
    observer.current = new ResizeObserver(([entry]) => setWidth(Math.floor(entry!.contentRect.width)));
    observer.current.observe(node);
  }, []);
  return [ref, width];
}
