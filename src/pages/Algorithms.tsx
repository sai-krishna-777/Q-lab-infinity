import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader, Tabs } from '../components/ui';
import { markVisited } from '../features/progress';
import GroverDemo from '../features/algorithms/GroverDemo';
import ShorDemo from '../features/algorithms/ShorDemo';
import TeleportDemo from '../features/algorithms/TeleportDemo';
import DeutschJozsaDemo from '../features/algorithms/DeutschJozsaDemo';
import QftDemo from '../features/algorithms/QftDemo';
import { ALGORITHMS, type AlgorithmId } from '../features/catalog';

const DEMOS: Record<AlgorithmId, () => React.JSX.Element> = {
  grover: GroverDemo, shor: ShorDemo, teleportation: TeleportDemo, 'deutsch-jozsa': DeutschJozsaDemo, qft: QftDemo,
};

export default function Algorithms() {
  const { algorithm } = useParams();
  const navigate = useNavigate();
  const current = ALGORITHMS.find((a) => a.id === algorithm) ?? ALGORITHMS[0]!;
  const Demo = DEMOS[current.id];

  useEffect(() => markVisited(`algorithm-${current.id}`), [current.id]);

  return (
    <>
      <PageHeader kicker="Algorithm observatory" title={current.title}>{current.summary}</PageHeader>
      <Tabs label="Algorithm" value={current.id} onChange={(id) => navigate(`/algorithms/${id}`)}
        tabs={ALGORITHMS.map((a) => ({ id: a.id, label: a.short }))} />
      <Demo key={current.id} />
    </>
  );
}
