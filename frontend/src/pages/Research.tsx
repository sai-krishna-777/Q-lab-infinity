import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ExternalLink } from 'lucide-react';
import { Card, PageHeader, Tabs } from '../components/ui';
import { OVERVIEW_REF, TOPICS, type Reference } from '../features/research';
import { NotebookPanel } from '../features/NotebookPanel';
import { markVisited } from '../features/progress';

type Tab = 'topics' | 'hardware' | 'notebook';

const RefLink = ({ reference }: { reference: Reference }) => (
  <a href={reference.url} target="_blank" rel="noopener noreferrer" className="inline text-cyan-300 underline [overflow-wrap:anywhere]">
    {reference.cite} <ExternalLink size={12} className="inline" aria-hidden="true" />
  </a>
);

export default function Research() {
  const [params, setParams] = useSearchParams();
  const requested = params.get('tab');
  const tab: Tab = requested === 'hardware' || requested === 'notebook' ? requested : 'topics';
  const focus = params.get('topic');

  useEffect(() => markVisited('research'), []);
  useEffect(() => {
    if (focus) document.getElementById(`topic-${focus}`)?.scrollIntoView({ block: 'start' });
  }, [focus]);

  return (
    <>
      <PageHeader kicker="Research hub" title="Explore the field">
        Short, original overviews with links to primary sources. For a broad view start with <RefLink reference={OVERVIEW_REF} />.
      </PageHeader>
      <Tabs<Tab> label="Research sections" value={tab} onChange={(t) => setParams(t === 'topics' ? {} : { tab: t })} tabs={[
        { id: 'topics', label: 'Research topics' }, { id: 'hardware', label: 'Hardware compared' }, { id: 'notebook', label: 'Research notebook' },
      ]} />

      {tab === 'topics' && (['Hardware', 'Protocols and theory', 'Applications'] as const).map((group) => (
        <section key={group} className="mb-6">
          <h2 className="mb-3 text-lg font-semibold text-white">{group}</h2>
          <div className="grid gap-4 lg:grid-cols-2">
            {TOPICS.filter((t) => t.group === group).map((t) => (
              <div key={t.id} id={`topic-${t.id}`} className="scroll-mt-20">
                <Card title={t.title} className="h-full">
                  <p className="text-sm leading-relaxed text-indigo-100">{t.principle}</p>
                  <p className="mt-2 text-sm"><strong className="text-emerald-300">Strengths: </strong>{t.strengths}</p>
                  <p className="mt-1 text-sm"><strong className="text-amber-300">Open challenges: </strong>{t.challenges}</p>
                  <p className="label mt-3">Sources</p>
                  <ul className="space-y-1 text-sm">{t.refs.map((r) => <li key={r.url}><RefLink reference={r} /></li>)}</ul>
                </Card>
              </div>
            ))}
          </div>
        </section>
      ))}

      {tab === 'hardware' && (
        <Card title="Quantum hardware architectures">
          <div className="scroll-x">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="text-indigo-300"><tr><th className="p-2">Platform</th><th className="p-2">How it works</th><th className="p-2">Strengths</th><th className="p-2">Challenges</th></tr></thead>
              <tbody>
                {TOPICS.filter((t) => t.group === 'Hardware').map((t) => (
                  <tr key={t.id} className="border-t border-white/10 align-top">
                    <th className="p-2 text-white">{t.title}</th><td className="p-2">{t.principle}</td><td className="p-2">{t.strengths}</td><td className="p-2">{t.challenges}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-indigo-400">Qualitative comparison only. Performance figures change quickly, so consult the sources and vendors’ current specifications.</p>
        </Card>
      )}

      {tab === 'notebook' && <NotebookPanel />}
    </>
  );
}
