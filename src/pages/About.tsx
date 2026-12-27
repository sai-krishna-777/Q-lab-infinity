import { useEffect } from 'react';
import { Card, PageHeader } from '../components/ui';
import { markVisited } from '../features/progress';

export default function About() {
  useEffect(() => markVisited('about'), []);
  return (
    <>
      <PageHeader kicker="About" title="About Q-LAB INFINITY">Explore. Experiment. Innovate.</PageHeader>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Purpose" className="prose-lab">
          <p>Q-LAB INFINITY brings quantum education, interactive simulation and lightweight experimentation into one place, for undergraduate students, educators, developers and curious researchers.</p>
          <p>Its rule is simple: a picture is only shown if a calculation produced it. Spheres, histograms and matrices come from the simulation engine.</p>
        </Card>
        <Card title="Built with" className="prose-lab">
          <ul>
            <li>React, TypeScript, Vite, Tailwind CSS, React Three Fiber, Framer Motion, Lucide, KaTeX.</li>
            <li>FastAPI, Pydantic, NumPy, SciPy, SQLite.</li>
            <li>Qiskit and Qiskit Aer.</li>
          </ul>
          <p>No paid service, account or API key is required.</p>
        </Card>
        <Card title="What it is not" className="prose-lab">
          <ul>
            <li>It does not connect to quantum hardware.</li>
            <li>It cannot break real cryptography.</li>
            <li>Its physics modules are teaching models, not research-grade solvers.</li>
          </ul>
        </Card>
        <Card title="Using it in a course or a demonstration" className="prose-lab">
          <p>Each section has its own address, so you can link students straight to a lesson such as <code>/fundamentals/entanglement</code> or an algorithm such as <code>/algorithms/grover</code>.</p>
          <p>Check results independently before relying on them for research; export circuits to Qiskit to do so.</p>
        </Card>
      </div>
    </>
  );
}
