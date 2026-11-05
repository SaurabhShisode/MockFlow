import { useState, useEffect, useMemo } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';
import { Search, BarChart3, AlertTriangle, GitBranch } from 'lucide-react';

interface LogEntry {
  _id: string;
  timestamp: string;
  method: string;
  path: string;
  statusCode: number;
  responseTime?: number;
  clientIP?: string;
  requestBody?: any;
  responseBody?: any;
  headers?: any;
}

const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const;
const STATUS_FILTERS = [
  { label: '2xx', min: 200, max: 299, color: 'bg-green-100 text-green-800 border-green-200' },
  { label: '4xx', min: 400, max: 499, color: 'bg-amber-100 text-amber-800 border-amber-200' },
  { label: '5xx', min: 500, max: 599, color: 'bg-red-100 text-red-800 border-red-200' },
] as const;

const methodColor = (m: string) => {
  switch (m) {
    case 'GET': return 'bg-green-100 text-green-800 border-green-200';
    case 'POST': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'PUT': return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'DELETE': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-violet-100 text-violet-800 border-violet-200';
  }
};

const SidebarRequestLogs = () => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalLogs, setTotalLogs] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeMethodFilters, setActiveMethodFilters] = useState<Set<string>>(new Set());
  const [activeStatusFilters, setActiveStatusFilters] = useState<Set<string>>(new Set());

  const { token, user } = useAuth();

  const fetchLogs = async () => {
    if (!user || !token) {
      setLogs([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(
        `https://mockflow-backend.onrender.com/logs/paginated?page=${page}&limit=${limit}`,
        {
          headers: { Authorization: `Bearer ${token}` }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setLogs(data.logs);
        setTotalPages(data.totalPages);
        setTotalLogs(data.totalLogs || data.logs.length);
      } else {
        toast.error('Failed to fetch logs');
      }
    } catch (error) {
      toast.error('Error fetching logs');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
  }, [page, limit, token, user]);

  const formatTimestamp = (ts: string) => new Date(ts).toLocaleString();

  const [openDetails, setOpenDetails] = useState<string | null>(null);

  const toggleDetails = (id: string) => {
    setOpenDetails(openDetails === id ? null : id);
  };

  const toggleMethodFilter = (method: string) => {
    setActiveMethodFilters(prev => {
      const next = new Set(prev);
      if (next.has(method)) next.delete(method);
      else next.add(method);
      return next;
    });
  };

  const toggleStatusFilter = (label: string) => {
    setActiveStatusFilters(prev => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  };

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const matchesSearch = searchQuery === '' || log.path.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesMethod = activeMethodFilters.size === 0 || activeMethodFilters.has(log.method);
      const matchesStatus = activeStatusFilters.size === 0 || STATUS_FILTERS.some(sf =>
        activeStatusFilters.has(sf.label) && log.statusCode >= sf.min && log.statusCode <= sf.max
      );
      return matchesSearch && matchesMethod && matchesStatus;
    });
  }, [logs, searchQuery, activeMethodFilters, activeStatusFilters]);

  const stats = useMemo(() => {
    const uniquePaths = new Set(logs.map(l => l.path)).size;
    const errorCount = logs.filter(l => l.statusCode >= 400).length;
    return { uniquePaths, errorCount };
  }, [logs]);

  if (!user) {
    return (
      <div className="text-center py-10 text-slate-500 font-sans">
        Sign in to see your mock request logs.
      </div>
    );
  }

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading request logs" className="space-y-4">
        <span className="sr-only">Loading request logs…</span>
        <div className="flex flex-wrap gap-3">{[0, 1, 2].map(i => <div key={i} className="flex h-11 w-36 animate-pulse items-center gap-2 rounded-lg border border-slate-200 bg-white px-3"><div className="h-4 w-4 rounded bg-slate-100"/><div className="h-3 w-16 rounded bg-slate-200"/></div>)}</div>
        <div className="flex flex-col gap-3 md:flex-row"><div className="h-10 flex-1 animate-pulse rounded-md border border-slate-200 bg-white"/><div className="flex gap-2">{[0, 1, 2, 3, 4].map(i => <div key={i} className="h-9 w-12 animate-pulse rounded-md bg-slate-100"/>)}</div></div>
        {[0, 1, 2, 3].map(i => <div key={i} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><div className="h-6 w-14 animate-pulse rounded bg-indigo-50"/><div className="h-4 w-10 animate-pulse rounded bg-emerald-50"/><div className="h-3 w-12 animate-pulse rounded bg-slate-100"/></div><div className="mt-3 h-4 w-64 max-w-full animate-pulse rounded bg-slate-200"/><div className="mt-2 h-3 w-36 animate-pulse rounded bg-slate-100"/></div>)}
      </section>
    );
  }

  return (
    <div className="space-y-4 font-sans">

      <div className="flex flex-wrap gap-3 mb-2">
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm flex items-center gap-2 px-3 py-1.5 rounded-full">
          <BarChart3 className="w-3.5 h-3.5 text-indigo-700" />
          <span className="text-indigo-700 font-bold text-xs">{totalLogs}</span>
          <span className="text-slate-500 text-[10px]">total logs</span>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm flex items-center gap-2 px-3 py-1.5 rounded-full">
          <GitBranch className="w-3.5 h-3.5 text-indigo-700" />
          <span className="text-indigo-700 font-bold text-xs">{stats.uniquePaths}</span>
          <span className="text-slate-500 text-[10px]">unique paths</span>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white shadow-sm flex items-center gap-2 px-3 py-1.5 rounded-full">
          <AlertTriangle className="w-3.5 h-3.5 text-rose-700" />
          <span className="text-rose-700 font-bold text-xs">{stats.errorCount}</span>
          <span className="text-slate-500 text-[10px]">errors (this page)</span>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-3 mb-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            placeholder="Search by path..."
            className="w-full pl-9 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-800 placeholder:text-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {METHODS.map(m => (
            <button
              key={m}
              onClick={() => toggleMethodFilter(m)}
              className={`px-2 py-1 rounded-md text-xs font-mono font-medium border transition-all cursor-pointer ${activeMethodFilters.has(m)
                  ? methodColor(m)
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
            >
              {m}
            </button>
          ))}

          <div className="w-px bg-slate-50 mx-1" />

          {STATUS_FILTERS.map(sf => (
            <button
              key={sf.label}
              onClick={() => toggleStatusFilter(sf.label)}
              className={`px-2 py-1 rounded-md text-xs font-mono font-medium border transition-all cursor-pointer ${activeStatusFilters.has(sf.label)
                  ? sf.color
                  : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-50'
                }`}
            >
              {sf.label}
            </button>
          ))}
        </div>
      </div>

      <div className="flex justify-between items-center">
        <select
          value={limit}
          onChange={e => {
            setPage(1);
            setLimit(Number(e.target.value));
          }}
          className="bg-slate-100 text-slate-800 text-sm px-2 py-1 rounded cursor-pointer"
        >
          <option value={10}>10 per page</option>
          <option value={20}>20 per page</option>
          <option value={50}>50 per page</option>
        </select>

        {(searchQuery || activeMethodFilters.size > 0 || activeStatusFilters.size > 0) && (
          <span className="text-slate-500 text-xs">
            Showing {filteredLogs.length} of {logs.length} logs
          </span>
        )}
      </div>

      {filteredLogs.length === 0 ? (
        <div className="text-center py-16 space-y-5">
          {logs.length === 0 ? (
            <>
              <svg className="w-20 h-20 mx-auto text-slate-400" fill="none" viewBox="0 0 80 80" stroke="currentColor" strokeWidth="1.5">
                <path d="M20 24h40M20 34h30M20 44h35M20 54h25" strokeLinecap="round" strokeDasharray="4 3" />
                <rect x="12" y="14" width="56" height="52" rx="6" />
              </svg>
              <p className="text-slate-500 text-base md:text-lg">No request logs recorded yet.</p>
              <p className="text-slate-500 text-sm max-w-sm mx-auto">Logs will appear here once your mock endpoints receive requests.</p>
            </>
          ) : (
            <>
              <Search className="w-16 h-16 mx-auto text-slate-400" />
              <p className="text-slate-500 text-base md:text-lg">No logs match your filters.</p>
              <p className="text-slate-500 text-sm">Try adjusting your search or filter criteria.</p>
            </>
          )}
        </div>
      ) : (
        filteredLogs.map(log => (
          <div
            key={log._id}
            className="space-y-3 rounded-lg border border-slate-200 bg-white p-4 transition hover:border-slate-300 hover:shadow-sm cursor-pointer"
            onClick={() => toggleDetails(log._id)}
          >
            <div className="flex items-center space-x-2 mb-1">
              <span className={`px-2 py-0.5 rounded text-xs font-medium ${methodColor(log.method)}`}>
                {log.method}
              </span>

              <span className={`text-xs font-semibold ${log.statusCode < 300 ? 'text-emerald-700'
                : log.statusCode < 500 ? 'text-amber-700'
                  : 'text-rose-700'
                }`}>
                {log.statusCode}
              </span>

              {log.responseTime !== undefined && (
                <span className="text-slate-500 text-xs">{log.responseTime}ms</span>
              )}

              {log.clientIP && (
                <span className="text-slate-500 text-xs ml-2">
                  IP {log.clientIP}
                </span>
              )}
            </div>

            <p className="text-slate-700 text-sm truncate">{log.path}</p>
            <p className="text-slate-500 text-xs">{formatTimestamp(log.timestamp)}</p>

            {openDetails === log._id && (
              <div className="mt-3 space-y-2 bg-slate-50 p-3 font-sans rounded animate-fadeIn">

                {log.requestBody && (
                  <div>
                    <p className="text-indigo-700 text-xs">Request body</p>
                    <pre className="overflow-auto rounded-md border border-slate-200 bg-slate-100 p-3 font-mono text-xs text-slate-800">
                      {JSON.stringify(log.requestBody, null, 2)}
                    </pre>
                  </div>
                )}

                {log.responseBody && (
                  <div>
                    <p className="text-indigo-700 text-xs mb-2">Response body</p>
                    <pre className="overflow-auto rounded-md border border-slate-200 bg-slate-100 p-3 font-mono text-xs text-slate-800">
                      {JSON.stringify(log.responseBody, null, 2)}
                    </pre>
                  </div>
                )}

              </div>
            )}
          </div>
        ))
      )}

      {totalPages > 1 && (
        <div className="flex flex-wrap justify-center items-center gap-2 pt-3 px-2">
          <button
            disabled={page === 1}
            onClick={() => setPage(prev => prev - 1)}
            className="px-2 py-1 bg-slate-100 text-slate-800 rounded disabled:opacity-40 text-xs md:text-sm cursor-pointer"
          >
            Prev
          </button>

          {[...Array(totalPages)].map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`px-3 py-1 rounded text-xs md:text-sm cursor-pointer ${page === i + 1
                ? 'bg-indigo-600 text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-gray-600'
                }`}
            >
              {i + 1}
            </button>
          ))}

          <button
            disabled={page === totalPages}
            onClick={() => setPage(prev => prev + 1)}
            className="px-2 py-1 bg-slate-100 text-slate-800 rounded disabled:opacity-40 text-xs md:text-sm cursor-pointer"
          >
            Next
          </button>
        </div>
      )}
    </div>
  );
};

export default SidebarRequestLogs;
