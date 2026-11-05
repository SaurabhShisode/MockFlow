import { useState, useEffect, forwardRef, useImperativeHandle } from 'react';
import { toast } from 'react-toastify';
import BouncingDotsLoader from './BouncingDotsLoader';
import RequestHistory from './RequestHistory';
import { useAuth } from '../context/AuthContext';
import {
  Search,
  Copy,
  Check,
  Trash2,
  Pencil,
  ClipboardCopy,
  Download,
  Upload,
  Terminal,
  FolderOpen
} from 'lucide-react';

interface Mock {
  _id: string;
  path: string;
  method: string;
  status: number;
  response: any;
  delay: number;
  createdAt: string;
  lastAccessed: string;
  accessCount: number;
  isDynamic?: boolean;
  collectionId?: string | null;
}

export interface MockListRef {
  fetchMocks: () => void;
}

interface CollectionInfo {
  _id: string;
  name: string;
  color: string;
}

interface MockListProps {
  onSelectMock?: (id: string | null) => void;
  onEditMock?: (mock: Mock) => void;
  activeCollection?: string | null;
  collections?: CollectionInfo[];
}

const METHODS = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'] as const;

const methodColor = (m: string) => {
  switch (m) {
    case 'GET': return 'bg-green-100 text-green-800 border-green-200';
    case 'POST': return 'bg-blue-100 text-blue-800 border-blue-200';
    case 'PUT': return 'bg-amber-100 text-amber-800 border-amber-200';
    case 'DELETE': return 'bg-red-100 text-red-800 border-red-200';
    default: return 'bg-violet-100 text-violet-800 border-violet-200';
  }
};

const MockList = forwardRef<MockListRef, MockListProps>((props, ref) => {
  const { onSelectMock, onEditMock, activeCollection, collections } = props;
  const { token } = useAuth();

  const [mocks, setMocks] = useState<Mock[]>([]);
  const [loading, setLoading] = useState(true);
  const [deletingIds, setDeletingIds] = useState<Set<string>>(new Set());
  const [expandedMock, setExpandedMock] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeMethodFilters, setActiveMethodFilters] = useState<Set<string>>(new Set());

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  const fetchMocks = async () => {
    if (!token) {
      setMocks([]);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch('https://mockflow-backend.onrender.com/mocks', {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setMocks(data);
      } else {
        toast.error('Failed to fetch mocks');
      }
    } catch (error) {
      toast.error('Error fetching mocks');
    } finally {
      setLoading(false);
    }
  };

  useImperativeHandle(ref, () => ({
    fetchMocks
  }));

  const deleteMock = async (id: string) => {
    if (!token) {
      toast.error('Please sign in');
      return;
    }

    setDeletingIds(prev => new Set(prev).add(id));
    try {
      const response = await fetch(`https://mockflow-backend.onrender.com/mocks/${id}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`
        }
      });

      if (response.ok) {
        toast.success('Mock deleted successfully');
        fetchMocks();
      } else {
        toast.error('Failed to delete mock');
      }
    } catch (error) {
      toast.error('Error deleting mock');
    } finally {
      setDeletingIds(prev => {
        const newSet = new Set(prev);
        newSet.delete(id);
        return newSet;
      });
    }
  };

  const cloneMock = async (mock: Mock) => {
    if (!token) {
      toast.error('Please sign in');
      return;
    }
    try {
      const res = await fetch('https://mockflow-backend.onrender.com/start-mock', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          path: mock.path + '-copy',
          method: mock.method,
          status: mock.status,
          response: mock.response,
          delay: mock.delay,
          isDynamic: mock.isDynamic || false
        })
      });
      if (res.ok) {
        toast.success('Mock cloned successfully');
        fetchMocks();
      } else {
        const data = await res.json().catch(() => null);
        toast.error(data?.error || 'Failed to clone mock');
      }
    } catch {
      toast.error('Error cloning mock');
    }
  };

  const copyWithFeedback = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1500);
  };

  const copyUrl = (mock: Mock) => {
    const url = `https://mockflow-backend.onrender.com${mock.path}`;
    copyWithFeedback(url, `${mock._id}-url`);
  };

  const copyCurl = (mock: Mock) => {
    const url = `https://mockflow-backend.onrender.com${mock.path}`;
    let command = `curl -X ${mock.method} "${url}"`;
    if (['POST', 'PUT', 'PATCH'].includes(mock.method)) {
      command += ` -H "Content-Type: application/json" -d '${JSON.stringify(mock.response)}'`;
    }
    copyWithFeedback(command, `${mock._id}-curl`);
  };

  const toggleExpanded = (mockId: string) => {
    const newExpanded = expandedMock === mockId ? null : mockId;
    setExpandedMock(newExpanded);
    if (onSelectMock) onSelectMock(newExpanded);
  };

  const toggleMethodFilter = (method: string) => {
    setActiveMethodFilters(prev => {
      const next = new Set(prev);
      if (next.has(method)) next.delete(method);
      else next.add(method);
      return next;
    });
    setCurrentPage(1);
  };

  const exportMocks = () => {
    const blob = new Blob([JSON.stringify(mocks, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mockflow-export.json';
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Mocks exported successfully');
  };

  const importMocks = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !token) return;

    try {
      const text = await file.text();
      const imported = JSON.parse(text);
      const items = Array.isArray(imported) ? imported : [imported];
      let successCount = 0;

      for (const item of items) {
        const res = await fetch('https://mockflow-backend.onrender.com/start-mock', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
          },
          body: JSON.stringify({
            path: item.path,
            method: item.method,
            status: item.status,
            response: item.response,
            delay: item.delay || 0,
            isDynamic: item.isDynamic || false
          })
        });
        if (res.ok) successCount++;
      }

      toast.success(`Imported ${successCount} of ${items.length} mocks`);
      fetchMocks();
    } catch {
      toast.error('Invalid JSON file');
    }

    e.target.value = '';
  };

  useEffect(() => {
    fetchMocks();
  }, []);

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading endpoints" className="w-full space-y-4 py-3">
        <span className="sr-only">Loading endpoint list…</span>
        <div className="flex items-center justify-between"><div className="h-9 w-28 animate-pulse rounded-md bg-slate-200"/><div className="h-9 w-32 animate-pulse rounded-md bg-slate-100"/></div>
        <div className="flex flex-col gap-3 sm:flex-row"><div className="h-10 flex-1 animate-pulse rounded-md bg-white ring-1 ring-slate-200"/><div className="flex gap-2">{[0, 1, 2, 3, 4].map(i => <div key={i} className="h-9 w-14 animate-pulse rounded-md bg-slate-100"/>)}</div></div>
        {[0, 1, 2].map(i => <div key={i} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm md:p-5"><div className="flex flex-wrap items-center justify-between gap-4"><div className="flex flex-1 items-center gap-3"><div className="h-6 w-14 animate-pulse rounded bg-indigo-50"/><div className="h-4 w-48 max-w-[55vw] animate-pulse rounded bg-slate-200"/></div><div className="flex gap-2">{[0, 1, 2, 3].map(action => <div key={action} className="h-8 w-9 animate-pulse rounded-md bg-slate-100"/>)}</div></div><div className="mt-4 flex gap-4">{[0, 1, 2].map(meta => <div key={meta} className="h-3 w-20 animate-pulse rounded bg-slate-100"/>)}</div><div className="mt-4 flex gap-2"><div className="h-8 w-28 animate-pulse rounded-md bg-indigo-50"/><div className="h-8 w-28 animate-pulse rounded-md bg-indigo-50"/></div></div>)}
      </section>
    );
  }

  const assignCollection = async (mockId: string, collectionId: string | null) => {
    if (!token) return;
    try {
      await fetch(`https://mockflow-backend.onrender.com/mocks/${mockId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ collectionId })
      });
      setMocks(prev => prev.map(m => m._id === mockId ? { ...m, collectionId } : m));
    } catch {
      toast.error('Failed to assign collection');
    }
  };

  const filteredMocks = mocks.filter(mock => {
    const matchesSearch = searchQuery === '' || mock.path.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesMethod = activeMethodFilters.size === 0 || activeMethodFilters.has(mock.method);
    const matchesCollection = !activeCollection || mock.collectionId === activeCollection;
    return matchesSearch && matchesMethod && matchesCollection;
  });

  const totalPages = Math.ceil(filteredMocks.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const displayedMocks = filteredMocks.slice(startIndex, startIndex + itemsPerPage);

  return (
    <div className="w-full max-w-6xl font-sans">
      <div className="rounded-xl">
        <div className="py-3">

          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
            <div className="flex items-center gap-3">
              <button
                onClick={fetchMocks}
                disabled={loading}
                className="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {loading ? (
                  <>
                    <BouncingDotsLoader size="sm" color="text-slate-800" />
                    <span className="ml-2">Refreshing...</span>
                  </>
                ) : 'Refresh'}
              </button>

              <span className="rounded-md border border-indigo-100 bg-indigo-50 px-2.5 py-1.5 text-xs font-semibold text-indigo-700">
                {mocks.length} mock{mocks.length !== 1 ? 's' : ''}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={exportMocks}
                disabled={mocks.length === 0}
                className="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors text-xs flex items-center gap-1.5 cursor-pointer disabled:opacity-40"
              >
                <Download className="w-3.5 h-3.5" />
                Export
              </button>

              <label className="px-3 py-2 bg-slate-50 border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 transition-colors text-xs flex items-center gap-1.5 cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                Import
                <input type="file" accept=".json" onChange={importMocks} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex flex-col md:flex-row gap-3 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
              <input
                type="text"
                value={searchQuery}
                onChange={e => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Search by path..."
                className="w-full pl-9 pr-4 py-2 bg-white border border-slate-200 rounded-lg text-sm text-slate-800 placeholder:text-slate-500 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              {METHODS.map(m => (
                <button
                  key={m}
                  onClick={() => toggleMethodFilter(m)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono font-medium border transition-all cursor-pointer ${activeMethodFilters.has(m)
                    ? methodColor(m)
                    : 'bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-50'
                    }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>

          {filteredMocks.length === 0 ? (
            <div className="text-center py-16 space-y-5">
              {mocks.length === 0 ? (
                <>
                  <svg className="w-20 h-20 mx-auto text-slate-400" fill="none" viewBox="0 0 80 80" stroke="currentColor" strokeWidth="1.5">
                    <rect x="12" y="18" width="56" height="44" rx="6" strokeDasharray="4 3" />
                    <path d="M32 38h16M36 44h8" strokeLinecap="round" />
                    <circle cx="40" cy="30" r="4" />
                  </svg>
                  <p className="text-slate-500 text-base md:text-lg">No mock endpoints created yet.</p>
                  <p className="text-slate-500 text-sm max-w-sm mx-auto">Create your first mock to start simulating API responses instantly.</p>
                </>
              ) : (
                <>
                  <Search className="w-16 h-16 mx-auto text-slate-400" />
                  <p className="text-slate-500 text-base md:text-lg">No mocks match your filters.</p>
                  <p className="text-slate-500 text-sm">Try adjusting your search or filter criteria.</p>
                </>
              )}
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {displayedMocks.map(mock => (
                  <div key={mock._id} className="overflow-hidden rounded-lg border border-slate-200 bg-white transition hover:border-slate-300 hover:shadow-sm">
                    <div className="p-4 md:p-5">

                      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-3 gap-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className={`px-2 py-1 rounded text-xs font-medium ${methodColor(mock.method)}`}>
                            {mock.method}
                          </span>

                          <span className="font-mono text-sm font-medium text-slate-900">{mock.path}</span>

                          {mock.isDynamic && (
                            <span className="ml-2 px-2 py-1 rounded text-xs font-semibold bg-indigo-50 text-indigo-700 border border-indigo-200">
                              Dynamic
                            </span>
                          )}

                          <span className={`px-2 py-1 rounded text-xs ${mock.status >= 200 && mock.status < 300
                            ? 'bg-green-100 text-green-800'
                            : mock.status >= 400 && mock.status < 500
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-red-100 text-red-800'
                            }`}>
                            {mock.status}
                          </span>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {onEditMock && (
                            <button
                              onClick={() => onEditMock(mock)}
                              className="p-1.5 rounded-md bg-slate-50 text-slate-500 hover:text-indigo-700 hover:bg-indigo-500/10 transition-colors cursor-pointer"
                              title="Edit"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                            </button>
                          )}

                          {collections && collections.length > 0 && (
                            <div className="relative">
                              <select
                                value={mock.collectionId || ''}
                                onChange={e => assignCollection(mock._id, e.target.value || null)}
                                className="appearance-none pl-6 pr-2 py-1 rounded-md bg-slate-50 text-slate-500 border border-slate-200 text-xs cursor-pointer outline-none hover:bg-slate-50 transition"
                                title="Assign to collection"
                              >
                                <option value="">No collection</option>
                                {collections.map(c => (
                                  <option key={c._id} value={c._id}>{c.name}</option>
                                ))}
                              </select>
                              <FolderOpen className="absolute left-1.5 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-500 pointer-events-none" />
                            </div>
                          )}

                          <button
                            onClick={() => cloneMock(mock)}
                            className="p-1.5 rounded-md bg-slate-50 text-slate-500 hover:text-emerald-700 hover:bg-green-500/10 transition-colors cursor-pointer"
                            title="Clone"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>

                          <button
                            onClick={() => toggleExpanded(mock._id)}
                            className="px-3 py-1 bg-slate-100 text-slate-600 rounded text-xs md:text-sm hover:bg-slate-200 transition-colors cursor-pointer"
                          >
                            {expandedMock === mock._id ? 'Hide Logs' : 'Show Logs'}
                          </button>

                          <button
                            onClick={() => deleteMock(mock._id)}
                            disabled={deletingIds.has(mock._id)}
                            className="p-1.5 rounded-md bg-slate-50 text-rose-700 hover:text-rose-700 hover:bg-red-500/10 transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                            title="Delete"
                          >
                            {deletingIds.has(mock._id)
                              ? <BouncingDotsLoader size="sm" color="text-rose-700" />
                              : <Trash2 className="w-3.5 h-3.5" />
                            }
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap md:flex-row gap-3 text-sm text-slate-600 mb-3">
                        <div><span className="text-slate-500">Delay:</span> {mock.delay}ms</div>
                        <div><span className="text-slate-500">Accesses:</span> {mock.accessCount}</div>
                        <div><span className="text-slate-500">Created:</span> {new Date(mock.createdAt).toLocaleDateString()}</div>
                      </div>

                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => copyUrl(mock)}
                          className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md text-sm hover:bg-indigo-100 cursor-pointer flex items-center gap-1.5 transition-all"
                        >
                          {copiedKey === `${mock._id}-url` ? (
                            <><Check className="w-3.5 h-3.5 text-emerald-700" /><span className="text-emerald-700">Copied!</span></>
                          ) : (
                            <><ClipboardCopy className="w-3.5 h-3.5" />Copy URL</>
                          )}
                        </button>
                        <button
                          onClick={() => copyCurl(mock)}
                          className="px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-md text-sm hover:bg-indigo-100 cursor-pointer flex items-center gap-1.5 transition-all"
                        >
                          {copiedKey === `${mock._id}-curl` ? (
                            <><Check className="w-3.5 h-3.5 text-emerald-700" /><span className="text-emerald-700">Copied!</span></>
                          ) : (
                            <><Terminal className="w-3.5 h-3.5" />Copy CURL</>
                          )}
                        </button>
                      </div>

                      {expandedMock === mock._id && (
                        <div className="mt-6 border-t border-slate-200 pt-6">
                          <RequestHistory mockId={mock._id} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex flex-wrap justify-center items-center gap-2 mt-6 px-2">
                  <button
                    className="px-3 py-1 bg-slate-200 text-slate-800 rounded disabled:opacity-40 text-xs md:text-sm cursor-pointer"
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                  >
                    Prev
                  </button>

                  {[...Array(totalPages)].map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCurrentPage(i + 1)}
                      className={`px-3 py-1 rounded text-xs md:text-sm cursor-pointer ${currentPage === i + 1
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                        }`}
                    >
                      {i + 1}
                    </button>
                  ))}

                  <button
                    className="px-3 py-1 bg-slate-200 text-slate-800 rounded disabled:opacity-40 text-xs md:text-sm cursor-pointer"
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
});

export default MockList;
