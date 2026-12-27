/** Decorative drifting particles for the hero. Purely visual; no physics is claimed. */
import { useEffect, useRef } from 'react';

export function ParticleBackground() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const dots = Array.from({ length: width < 600 ? 35 : 80 }, () => ({
      x: Math.random() * width, y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25, vy: (Math.random() - 0.5) * 0.25,
    }));
    let frame = 0;
    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const d of dots) {
        d.x = (d.x + d.vx + width) % width;
        d.y = (d.y + d.vy + height) % height;
        ctx.fillStyle = 'rgba(103,232,249,0.75)';
        ctx.beginPath();
        ctx.arc(d.x, d.y, 1.4, 0, 2 * Math.PI);
        ctx.fill();
      }
      for (let i = 0; i < dots.length; i++) {
        for (let j = i + 1; j < dots.length; j++) {
          const dist = Math.hypot(dots[i]!.x - dots[j]!.x, dots[i]!.y - dots[j]!.y);
          if (dist > 110) continue;
          ctx.strokeStyle = `rgba(139,92,246,${0.3 * (1 - dist / 110)})`;
          ctx.beginPath();
          ctx.moveTo(dots[i]!.x, dots[i]!.y);
          ctx.lineTo(dots[j]!.x, dots[j]!.y);
          ctx.stroke();
        }
      }
      if (!still) frame = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('resize', resize);
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />;
}
