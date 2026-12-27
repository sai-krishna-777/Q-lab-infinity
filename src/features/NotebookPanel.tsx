/** Research notebook: stored in the browser, with an optional copy in the backend's SQLite database. */
import { useState, type FormEvent } from 'react';
import { Download, Trash2, Upload } from 'lucide-react';
import { Button, Callout, Card, Select } from '../components/ui';
import { addExperiment, deleteExperiment, exportNotebook, useNotebook, type Experiment } from './notebook';
import { api, type RemoteExperiment } from '../services/api';
import { downloadJson, downloadText, toCsv } from '../services/files';

const CATEGORIES = ['general', 'simulator', 'circuit', 'entanglement', 'measurement', 'algorithm', 'physics'];

function Entry({ title, category, notes, data, date, children }: {
  title: string; category: string; notes: string; data: Record<string, unknown>; date: string; children: React.ReactNode;
}) {
  return (
    <li className="rounded-xl border border-indigo-400/20 p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="break-words font-semibold">{title}</p>
          <p className="text-xs text-indigo-400">{category} · {new Date(date).toLocaleString()}</p>
        </div>
        <div className="flex gap-2">{children}</div>
      </div>
      {notes && <p className="mt-2 whitespace-pre-wrap break-words text-sm text-indigo-100">{notes}</p>}
      {Object.keys(data).length > 0 && (
        <details className="mt-2 text-xs">
          <summary className="cursor-pointer py-1 text-cyan-300">Data</summary>
          <pre className="max-h-40 overflow-auto rounded bg-black/40 p-2">{JSON.stringify(data, null, 2)}</pre>
        </details>
      )}
    </li>
  );
}

export function NotebookPanel() {
  const entries = useNotebook();
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('general');
  const [notes, setNotes] = useState('');
  const [remote, setRemote] = useState<RemoteExperiment[] | null>(null);
  const [status, setStatus] = useState<{ tone: 'info' | 'warn' | 'success'; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    addExperiment({ title, category, notes });
    setTitle('');
    setNotes('');
  };

  const server = async (action: () => Promise<string>) => {
    setBusy(true);
    try {
      const text = await action();
      setRemote(await api.experiments.list());
      setStatus({ tone: 'success', text });
    } catch (error) {
      setStatus({ tone: 'warn', text: (error as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const upload = (e: Experiment) => server(async () => {
    await api.experiments.create({ title: e.title, category: e.category, notes: e.notes, data: { ...e.data, recordedAt: e.createdAt } });
    return `Copied “${e.title}” to the server.`;
  });

  return (
    <div className="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
      <Card title="New observation">
        <form onSubmit={submit} className="space-y-3">
          <label className="block"><span className="label">Title</span><input className="field" value={title} maxLength={200} required onChange={(e) => setTitle(e.target.value)} /></label>
          <Select label="Category" value={category} onChange={setCategory} options={CATEGORIES.map((c) => ({ value: c, label: c }))} />
          <label className="block"><span className="label">Hypothesis, method and observations</span><textarea className="field min-h-32" value={notes} maxLength={10000} onChange={(e) => setNotes(e.target.value)} /></label>
          <button type="submit" className="btn btn-primary">Add entry</button>
        </form>
        <p className="mt-3 text-xs text-indigo-400">The labs also have “Save to notebook” buttons that attach the measured data.</p>
      </Card>

      <div className="min-w-0 space-y-4">
        <Card title={`In this browser (${entries.length})`} actions={
          <>
            <Button disabled={!entries.length} onClick={() => exportNotebook('csv')}><Download size={15} />CSV</Button>
            <Button disabled={!entries.length} onClick={() => exportNotebook('json')}><Download size={15} />JSON</Button>
          </>
        }>
          {entries.length === 0 ? <p className="text-sm text-indigo-300">No entries yet.</p> : (
            <ul className="max-h-[32rem] space-y-2 overflow-y-auto">
              {entries.map((e) => (
                <Entry key={e.id} title={e.title} category={e.category} notes={e.notes} data={e.data} date={e.createdAt}>
                  <Button aria-label={`Copy ${e.title} to server`} disabled={busy} onClick={() => upload(e)}><Upload size={15} /></Button>
                  <Button aria-label={`Delete ${e.title}`} onClick={() => deleteExperiment(e.id)}><Trash2 size={15} /></Button>
                </Entry>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Server copy (SQLite)" actions={
          <>
            <Button disabled={busy} onClick={() => server(async () => 'Server entries loaded.')}>Load</Button>
            {remote && remote.length > 0 && (
              <>
                <Button onClick={() => downloadText('qlab-server.csv', toCsv(['id', 'created_at', 'title', 'category', 'notes', 'data_json'],
                  remote.map((r) => [r.id, r.created_at, r.title, r.category, r.notes, r.data])), 'text/csv')}>CSV</Button>
                <Button onClick={() => downloadJson('qlab-server.json', remote)}>JSON</Button>
              </>
            )}
          </>
        }>
          {status && <div className="mb-2" role="status"><Callout tone={status.tone}>{status.text}</Callout></div>}
          {remote && (remote.length === 0 ? <p className="text-sm text-indigo-300">The server has no entries for this browser.</p> : (
            <ul className="max-h-80 space-y-2 overflow-y-auto">
              {remote.map((r) => (
                <Entry key={r.id} title={r.title} category={r.category} notes={r.notes} data={r.data} date={r.created_at}>
                  <Button aria-label={`Delete ${r.title} from server`} disabled={busy} onClick={() => server(async () => { await api.experiments.remove(r.id); return 'Deleted from server.'; })}><Trash2 size={15} /></Button>
                </Entry>
              ))}
            </ul>
          ))}
          <p className="mt-2 text-xs text-indigo-400">Entries are separated by a random key kept in this browser; this is not an account system, so do not store confidential material on a shared deployment.</p>
        </Card>
      </div>
    </div>
  );
}
