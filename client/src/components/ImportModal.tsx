import { useRef, useState, type DragEvent } from 'react';
import { FileUp } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api, ApiError, errorText, mockPayload, pathProblem } from '../lib/api';
import { count } from '../lib/format';
import { parseImport, type ImportResult } from '../lib/importSpec';
import { notify } from '../lib/prefs';
import { MethodBadge } from './ui/badges';
import Modal from './ui/Modal';

interface Failure { name: string; reason: string }

/** Reads an OpenAPI, Swagger or MockFlow file and creates the routes the user picks. */
const ImportModal = ({ onClose }: { onClose: () => void }) => {
  const { token } = useAuth();
  const { mocks, flaky, refresh } = useWorkspace();
  const fileInput = useRef<HTMLInputElement>(null);
  const [spec, setSpec] = useState<ImportResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [prefix, setPrefix] = useState('');
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [done, setDone] = useState<number | null>(null);
  const [failures, setFailures] = useState<Failure[]>([]);
  const [dragging, setDragging] = useState(false);

  const cleanPrefix = prefix.trim().replace(/\/+$/, '');
  const taken = new Set(mocks.map(m => `${m.method} ${m.path}`));
  const routes = (spec?.routes ?? []).map((route, i) => {
    const path = cleanPrefix + route.path;
    const problem = pathProblem(path) ?? (taken.has(`${route.method} ${path}`) ? 'You already have this endpoint.' : null);
    return { ...route, path, problem, picked: picked.has(i) && !problem };
  });
  const chosen = routes.filter(r => r.picked);
  const busy = done !== null;

  const read = async (file?: File) => {
    if (!file) return;
    setError(null);
    setFailures([]);
    try {
      const result = await parseImport(await file.text());
      if (!result.routes.length) throw new Error('This file has no operations MockFlow can create.');
      setSpec(result);
      setPrefix(result.prefix);
      setPicked(new Set(result.routes.keys()));
    } catch (err) {
      setSpec(null);
      setError(errorText(err));
    }
  };

  const drop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    read(e.dataTransfer.files[0]);
  };

  const create = async () => {
    const failed: Failure[] = [];
    setFailures([]);
    for (const [i, route] of chosen.entries()) {
      setDone(i);
      try {
        await api('/start-mock', token, { method: 'POST', body: mockPayload(route, { flaky }) });
      } catch (err) {
        failed.push({ name: `${route.method} ${route.path}`, reason: errorText(err) });
        // The rest would fail the same way.
        if (err instanceof ApiError && (err.status === 0 || err.status === 401)) break;
      }
    }
    setDone(null);
    await refresh();
    const made = chosen.length - failed.length;
    if (!failed.length) {
      notify.success(`${count(made, 'endpoint')} created`);
      onClose();
    } else setFailures(failed);
  };

  const toggle = (i: number) => setPicked(prev => {
    const next = new Set(prev);
    if (!next.delete(i)) next.add(i);
    return next;
  });

  return (
    <Modal
      title="Import endpoints"
      onClose={onClose}
      width="max-w-3xl"
      footer={spec && (
        <>
          <button type="button" className="btn btn-quiet mr-auto" onClick={() => fileInput.current?.click()} disabled={busy}>Choose another file</button>
          <button type="button" className="btn btn-sign" onClick={create} disabled={busy || !chosen.length}>
            {busy ? `Creating ${done + 1} of ${chosen.length}` : `Create ${count(chosen.length, 'endpoint')}`}
          </button>
        </>
      )}
    >
      <input ref={fileInput} type="file" accept=".json,.yaml,.yml" className="hidden" onChange={e => { read(e.target.files?.[0]); e.target.value = ''; }} />

      {error && <p role="alert" className="mb-4 rounded-[4px] bg-stop-soft px-4 py-3 text-stop">{error}</p>}

      {!spec ? (
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          onDragOver={e => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={`flex w-full flex-col items-center rounded-[6px] border-2 border-dashed px-6 py-14 text-center ${dragging ? 'border-rail bg-rail-soft' : 'border-line hover:border-muted'}`}
        >
          <FileUp size={30} className="text-muted" aria-hidden="true" />
          <span className="mt-3 text-lg font-semibold">Choose a file or drop it here</span>
          <span className="mt-1 max-w-[46ch] text-ink-2">OpenAPI 3 or Swagger 2 in JSON or YAML, or a file you exported from MockFlow. It is read in your browser.</span>
        </button>
      ) : (
        <>
          {failures.length > 0 && (
            <div role="alert" className="mb-5 rounded-[4px] bg-stop-soft px-4 py-3">
              <p className="font-semibold text-stop">{count(failures.length, 'endpoint')} couldn’t be created</p>
              <ul className="mt-1 text-sm text-ink-2">{failures.map(f => <li key={f.name}><span className="font-mono">{f.name}</span>: {f.reason}</li>)}</ul>
            </div>
          )}

          <div className="mb-5 grid gap-4 sm:grid-cols-2">
            <div>
              <p className="label">From</p>
              <p className="flex h-11 items-center">{spec.title}, {count(routes.length, 'route')}</p>
            </div>
            <div>
              <label className="label" htmlFor="import-prefix">Add this before every path</label>
              <input id="import-prefix" className="field font-mono text-sm" value={prefix} onChange={e => setPrefix(e.target.value)} placeholder="/my-app" spellCheck={false} disabled={busy} />
            </div>
          </div>

          <div className="mb-2 flex items-center justify-between text-sm">
            <span className="text-muted" aria-live="polite">{chosen.length} of {routes.length} selected</span>
            <button type="button" className="font-semibold text-rail hover:underline" disabled={busy} onClick={() => setPicked(chosen.length ? new Set() : new Set(routes.keys()))}>{chosen.length ? 'Clear all' : 'Select all'}</button>
          </div>
          <ul className="divide-y divide-line border-y border-line">
            {routes.map((r, i) => (
              <li key={`${r.method} ${r.path} ${i}`}>
                <label className={`flex items-center gap-3 py-2.5 ${r.problem ? 'text-muted' : 'cursor-pointer'}`}>
                  <input type="checkbox" className="h-[18px] w-[18px] accent-[var(--rail)]" checked={r.picked} disabled={!!r.problem || busy} onChange={() => toggle(i)} />
                  <MethodBadge method={r.method} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-mono text-sm">{r.path}</span>
                    {r.problem && <span className="block text-sm text-stop">{r.problem}</span>}
                  </span>
                  <span className="text-sm text-muted tabular-nums">{r.status}</span>
                </label>
              </li>
            ))}
          </ul>
          {spec.skipped.length > 0 && <p className="mt-3 text-sm text-muted">Left out: {spec.skipped.join('; ')}.</p>}
        </>
      )}
    </Modal>
  );
};

export default ImportModal;
