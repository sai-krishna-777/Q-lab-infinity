import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';

const Home = lazy(() => import('./pages/Home'));
const Fundamentals = lazy(() => import('./pages/Fundamentals'));
const Simulator = lazy(() => import('./pages/Simulator'));
const Gates = lazy(() => import('./pages/Gates'));
const Circuits = lazy(() => import('./pages/Circuits'));
const Entanglement = lazy(() => import('./pages/Entanglement'));
const Measurement = lazy(() => import('./pages/Measurement'));
const Algorithms = lazy(() => import('./pages/Algorithms'));
const Physics = lazy(() => import('./pages/Physics'));
const Mathematics = lazy(() => import('./pages/Mathematics'));
const Research = lazy(() => import('./pages/Research'));
const Documentation = lazy(() => import('./pages/Documentation'));
const About = lazy(() => import('./pages/About'));

function Pages() {
  const { pathname } = useLocation();
  return (
    <Layout>
      <ErrorBoundary key={pathname.split('/')[1]}>
        <Suspense fallback={<p role="status" className="py-20 text-center text-indigo-300">Loading laboratory…</p>}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/fundamentals/:topic?" element={<Fundamentals />} />
            <Route path="/simulator" element={<Simulator />} />
            <Route path="/gates" element={<Gates />} />
            <Route path="/circuits" element={<Circuits />} />
            <Route path="/entanglement" element={<Entanglement />} />
            <Route path="/measurement" element={<Measurement />} />
            <Route path="/algorithms/:algorithm?" element={<Algorithms />} />
            <Route path="/physics/:topic?" element={<Physics />} />
            <Route path="/mathematics" element={<Mathematics />} />
            <Route path="/research" element={<Research />} />
            <Route path="/docs" element={<Documentation />} />
            <Route path="/about" element={<About />} />
            <Route path="*" element={<div className="glass p-8"><h1 className="text-xl font-semibold">Page not found</h1><Link to="/" className="btn mt-4">Back to the laboratory</Link></div>} />
          </Routes>
        </Suspense>
      </ErrorBoundary>
    </Layout>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Pages />
    </BrowserRouter>
  );
}
