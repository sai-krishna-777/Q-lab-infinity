/**
 * Interactive 3D Bloch sphere. The arrow is drawn directly from the Bloch vector
 * (⟨X⟩, ⟨Y⟩, ⟨Z⟩) computed by the simulator, so a mixed state appears inside the sphere.
 * Physics coordinates (x, y, z-up) map to three.js coordinates (x, z, −y).
 */
import { Component, useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import type { BlochVector } from '../quantum/density';

const toThree = (x: number, y: number, z: number) => new THREE.Vector3(x, z, -y);
const HOME = toThree(3.2, 1.7, 1.5);

function makeLine(points: THREE.Vector3[], color: string, opacity = 1, dashed = false): THREE.Line {
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const material = dashed
    ? new THREE.LineDashedMaterial({ color, transparent: true, opacity, dashSize: 0.06, gapSize: 0.04 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity });
  const line = new THREE.Line(geometry, material);
  if (dashed) line.computeLineDistances();
  return line;
}

function Lines({ build, deps }: { build: () => THREE.Line[]; deps: unknown[] }) {
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const lines = useMemo(build, deps);
  useEffect(() => () => lines.forEach((l) => {
    l.geometry.dispose();
    (l.material as THREE.Material).dispose();
  }), [lines]);
  return <>{lines.map((l) => <primitive key={l.uuid} object={l} />)}</>;
}

function Label({ text, position, color = '#dbe4ff', scale = 0.34 }: {
  text: string; position: THREE.Vector3; color?: string; scale?: number;
}) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    const ctx = canvas.getContext('2d')!;
    ctx.font = '600 68px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = color;
    ctx.fillText(text, 128, 64);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [text, color]);
  useEffect(() => () => texture.dispose(), [texture]);
  return (
    <sprite position={position} scale={[scale * 2, scale, 1]}>
      <spriteMaterial map={texture} transparent depthTest={false} />
    </sprite>
  );
}

const circle = (fn: (t: number) => THREE.Vector3, n = 72) =>
  Array.from({ length: n + 1 }, (_, i) => fn((i / n) * 2 * Math.PI));

function Frame() {
  return (
    <>
      <mesh>
        <sphereGeometry args={[1, 48, 32]} />
        <meshBasicMaterial color="#4f6bff" transparent opacity={0.08} depthWrite={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1, 64]} />
        <meshBasicMaterial color="#8b5cf6" transparent opacity={0.13} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      <Lines deps={[]} build={() => {
        const out: THREE.Line[] = [];
        for (const lat of [-60, -30, 30, 60]) {
          const t = (lat * Math.PI) / 180;
          out.push(makeLine(circle((p) => toThree(Math.cos(t) * Math.cos(p), Math.cos(t) * Math.sin(p), Math.sin(t))), '#6d7cff', 0.22));
        }
        for (let lon = 0; lon < 180; lon += 30) {
          const p = (lon * Math.PI) / 180;
          out.push(makeLine(circle((t) => toThree(Math.sin(t) * Math.cos(p), Math.sin(t) * Math.sin(p), Math.cos(t))), '#6d7cff', 0.22));
        }
        out.push(makeLine(circle((p) => toThree(Math.cos(p), Math.sin(p), 0)), '#a78bfa', 0.9));
        out.push(makeLine([toThree(-1.3, 0, 0), toThree(1.3, 0, 0)], '#fb7185', 0.8));
        out.push(makeLine([toThree(0, -1.3, 0), toThree(0, 1.3, 0)], '#4ade80', 0.8));
        out.push(makeLine([toThree(0, 0, -1.3), toThree(0, 0, 1.3)], '#38bdf8', 0.8));
        return out;
      }} />
      {[[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(([x, y, z]) => (
        <mesh key={`${x}${y}${z}`} position={toThree(x!, y!, z!)}>
          <sphereGeometry args={[0.027, 12, 12]} />
          <meshBasicMaterial color="#dbe4ff" />
        </mesh>
      ))}
      <Label text="|0⟩" position={toThree(0, 0, 1.17)} />
      <Label text="|1⟩" position={toThree(0, 0, -1.17)} />
      <Label text="|+⟩" position={toThree(1.14, 0, 0.11)} />
      <Label text="|−⟩" position={toThree(-1.14, 0, 0.11)} />
      <Label text="|+i⟩" position={toThree(0, 1.15, 0.11)} />
      <Label text="|−i⟩" position={toThree(0, -1.15, 0.11)} />
      <Label text="x" position={toThree(1.47, 0, 0)} color="#fb7185" />
      <Label text="y" position={toThree(0, 1.47, 0)} color="#4ade80" />
      <Label text="z" position={toThree(0, 0, 1.46)} color="#38bdf8" />
    </>
  );
}

function StateArrow({ vector }: { vector: BlochVector }) {
  const { x, y, z } = vector;
  const length = Math.hypot(x, y, z);
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => invalidate(), [x, y, z, invalidate]);

  if (length < 1e-4) {
    return (
      <mesh>
        <sphereGeometry args={[0.07, 20, 20]} />
        <meshBasicMaterial color="#22d3ee" />
      </mesh>
    );
  }
  const direction = toThree(x, y, z).normalize();
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
  const head = Math.min(0.14, length * 0.5);
  const tip = toThree(x, y, z);
  const theta = Math.acos(Math.max(-1, Math.min(1, z / length)));
  const phi = Math.atan2(y, x);
  const planar = Math.hypot(x, y);
  return (
    <>
      <group quaternion={quaternion}>
        <mesh position={[0, (length - head) / 2, 0]}>
          <cylinderGeometry args={[0.022, 0.022, Math.max(0.001, length - head), 12]} />
          <meshBasicMaterial color="#22d3ee" />
        </mesh>
        <mesh position={[0, length - head / 2, 0]}>
          <coneGeometry args={[0.065, head, 20]} />
          <meshBasicMaterial color="#67e8f9" />
        </mesh>
      </group>
      <mesh position={tip}>
        <sphereGeometry args={[0.04, 16, 16]} />
        <meshBasicMaterial color="#ffffff" />
      </mesh>
      {planar > 0.02 && (
        <Lines deps={[x, y, z]} build={() => {
          const lines = [
            makeLine([tip, toThree(x, y, 0)], '#22d3ee', 0.7, true),
            makeLine([toThree(0, 0, 0), toThree(x, y, 0)], '#22d3ee', 0.7, true),
          ];
          const phiEnd = phi < 0 ? phi + 2 * Math.PI : phi;
          lines.push(makeLine(Array.from({ length: 41 }, (_, i) => {
            const p = (i / 40) * phiEnd;
            return toThree(0.34 * Math.cos(p), 0.34 * Math.sin(p), 0);
          }), '#4ade80'));
          lines.push(makeLine(Array.from({ length: 41 }, (_, i) => {
            const t = (i / 40) * theta;
            return toThree(0.45 * Math.sin(t) * Math.cos(phi), 0.45 * Math.sin(t) * Math.sin(phi), 0.45 * Math.cos(t));
          }), '#facc15'));
          return lines;
        }} />
      )}
    </>
  );
}

function Controls({ register }: { register: (api: { zoom: (f: number) => void; reset: () => void }) => void }) {
  const { camera, gl, invalidate, size } = useThree();
  // Narrow canvases (phones) move the camera back so the side labels stay visible.
  const fit = useRef(1);
  fit.current = Math.max(1, 1.12 / (size.width / Math.max(1, size.height)));
  useEffect(() => {
    camera.position.setLength(HOME.length() * fit.current);
    camera.lookAt(0, 0, 0);
    invalidate();
  }, [camera, invalidate, size.width, size.height]);
  useEffect(() => {
    const controls = new OrbitControls(camera, gl.domElement);
    controls.enablePan = false;
    controls.minDistance = 2.2;
    controls.maxDistance = 8;
    controls.addEventListener('change', () => invalidate());
    register({
      zoom: (factor) => {
        const d = Math.max(controls.minDistance, Math.min(controls.maxDistance, camera.position.length() * factor));
        camera.position.setLength(d);
        controls.update();
        invalidate();
      },
      reset: () => {
        camera.position.copy(HOME).multiplyScalar(fit.current);
        controls.update();
        invalidate();
      },
    });
    controls.update();
    return () => controls.dispose();
  }, [camera, gl, invalidate, register]);
  return null;
}

/** Orthographic drawing used when WebGL is unavailable. */
function Flat({ vector }: { vector: BlochVector }) {
  const px = 100 + 80 * (vector.y - vector.x * 0.4);
  const py = 100 - 80 * (vector.z - vector.x * 0.28);
  return (
    <svg viewBox="0 0 200 200" className="mx-auto h-full max-w-full">
      <circle cx="100" cy="100" r="80" fill="rgb(79 107 255 / .08)" stroke="#6d7cff" />
      <ellipse cx="100" cy="100" rx="80" ry="24" fill="none" stroke="#a78bfa" strokeDasharray="4 3" />
      <text x="100" y="14" fill="#dbe4ff" fontSize="11" textAnchor="middle">|0⟩</text>
      <text x="100" y="196" fill="#dbe4ff" fontSize="11" textAnchor="middle">|1⟩</text>
      <line x1="100" y1="100" x2={px} y2={py} stroke="#22d3ee" strokeWidth="3" />
      <circle cx={px} cy={py} r="4" fill="#fff" />
    </svg>
  );
}

class Fallback extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

const webglAvailable = (() => {
  let cached: boolean | null = null;
  return () => {
    if (cached === null) {
      try {
        cached = !!document.createElement('canvas').getContext('webgl2');
      } catch {
        cached = false;
      }
    }
    return cached;
  };
})();

export default function BlochSphere({ vector, height = 360 }: { vector: BlochVector; height?: number }) {
  const controls = useRef<{ zoom: (f: number) => void; reset: () => void } | null>(null);
  const register = useRef((api: { zoom: (f: number) => void; reset: () => void }) => {
    controls.current = api;
  }).current;
  const { x, y, z } = vector;
  const length = Math.hypot(x, y, z);
  const flat = <Flat vector={vector} />;
  return (
    <figure className="m-0">
      <div style={{ height }} className="relative w-full"
        role="img" aria-label={`Bloch sphere. State vector x ${x.toFixed(2)}, y ${y.toFixed(2)}, z ${z.toFixed(2)}.`}>
        {webglAvailable() ? (
          <Fallback fallback={flat}>
            <Canvas frameloop="demand" dpr={[1, 2]} camera={{ position: HOME.toArray(), fov: 42 }} style={{ touchAction: 'none' }}>
              <Controls register={register} />
              <Frame />
              <StateArrow vector={vector} />
            </Canvas>
          </Fallback>
        ) : flat}
        <div className="absolute right-0 top-0 flex flex-col gap-1">
          <button type="button" className="btn !min-h-9 !px-2" aria-label="Zoom in" onClick={() => controls.current?.zoom(0.85)}><ZoomIn size={16} /></button>
          <button type="button" className="btn !min-h-9 !px-2" aria-label="Zoom out" onClick={() => controls.current?.zoom(1.18)}><ZoomOut size={16} /></button>
          <button type="button" className="btn !min-h-9 !px-2" aria-label="Reset view" onClick={() => controls.current?.reset()}><RotateCcw size={16} /></button>
        </div>
      </div>
      <figcaption className="mt-1 text-center font-mono text-xs text-indigo-300">
        ⟨X⟩={x.toFixed(3)} ⟨Y⟩={y.toFixed(3)} ⟨Z⟩={z.toFixed(3)} · |r|={length.toFixed(3)}
        {length < 0.999 && <span className="text-amber-300"> (mixed state)</span>}
      </figcaption>
    </figure>
  );
}
