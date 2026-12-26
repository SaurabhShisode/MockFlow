import { useEffect, useState } from 'react';
import { ArrowRight, Plus } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api } from '../lib/api';
import { count, timeAgo } from '../lib/format';
import type { RequestLog } from '../lib/types';
import { editHref, hrefFor } from '../lib/useRoute';
import DeparturesBoard, { type BoardRow } from './ui/DeparturesBoard';
import { MethodBadge, StatusLamp } from './ui/badges';
import PageHeader from './ui/PageHeader';
import { LoadError } from './ui/states';

const BOARD_ROWS = 6;

const Overview = () => {
  const { token } = useAuth();
  const { mocks, loading, error, refresh } = useWorkspace();
  const [logs, setLogs] = useState<RequestLog[] | null>(null);

  useEffect(() => {
    if (!token) return;
    api<{ logs: RequestLog[] }>('/logs/paginated?page=1&limit=6', token)
      .then(data => setLogs(data.logs))
      .catch(() => setLogs([]));
  }, [token]);

  if (error && !mocks.length) return <><PageHeader title="Overview" /><LoadError message={error} onRetry={refresh} /></>;

  const served = mocks.reduce((sum, m) => sum + (m.accessCount || 0), 0);
  const recent = [...mocks].sort((a, b) => b.lastAccessed.localeCompare(a.lastAccessed)).slice(0, BOARD_ROWS);
  const rows: (BoardRow | null)[] = Array.from({ length: mocks.length || loading ? BOARD_ROWS : 3 }, (_, i) => {
    const m = recent[i];
    return m ? { method: m.method, path: m.path, delay: m.delay, status: m.status, remark: String(m.accessCount || 0) } : null;
  });
  const empty = !loading && mocks.length === 0;

  return (
    <>
      <PageHeader title="Overview" action={!empty && <a className="btn btn-line" href={hrefFor('mocks')}>All endpoints <ArrowRight size={16} aria-hidden="true" /></a>}>
        {loading ? 'Fetching your endpoints. The server naps when idle, so the first load can take a minute.'
          : empty ? 'Your endpoints will show up on this board.'
            : `${count(mocks.length, 'endpoint')}, ${count(served, 'request')} served so far.`}
      </PageHeader>

      <DeparturesBoard title={empty ? 'No departures yet' : 'Recently used'} rows={rows} remarkLabel="Served" onRowClick={i => { if (recent[i]) window.location.hash = editHref(recent[i]._id); }}>
        {empty && (
          <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#313c46] pt-5">
            <p className="max-w-[52ch] text-chalk-2">Start with a template, your own JSON, or an OpenAPI file. The route is live as soon as you save it.</p>
            <div className="flex flex-wrap gap-2">
              <a className="btn border border-[#4a5762] text-chalk hover:border-chalk" href={hrefFor('mocks')}>Import a file</a>
              <a className="btn btn-sign" href={hrefFor('create')}><Plus size={16} aria-hidden="true" /> Create an endpoint</a>
            </div>
          </div>
        )}
      </DeparturesBoard>

      {!empty && (
        <section className="mt-10">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-title">Latest requests</h2>
            <a href={hrefFor('logs')} className="text-sm font-semibold text-rail hover:underline">Open request logs</a>
          </div>
          {logs === null ? (
            <div className="h-40 animate-pulse rounded-[6px] bg-well" role="status"><span className="sr-only">Loading requests</span></div>
          ) : logs.length === 0 ? (
            <p className="border-y border-line py-6 text-ink-2">Nothing has called your endpoints yet. Copy a URL from the Endpoints page and open it to see the first request land here.</p>
          ) : (
            <ul className="divide-y divide-line border-y border-line">
              {logs.map(log => (
                <li key={log._id} className="flex flex-wrap items-center gap-x-4 gap-y-1 py-3">
                  <MethodBadge method={log.method} />
                  <span className="min-w-0 flex-1 truncate font-mono text-sm">{log.path}</span>
                  <StatusLamp status={log.statusCode} className="text-sm" />
                  <span className="w-full pl-[5.25rem] text-sm text-muted sm:w-28 sm:pl-0 sm:text-right">{timeAgo(log.timestamp)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </>
  );
};

export default Overview;
