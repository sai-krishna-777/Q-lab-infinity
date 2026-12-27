/** Loads three.js only when a sphere is actually shown. Import this, not BlochSphere. */
import { lazy, Suspense } from 'react';
import type { BlochVector } from '../quantum/density';

const BlochSphere = lazy(() => import('./BlochSphere'));

export function LazyBloch(props: { vector: BlochVector; height?: number }) {
  return (
    <Suspense fallback={<div style={{ height: props.height ?? 360 }} className="grid place-items-center text-sm text-indigo-300">Loading 3D view…</div>}>
      <BlochSphere {...props} />
    </Suspense>
  );
}
