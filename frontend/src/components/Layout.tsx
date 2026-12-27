import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Activity, Atom, BookOpen, CircuitBoard, FlaskConical, House, Info, Link2, Menu, Orbit,
  Sigma, Sparkles, ToggleRight, Waves, X, type LucideIcon,
} from 'lucide-react';

interface Item {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV: { group: string; items: Item[] }[] = [
  { group: 'Start', items: [{ to: '/', label: 'Home', icon: House }] },
  { group: 'Learn', items: [
    { to: '/fundamentals', label: 'Quantum Fundamentals', icon: Atom },
    { to: '/physics', label: 'Quantum Physics', icon: Waves },
    { to: '/mathematics', label: 'Mathematics Laboratory', icon: Sigma },
  ] },
  { group: 'Laboratory', items: [
    { to: '/simulator', label: 'Quantum Simulator', icon: Orbit },
    { to: '/gates', label: 'Quantum Gates', icon: ToggleRight },
    { to: '/circuits', label: 'Quantum Circuits', icon: CircuitBoard },
    { to: '/entanglement', label: 'Entanglement Laboratory', icon: Link2 },
    { to: '/measurement', label: 'Measurement Laboratory', icon: Activity },
    { to: '/algorithms', label: 'Quantum Algorithms', icon: Sparkles },
  ] },
  { group: 'Explore', items: [
    { to: '/research', label: 'Research Hub', icon: FlaskConical },
    { to: '/docs', label: 'Documentation', icon: BookOpen },
    { to: '/about', label: 'About Q-LAB INFINITY', icon: Info },
  ] },
];

const BOTTOM: Item[] = [
  { to: '/', label: 'Home', icon: House },
  { to: '/fundamentals', label: 'Learn', icon: Atom },
  { to: '/circuits', label: 'Circuits', icon: CircuitBoard },
  { to: '/algorithms', label: 'Algorithms', icon: Sparkles },
];

function Brand() {
  return (
    <Link to="/" className="flex items-center gap-2">
      <img src="/favicon.svg" alt="" className="h-9 w-9" />
      <span className="text-sm font-bold tracking-[0.18em] text-white">
        Q-LAB <span className="bg-gradient-to-r from-cyan-300 to-violet-400 bg-clip-text text-transparent">INFINITY</span>
      </span>
    </Link>
  );
}

function NavList() {
  return (
    <nav aria-label="Main" className="space-y-4">
      {NAV.map((section) => (
        <div key={section.group}>
          <p className="mb-1 px-3 text-[0.65rem] uppercase tracking-[0.2em] text-indigo-400">{section.group}</p>
          {section.items.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}
              className={({ isActive }) => `flex min-h-10 items-center gap-3 rounded-lg px-3 text-sm transition ${
                isActive ? 'bg-gradient-to-r from-cyan-500/20 to-violet-500/20 text-white ring-1 ring-cyan-400/40' : 'text-indigo-200 hover:bg-white/5'}`}>
              <Icon size={17} aria-hidden="true" />{label}
            </NavLink>
          ))}
        </div>
      ))}
    </nav>
  );
}

export function Layout({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const section = pathname.split('/')[1] ?? '';

  useEffect(() => {
    setOpen(false);
    window.scrollTo(0, 0);
    const item = NAV.flatMap((s) => s.items).find((i) => i.to === `/${section}`);
    document.title = item && section ? `${item.label} · Q-LAB INFINITY` : 'Q-LAB INFINITY';
  }, [pathname, section]);

  useEffect(() => {
    if (!open) return;
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <div className="min-h-screen lg:pl-64">
      <a href="#content" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-50 focus:btn">Skip to content</a>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-64 overflow-y-auto border-r border-indigo-400/15 bg-void/90 p-3 lg:block">
        <div className="mb-5 px-2 pt-1"><Brand /></div>
        <NavList />
      </aside>

      <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-indigo-400/15 bg-void/90 px-4 backdrop-blur lg:hidden">
        <Brand />
        <button type="button" className="btn !px-2.5" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}>
          <Menu size={20} />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <button type="button" className="absolute inset-0 bg-black/70" aria-label="Close menu" onClick={() => setOpen(false)} />
          <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} transition={{ type: 'tween', duration: 0.2 }}
            className="absolute inset-y-0 right-0 w-[min(20rem,88vw)] overflow-y-auto bg-deep p-3">
            <div className="mb-3 flex justify-end">
              <button type="button" className="btn !px-2.5" aria-label="Close menu" onClick={() => setOpen(false)}><X size={20} /></button>
            </div>
            <NavList />
          </motion.div>
        </div>
      )}

      <motion.main id="content" key={section} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }} className="mx-auto max-w-7xl px-3 pb-24 pt-5 sm:px-6 lg:pb-10">
        {children}
      </motion.main>

      <nav aria-label="Quick" className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-indigo-400/20 bg-void/95 lg:hidden">
        {BOTTOM.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) =>
            `flex h-14 flex-col items-center justify-center gap-0.5 text-[0.68rem] ${isActive ? 'text-cyan-300' : 'text-indigo-300'}`}>
            <Icon size={19} aria-hidden="true" />{label}
          </NavLink>
        ))}
        <button type="button" onClick={() => setOpen(true)} className="flex h-14 flex-col items-center justify-center gap-0.5 text-[0.68rem] text-indigo-300">
          <Menu size={19} aria-hidden="true" />More
        </button>
      </nav>
    </div>
  );
}
