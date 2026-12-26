import { useEffect, useState, type KeyboardEvent } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api, errorText } from '../lib/api';
import { timeAgo } from '../lib/format';
import type { RequestLog } from '../lib/types';
import { hrefFor } from '../lib/useRoute';
import { MethodBadge } from './ui/badges';
import PageHeader from './ui/PageHeader';
import { LoadError, LoadingRows, Notice } from './ui/states';

const SAMPLE = 50;
const TOP = 8;

const median = (values: number[]) => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = sorted.length >> 1;
  return Math.round(sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2);
};

const sampled = (n: number) => (n === 1 ? 'latest request' : `last ${n} requests`);

const MockDashboard = () => {
  const { token } = useAuth();
  const { mocks, loading, error: mocksError, refresh } = useWorkspace();
  const [logs, setLogs] = useState<RequestLog[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLogs((await api<{ logs: RequestLog[] }>(`/logs/paginated?page=1&limit=${SAMPLE}`, token)).logs);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  };
  useEffect(() => { load(); }, [token]);

  const header = <PageHeader title="Analytics">How much your endpoints are used, and how the latest requests went.</PageHeader>;
  const problem = error ?? (mocks.length ? null : mocksError);
  if (problem) return <>{header}<LoadError message={problem} onRetry={() => { refresh(); load(); }} /></>;
  if (loading || !logs) return <>{header}<LoadingRows rows={6} label="Loading analytics" /></>;

  const served = mocks.reduce((sum, m) => sum + (m.accessCount || 0), 0);
  if (!served && !logs.length) {
    return <>{header}<Notice title="Nothing to measure yet" action={!mocks.length && <a className="btn btn-sign" href={hrefFor('create')}><Plus size={16} aria-hidden="true" /> Create an endpoint</a>}>Numbers show up here once your endpoints start getting requests.</Notice></>;
  }

  const failed = logs.filter(l => l.statusCode >= 400).length;
  const busiest = [...mocks].filter(m => m.accessCount > 0).sort((a, b) => b.accessCount - a.accessCount).slice(0, TOP);
  const peak = busiest[0]?.accessCount || 1;

  return (
    <>
      {header}
      <dl className="mb-12 grid gap-x-10 gap-y-6 sm:grid-cols-3">
        <Stat label="Requests served in total" value={served.toLocaleString()} />
        <Stat label={`Failed, of the ${sampled(logs.length)}`} value={`${logs.length ? Math.round((failed / logs.length) * 100) : 0}%`} />
        <Stat label={`Median reply time, ${sampled(logs.length)}`} value={`${median(logs.map(l => l.responseTime ?? 0)).toLocaleString()} ms`} />
      </dl>

      {logs.length > 0 && <RecentRequests logs={[...logs].reverse()} />}

      {busiest.length > 0 && (
        <section className="mt-12">
          <h2 className="section-title">Busiest endpoints</h2>
          <p className="hint mb-4">Requests served since each one was created</p>
          <ol className="space-y-3">
            {busiest.map(m => (
              <li key={m._id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-1.5 md:grid-cols-[auto_minmax(0,16rem)_minmax(0,1fr)]">
                <MethodBadge method={m.method} />
                <span className="truncate font-mono text-sm" title={m.path}>{m.path}</span>
                <span className="col-span-2 flex items-center gap-3 md:col-span-1">
                  <span className="h-5 rounded-r-[4px] bg-bar" style={{ width: `calc((100% - 4rem) * ${m.accessCount / peak})`, minWidth: 2 }} aria-hidden="true" />
                  <span className="text-sm font-semibold tabular-nums">{m.accessCount.toLocaleString()}</span>
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
};

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="flex flex-col-reverse justify-end border-t-[5px] border-ink pt-3">
    <dt className="text-ink-2">{label}</dt>
    <dd className="font-sign text-5xl leading-none font-extrabold">{value}</dd>
  </div>
);

/** One column per request, oldest on the left. Point at a column, or use the arrow keys, to read it. */
const RecentRequests = ({ logs }: { logs: RequestLog[] }) => {
  const [at, setAt] = useState<number | null>(null);
  const top = Math.max(...logs.map(l => l.responseTime ?? 0), 1);
  const active = at === null ? null : logs[at];

  const onKeyDown = (e: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!step) return;
    e.preventDefault();
    setAt(prev => Math.min(logs.length - 1, Math.max(0, (prev ?? (step > 0 ? -1 : logs.length)) + step)));
  };

  return (
    <section>
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
        <div>
          <h2 className="section-title">Reply times</h2>
          <p className="hint">The {sampled(logs.length)}, newest on the right</p>
        </div>
        <ul className="flex gap-4 text-sm text-ink-2">
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[2px] bg-bar" aria-hidden="true" />Answered</li>
          <li className="flex items-center gap-2"><span className="h-3 w-3 rounded-[2px] bg-bar-bad" aria-hidden="true" />Failed (4xx or 5xx)</li>
        </ul>
      </div>

      <p className="mt-4 flex min-h-7 flex-wrap items-center gap-x-3 text-sm" aria-live="polite">
        {active ? (
          <>
            <strong className="tabular-nums">{active.responseTime ?? 0} ms</strong>
            <span>{active.statusCode}</span>
            <span className="min-w-0 truncate font-mono">{active.method} {active.path}</span>
            <span className="text-muted">{timeAgo(active.timestamp)}</span>
          </>
        ) : <span className="text-muted">Point at a column to see its request.</span>}
      </p>

      <div className="mt-1 grid grid-cols-[auto_minmax(0,1fr)] gap-x-3">
        <div className="flex h-44 flex-col justify-between text-right text-sm leading-none text-muted tabular-nums"><span>{top.toLocaleString()} ms</span><span>0</span></div>
        <div
          tabIndex={0}
          role="group"
          aria-label={`Reply times of the ${sampled(logs.length)}. Slowest ${top} ms. Use the left and right arrow keys to read each one.`}
          onKeyDown={onKeyDown}
          onPointerLeave={() => setAt(null)}
          className="flex h-44 border-t border-b border-line border-b-muted"
        >
          {logs.map((log, i) => (
            <span key={log._id} onPointerEnter={() => setAt(i)} className={`flex h-full max-w-9 flex-1 items-end px-px ${at === i ? 'bg-well' : ''}`}>
              <span className={`w-full rounded-t-[3px] ${log.statusCode >= 400 ? 'bg-bar-bad' : 'bg-bar'}`} style={{ height: `max(3px, ${((log.responseTime ?? 0) / top) * 100}%)` }} />
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};

export default MockDashboard;
