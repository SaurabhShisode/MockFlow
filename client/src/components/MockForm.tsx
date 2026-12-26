import { useState, type FormEvent } from 'react';
import { ArrowRight, Dices } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api, errorText, mockPayload, mockUrl, pathProblem } from '../lib/api';
import { jsonProblem, pretty } from '../lib/json';
import { notify } from '../lib/prefs';
import { METHODS, type Method, type MockDraft } from '../lib/types';
import { editHref, hrefFor } from '../lib/useRoute';
import ApiPlayground from './ApiPlayground';
import ConnectPanel from './ConnectPanel';
import JsonEditor from './JsonEditor';
import MockTemplates from './MockTemplates';
import SampleData from './SampleData';
import SchemaBuilder from './SchemaBuilder';
import CopyButton from './ui/CopyButton';
import DeparturesBoard, { plannedRemark } from './ui/DeparturesBoard';
import PageHeader from './ui/PageHeader';
import { LoadError, LoadingRows, Notice } from './ui/states';

const BLANK: MockDraft = {
  path: '/mock/hello',
  method: 'GET',
  status: 200,
  response: '{\n  "message": "Hello, world!"\n}',
  delay: 0,
  isDynamic: false,
};

const COMMON_STATUSES = [200, 201, 204, 400, 401, 403, 404, 409, 422, 429, 500, 503];
const FAIL_STATUSES = [429, 500, 502, 503, 504];

interface MockFormProps {
  editId: string | null;
  initialDraft: MockDraft | null;
}

/** Finds the endpoint being edited, then hands over to the form. */
const MockForm = ({ editId, initialDraft }: MockFormProps) => {
  const { mocks, loading, error, refresh } = useWorkspace();
  if (!editId) return <Editor initial={initialDraft ?? BLANK} editId={null} />;

  const mock = mocks.find(m => m._id === editId);
  if (!mock) {
    return (
      <>
        <PageHeader title="Edit endpoint" />
        {loading ? <LoadingRows rows={4} label="Loading the endpoint" />
          : error ? <LoadError message={error} onRetry={refresh} />
            : <Notice title="This endpoint no longer exists" action={<a className="btn btn-line" href={hrefFor('mocks')}>All endpoints</a>}>It may have been deleted in another tab.</Notice>}
      </>
    );
  }
  return <Editor key={mock._id} initial={{ ...mock, response: pretty(mock.response), isDynamic: !!mock.isDynamic }} editId={editId} />;
};

const Editor = ({ initial, editId }: { initial: MockDraft; editId: string | null }) => {
  const { token } = useAuth();
  const { flaky, refresh } = useWorkspace();
  const [draft, setDraft] = useState<MockDraft>(initial);
  const [mode, setMode] = useState<'json' | 'builder'>('json');
  const [sampling, setSampling] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState<{ id: string; draft: MockDraft } | null>(null);
  const set = (patch: Partial<MockDraft>) => setDraft(prev => ({ ...prev, ...patch }));

  const badPath = pathProblem(draft.path);
  const badJson = jsonProblem(draft.response);
  const badStatus = !Number.isInteger(draft.status) || draft.status < 200 || draft.status > 599;
  const needsList = draft.isDynamic && !badJson && !Array.isArray(JSON.parse(draft.response));
  const failRate = draft.failRate ?? 0;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (badPath || badJson || badStatus || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const body = mockPayload(draft, { flaky });
      const { mockId } = editId
        ? await api<{ mockId: string }>(`/mocks/${editId}`, token, { method: 'PUT', body })
        : await api<{ mockId: string }>('/start-mock', token, { method: 'POST', body });
      await refresh();
      if (editId) {
        notify.success(`${draft.method} ${draft.path} saved`);
        window.location.hash = hrefFor('mocks');
      } else {
        setSaved({ id: mockId, draft });
        window.scrollTo(0, 0);
      }
    } catch (err) {
      setSaveError(errorText(err));
    } finally {
      setSaving(false);
    }
  };

  if (saved) return <Live {...saved} onAnother={() => { setSaved(null); setDraft(BLANK); }} />;

  return (
    <>
      <PageHeader title={editId ? 'Edit endpoint' : 'New endpoint'} />

      {!editId && <div className="mb-5"><MockTemplates onApply={setDraft} /></div>}

      <DeparturesBoard
        title={editId ? 'Now serving' : 'Next departure'}
        rows={[{ method: draft.method, path: draft.path, delay: draft.delay || 0, status: draft.status, remark: draft.isDynamic ? 'CRUD' : failRate > 0 ? `FAILS ${failRate}%` : plannedRemark(draft.delay, draft.status) }]}
      />

      <form onSubmit={save} noValidate className="mt-8 grid gap-x-10 gap-y-8 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <div className="space-y-6">
          <div className="grid grid-cols-[7.25rem_minmax(0,1fr)] gap-x-3">
            <label className="label" htmlFor="mock-method">Method</label>
            <label className="label" htmlFor="mock-path">Path</label>
            <select id="mock-method" className="field px-2.5" value={draft.method} onChange={e => set({ method: e.target.value as Method })} disabled={draft.isDynamic}>
              {METHODS.map(m => <option key={m}>{m}</option>)}
            </select>
            <input id="mock-path" className="field font-mono text-[0.9375rem]" value={draft.path} onChange={e => set({ path: e.target.value })} spellCheck={false} autoComplete="off" aria-invalid={!!badPath} aria-describedby="path-note" />
            <p id="path-note" className={`col-span-2 mt-1.5 text-sm ${badPath ? 'text-stop' : 'text-muted'}`}>{badPath ?? 'Use :name for a part that changes, like /users/:id.'}</p>
          </div>

          <div className="grid grid-cols-2 gap-x-3">
            <div>
              <label className="label" htmlFor="mock-status">Status code</label>
              <input id="mock-status" type="number" list="statuses" className="field no-spinner tabular-nums" min={200} max={599} value={Number.isNaN(draft.status) ? '' : draft.status} onChange={e => set({ status: e.target.valueAsNumber })} disabled={draft.isDynamic} aria-invalid={badStatus} aria-describedby="status-note" />
              <datalist id="statuses">{COMMON_STATUSES.map(s => <option key={s} value={s} />)}</datalist>
            </div>
            <div>
              <label className="label" htmlFor="mock-delay">Delay in ms</label>
              <input id="mock-delay" type="number" className="field no-spinner tabular-nums" min={0} step={100} value={draft.delay} onChange={e => set({ delay: Math.max(0, e.target.valueAsNumber || 0) })} disabled={draft.isDynamic} />
            </div>
            {badStatus && <p id="status-note" className="col-span-2 mt-1.5 text-sm text-stop">Use a status code from 200 to 599.</p>}
          </div>

          {flaky && (
            <fieldset>
              <legend className="label">Random failures</legend>
              <div className="flex items-center gap-3">
                <input type="range" aria-label="Failure rate" min={0} max={100} step={5} value={failRate} onChange={e => set({ failRate: Number(e.target.value), failStatus: draft.failStatus ?? 503 })} className="h-9 min-w-0 flex-1 cursor-pointer accent-[var(--stop)]" />
                <span className="w-12 text-right font-semibold tabular-nums">{failRate}%</span>
              </div>
              {failRate > 0 ? (
                <label className="mt-1 flex items-center justify-between gap-3 text-sm text-ink-2">Failed requests answer with
                  <select className="field h-9 w-24 px-2 text-sm" value={draft.failStatus ?? 503} onChange={e => set({ failStatus: Number(e.target.value) })}>
                    {FAIL_STATUSES.map(s => <option key={s}>{s}</option>)}
                  </select>
                </label>
              ) : <p className="hint">Raise this to check that your app retries.</p>}
            </fieldset>
          )}

          <label className="flex cursor-pointer items-start gap-3 border-t border-line pt-5">
            <input type="checkbox" className="mt-1 h-[18px] w-[18px] shrink-0 accent-[var(--rail)]" checked={draft.isDynamic} onChange={e => set({ isDynamic: e.target.checked })} />
            <span>
              <span className="block font-semibold">Work as a CRUD resource</span>
              <span className="block text-sm text-muted">Answers every method on this path and on /:id, and remembers changes until the server restarts. It picks its own status codes and adds no delay.</span>
            </span>
          </label>
        </div>

        <div className="min-w-0">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-semibold" htmlFor="mock-response">Response</label>
            <div className="flex flex-wrap items-center gap-1">
              <button type="button" className="btn btn-quiet min-h-9 text-sm" onClick={() => setSampling(true)}><Dices size={16} aria-hidden="true" /> Sample data</button>
              {mode === 'json' && <button type="button" className="btn btn-quiet min-h-9 text-sm" disabled={!!badJson} onClick={() => set({ response: pretty(JSON.parse(draft.response)) })}>Tidy up</button>}
              <div className="flex overflow-hidden rounded-[4px] border border-line" role="group" aria-label="Edit as">
                {(['json', 'builder'] as const).map(m => (
                  <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`h-9 px-3 text-sm font-medium focus-visible:-outline-offset-2 ${mode === m ? 'bg-ink text-ground' : 'bg-panel text-ink-2 hover:bg-well'}`}>{m === 'json' ? 'JSON' : 'Fields'}</button>
                ))}
              </div>
            </div>
          </div>
          {mode === 'json'
            ? <JsonEditor id="mock-response" value={draft.response} onChange={response => set({ response })} invalid={!!badJson} describedBy="response-note" />
            : <SchemaBuilder initialJson={draft.response} onJsonChange={response => set({ response })} />}
          <p id="response-note" className={`mt-2 min-h-6 text-sm ${badJson ? 'text-stop' : needsList ? 'text-caution' : 'text-muted'}`}>
            {badJson ? `That JSON won’t parse. ${badJson}` : needsList ? 'A CRUD resource starts from a list of records. This isn’t a list, so it will start empty.' : ''}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-line pt-5 lg:col-span-2">
          {saveError && <p role="alert" className="mr-auto text-stop">{saveError}</p>}
          {editId && <a className="btn btn-line h-11" href={hrefFor('mocks')}>Cancel</a>}
          <button type="submit" className="btn btn-sign h-11 px-6" disabled={saving || !!badPath || !!badJson || badStatus}>
            {saving ? 'Saving' : editId ? 'Save changes' : 'Create endpoint'}
          </button>
        </div>
      </form>

      {sampling && <SampleData onClose={() => setSampling(false)} onInsert={response => { set({ response }); setMode('json'); }} />}
    </>
  );
};

/** Shown in place of the form once a new endpoint is up. */
const Live = ({ id, draft, onAnother }: { id: string; draft: MockDraft; onAnother: () => void }) => {
  const url = mockUrl(draft.path);
  return (
    <div className="rise">
      <PageHeader title="Your endpoint is live" action={
        <>
          <a className="btn btn-line" href={editHref(id)}>Edit it</a>
          <button type="button" className="btn btn-line" onClick={onAnother}>Create another</button>
          <a className="btn btn-line" href={hrefFor('mocks')}>All endpoints <ArrowRight size={16} aria-hidden="true" /></a>
        </>
      } />
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[6px] bg-sign px-5 py-4 text-coal">
        <p className="min-w-0 font-mono text-lg break-all"><span className="font-semibold">{draft.method}</span> {url}</p>
        <CopyButton text={url} label="Copy URL" className="btn btn-coal" />
      </div>
      <section className="mt-10">
        <h2 className="section-title mb-3">Call it from your code</h2>
        <ConnectPanel path={draft.path} method={draft.method} response={JSON.parse(draft.response)} isDynamic={draft.isDynamic} />
      </section>
      <section className="mt-10">
        <h2 className="section-title mb-3">Try it now</h2>
        <ApiPlayground path={draft.path} method={draft.method} />
      </section>
    </div>
  );
};

export default MockForm;
