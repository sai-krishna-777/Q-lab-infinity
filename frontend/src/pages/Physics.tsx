import { useEffect, type ComponentType } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader, Tabs } from '../components/ui';
import { markVisited } from '../features/progress';
import { SchrodingerModule, Tunnelling, Uncertainty, WaveParticle } from '../features/physics/waves';
import { Oscillator, ParticleInBox, PotentialWells, Superposition } from '../features/physics/bound';
import { DensityMatrices, Operators, Spin } from '../features/physics/states';

const MODULES: { id: string; label: string; summary: string; view: ComponentType }[] = [
  { id: 'wave-particle', label: 'Wave–particle duality', summary: 'Single particles arrive one at a time, yet build up an interference pattern.', view: WaveParticle },
  { id: 'schrodinger', label: 'Schrödinger equation', summary: 'Numerically evolve a wave packet in a potential of your choice.', view: SchrodingerModule },
  { id: 'box', label: 'Particle in a box', summary: 'The simplest model of quantised energy.', view: ParticleInBox },
  { id: 'oscillator', label: 'Harmonic oscillator', summary: 'Equally spaced levels that describe vibrations, light modes and more.', view: Oscillator },
  { id: 'wells', label: 'Potential wells', summary: 'Bound states of a well with finite walls.', view: PotentialWells },
  { id: 'tunnelling', label: 'Tunnelling', summary: 'Passing through a barrier that is classically forbidden.', view: Tunnelling },
  { id: 'superposition', label: 'Superposition', summary: 'Interference between energy states makes probability move.', view: Superposition },
  { id: 'operators', label: 'Operators', summary: 'Observables, eigenvalues, expectation values and commutators.', view: Operators },
  { id: 'spin', label: 'Spin systems', summary: 'The physical qubit: a spin-½ precessing in a field.', view: Spin },
  { id: 'uncertainty', label: 'Uncertainty principle', summary: 'A sharp position means a broad momentum, and the reverse.', view: Uncertainty },
  { id: 'density', label: 'Density matrices', summary: 'Describing mixtures, subsystems and noise.', view: DensityMatrices },
];

export default function Physics() {
  const { topic } = useParams();
  const navigate = useNavigate();
  const current = MODULES.find((m) => m.id === topic) ?? MODULES[0]!;
  const View = current.view;

  useEffect(() => markVisited(`physics-${current.id}`), [current.id]);

  return (
    <>
      <PageHeader kicker="Quantum physics" title={current.label}>{current.summary}</PageHeader>
      <Tabs label="Physics module" value={current.id} onChange={(id) => navigate(`/physics/${id}`)} tabs={MODULES} />
      <View key={current.id} />
    </>
  );
}
