import { useCallback, useEffect, useState } from 'react';
import { RotateCw, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, errorText } from '../lib/api';
import { getPref, setPref } from '../lib/prefs';
import { METHODS, type RequestLog } from '../lib/types';
import LogTable from './LogTable';
import FilterChips, { toggled } from './ui/FilterChips';
import PageHeader from './ui/PageHeader';
import Pager from './ui/Pager';
import { LoadError, LoadingRows, Notice } from './ui/states';
import Switch from './ui/Switch';

const OUTCOMES = ['2xx', '3xx', '4xx', '5xx'];
const LIVE_MS = 5000;

interface LogPage { logs: RequestLog[]; totalPages: number; totalLogs?: number }

const RequestLogs = () => {
  const { token } = useAuth();
  const [data, setData] = useState<LogPage | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const [live, setLive] = useState(() => getPref('pref_autoRefresh'));
  const [query, setQuery] = useState('');
  const [methods, setMethods] = useState<Set<string>>(new Set());
  const [outcomes, setOutcomes] = useState<Set<string>>(new Set());

  const load = useCallback(async () => {
    try {
      setData(await api<LogPage>(`/logs/paginated?page=${page}&limit=${limit}`, token));
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  }, [page, limit, token]);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    if (!live) return;
    const timer = setInterval(() => { if (!document.hidden) load(); }, LIVE_MS);
    return () => clearInterval(timer);
  }, [live, load]);

  const logs = data?.logs ?? [];
  const shown = logs.filter(log =>
    log.path.toLowerCase().includes(query.trim().toLowerCase())
    && (!methods.size || methods.has(log.method))
    && (!outcomes.size || outcomes.has(`${Math.floor(log.statusCode / 100)}xx`)));
  const filtering = query.trim() !== '' || methods.size > 0 || outcomes.size > 0;

  const setLiveMode = (on: boolean) => { setLive(on); setPref('pref_autoRefresh', on); };

  return (
    <>
      <PageHeader title="Request logs" action={
        <>
          <Switch checked={live} onChange={setLiveMode} label="Live" />
          <button type="button" className="btn btn-line" onClick={load}><RotateCw size={16} aria-hidden="true" /> Refresh</button>
        </>
      }>
        Every request your endpoints receive, newest first. The last 50 are kept for each endpoint.
      </PageHeader>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <div className="relative min-w-56 flex-1">
          <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
          <input className="field pl-9" value={query} onChange={e => setQuery(e.target.value)} placeholder="Filter this page by path" aria-label="Filter this page by path" />
        </div>
        <FilterChips label="Method" options={METHODS} selected={methods} onToggle={m => setMethods(toggled(methods, m))} />
        <FilterChips label="Status" options={OUTCOMES} selected={outcomes} onToggle={o => setOutcomes(toggled(outcomes, o))} />
      </div>

      {error && !data ? <LoadError message={error} onRetry={load} />
        : !data ? <LoadingRows rows={8} label="Loading request logs" />
          : !logs.length ? <Notice title="No requests yet">Call one of your endpoints and the request will show up here. Turn on Live to watch them arrive.</Notice>
            : !shown.length ? <Notice title="Nothing on this page matches" action={<button type="button" className="btn btn-line" onClick={() => { setQuery(''); setMethods(new Set()); setOutcomes(new Set()); }}>Clear filters</button>}>Filters apply to the {logs.length} requests on this page.</Notice>
              : <LogTable logs={shown} onReplayed={() => setTimeout(load, 400)} />}

      {data && logs.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2">Rows
              <select className="field h-9 w-auto px-2 text-sm" value={limit} onChange={e => { setPage(1); setLimit(Number(e.target.value)); }}>
                {[10, 20, 50].map(n => <option key={n}>{n}</option>)}
              </select>
            </label>
            {filtering ? <span>{shown.length} of {logs.length} on this page</span>
              : data.totalLogs !== undefined && <span>{data.totalLogs.toLocaleString()} in total</span>}
          </div>
          <Pager page={page} pages={data.totalPages} onChange={setPage} />
        </div>
      )}
    </>
  );
};

export default RequestLogs;
