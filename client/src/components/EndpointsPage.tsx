import { Fragment, useState } from 'react';
import { ChevronDown, CopyPlus, Download, Pencil, Plus, Search, Trash2, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { api, errorText, mockPayload, mockUrl } from '../lib/api';
import { timeAgo } from '../lib/format';
import { highlightJson, pretty } from '../lib/json';
import { notify } from '../lib/prefs';
import { METHODS, type Mock } from '../lib/types';
import { useColumnCount } from '../lib/useMedia';
import { editHref, hrefFor } from '../lib/useRoute';
import ApiPlayground from './ApiPlayground';
import CollectionManager from './CollectionManager';
import ConfirmModal from './ConfirmModal';
import ConnectPanel from './ConnectPanel';
import ImportModal from './ImportModal';
import RequestHistory from './RequestHistory';
import CopyButton from './ui/CopyButton';
import FilterChips, { toggled } from './ui/FilterChips';
import { MethodBadge, StatusLamp } from './ui/badges';
import PageHeader from './ui/PageHeader';
import Pager from './ui/Pager';
import { LoadError, LoadingRows, Notice } from './ui/states';

const PER_PAGE = 15;
const PANELS = ['Connect', 'Try it', 'Response', 'Requests'] as const;

const EndpointsPage = () => {
  const { mocks, loading, error, refresh } = useWorkspace();
  const [collection, setCollection] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [methods, setMethods] = useState<Set<string>>(new Set());
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [removing, setRemoving] = useState<Mock | null>(null);
  const { token } = useAuth();

  const shown = mocks.filter(m =>
    m.path.toLowerCase().includes(query.trim().toLowerCase())
    && (!methods.size || methods.has(m.method))
    && (!collection || m.collectionId === collection));
  const pages = Math.max(1, Math.ceil(shown.length / PER_PAGE));
  const at = Math.min(page, pages);

  const exportAll = () => {
    // Only what describes the endpoint. Ids, the owner and usage counts stay here.
    const routes = mocks.map(({ path, method, status, response, delay, isDynamic, failRate, failStatus }) =>
      ({ path, method, status, response, delay, isDynamic, failRate, failStatus }));
    const url = URL.createObjectURL(new Blob([pretty(routes)], { type: 'application/json' }));
    Object.assign(document.createElement('a'), { href: url, download: 'mockflow-export.json' }).click();
    URL.revokeObjectURL(url);
  };

  const remove = async (mock: Mock) => {
    try {
      await api(`/mocks/${mock._id}`, token, { method: 'DELETE' });
      notify.success(`${mock.method} ${mock.path} deleted`);
      await refresh();
    } catch (err) {
      notify.error(errorText(err));
    }
    setRemoving(null);
  };

  const clearFilters = () => { setQuery(''); setMethods(new Set()); setCollection(null); };

  return (
    <>
      <PageHeader title="Endpoints" action={
        <>
          <button type="button" className="btn btn-line" onClick={() => setImporting(true)}><Upload size={16} aria-hidden="true" /> Import</button>
          <button type="button" className="btn btn-line" onClick={exportAll} disabled={!mocks.length}><Download size={16} aria-hidden="true" /> Export</button>
        </>
      }>
        Open a row to copy its code, try it, or see who has called it.
      </PageHeader>

      {error && !mocks.length ? <LoadError message={error} onRetry={refresh} />
        : loading ? <LoadingRows rows={6} label="Loading endpoints" />
          : !mocks.length ? (
            <Notice title="No endpoints yet" action={
              <>
                <button type="button" className="btn btn-line" onClick={() => setImporting(true)}><Upload size={16} aria-hidden="true" /> Import a file</button>
                <a className="btn btn-sign" href={hrefFor('create')}><Plus size={16} aria-hidden="true" /> Create an endpoint</a>
              </>
            }>
              Create one by hand, or import an OpenAPI file and get every route at once.
            </Notice>
          ) : (
            <>
              <CollectionManager active={collection} onSelect={id => { setCollection(id); setPage(1); }} />
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="relative min-w-56 flex-1">
                  <Search size={17} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted" aria-hidden="true" />
                  <input className="field pl-9" value={query} onChange={e => { setQuery(e.target.value); setPage(1); }} placeholder="Filter by path" aria-label="Filter by path" />
                </div>
                <FilterChips label="Method" options={METHODS} selected={methods} onToggle={m => { setMethods(toggled(methods, m)); setPage(1); }} />
              </div>

              {!shown.length ? (
                <Notice title="No endpoints match" action={<button type="button" className="btn btn-line" onClick={clearFilters}>Clear filters</button>} />
              ) : (
                <div className="sheet overflow-hidden">
                  <table className="w-full table-fixed text-left">
                    <thead className="border-b border-line text-sm text-muted">
                      <tr>
                        <th scope="col" className="w-24 py-2.5 pl-4 font-normal">Method</th>
                        <th scope="col" className="py-2.5 pl-2 font-normal">Route</th>
                        <th scope="col" className="hidden w-20 py-2.5 font-normal sm:table-cell">Status</th>
                        <th scope="col" className="hidden w-24 py-2.5 text-right font-normal md:table-cell">Delay</th>
                        <th scope="col" className="hidden w-24 py-2.5 text-right font-normal md:table-cell">Served</th>
                        <th scope="col" className="w-24 py-2.5 sm:w-52"><span className="sr-only">Actions</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {shown.slice((at - 1) * PER_PAGE, at * PER_PAGE).map(mock => (
                        <EndpointRow key={mock._id} mock={mock} open={openId === mock._id} onToggle={() => setOpenId(openId === mock._id ? null : mock._id)} onDelete={() => setRemoving(mock)} />
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="mt-4 flex justify-end"><Pager page={at} pages={pages} onChange={setPage} /></div>
            </>
          )}

      {importing && <ImportModal onClose={() => setImporting(false)} />}
      {removing && (
        <ConfirmModal title="Delete this endpoint?" confirmLabel="Delete endpoint" onConfirm={() => remove(removing)} onClose={() => setRemoving(null)}>
          <span className="font-mono text-sm break-all">{removing.method} {removing.path}</span> will stop answering, and its request logs go with it. This can’t be undone.
        </ConfirmModal>
      )}
    </>
  );
};

interface EndpointRowProps {
  mock: Mock;
  open: boolean;
  onToggle: () => void;
  onDelete: () => void;
}

const EndpointRow = ({ mock, open, onToggle, onDelete }: EndpointRowProps) => {
  const { collections } = useWorkspace();
  const collection = collections.find(c => c._id === mock.collectionId);
  const columns = useColumnCount(3, 4, 6);

  return (
    <Fragment>
      <tr onClick={onToggle} className={`cursor-pointer border-b border-line last:border-0 ${open ? 'bg-well/60' : 'hover:bg-well/40'}`}>
        <td className="py-3.5 pl-4"><MethodBadge method={mock.method} /></td>
        <td className="py-3.5 pr-3 pl-2">
          <span className="block font-mono text-[0.9375rem] max-sm:break-all sm:truncate" title={mock.path}>{mock.path}</span>
          {(collection || mock.isDynamic || !!mock.failRate) && (
            <span className="mt-1 flex flex-wrap gap-x-3 text-sm text-muted">
              {collection && <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: collection.color }} aria-hidden="true" />{collection.name}</span>}
              {mock.isDynamic && <span>CRUD</span>}
              {!!mock.failRate && <span className="text-caution">Fails {mock.failRate}% with {mock.failStatus}</span>}
            </span>
          )}
        </td>
        <td className="hidden py-3.5 text-sm sm:table-cell"><StatusLamp status={mock.status} /></td>
        <td className="hidden py-3.5 text-right text-sm tabular-nums md:table-cell">{mock.delay ? `${mock.delay.toLocaleString()} ms` : <span className="text-muted">None</span>}</td>
        <td className="hidden py-3.5 text-right text-sm tabular-nums md:table-cell">{(mock.accessCount || 0).toLocaleString()}</td>
        <td className="py-2 pr-2" onClick={e => e.stopPropagation()}>
          <div className="flex items-center justify-end gap-0.5">
            <CopyButton text={mockUrl(mock.path)} label="Copy URL" className="btn btn-quiet hidden min-h-9 px-2.5 text-sm sm:inline-flex" />
            <a href={editHref(mock._id)} className="btn-icon" aria-label={`Edit ${mock.method} ${mock.path}`} title="Edit"><Pencil size={17} /></a>
            <button type="button" className="btn-icon" aria-expanded={open} aria-label={`Details of ${mock.method} ${mock.path}`} onClick={onToggle}><ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} /></button>
          </div>
        </td>
      </tr>
      {open && (
        <tr className="border-b border-line bg-well/60 last:border-0">
          <td colSpan={columns} className="px-4 pt-1 pb-5"><EndpointDetails mock={mock} onDelete={onDelete} /></td>
        </tr>
      )}
    </Fragment>
  );
};

const EndpointDetails = ({ mock, onDelete }: { mock: Mock; onDelete: () => void }) => {
  const { token } = useAuth();
  const { collections, flaky, refresh } = useWorkspace();
  const [panel, setPanel] = useState<(typeof PANELS)[number]>('Connect');

  const assign = async (collectionId: string | null) => {
    try {
      await api(`/mocks/${mock._id}`, token, { method: 'PUT', body: { collectionId } });
      await refresh();
    } catch (err) {
      notify.error(errorText(err));
    }
  };

  const duplicate = async () => {
    try {
      const draft = { ...mock, path: `${mock.path}-copy`, response: pretty(mock.response), isDynamic: !!mock.isDynamic };
      await api('/start-mock', token, { method: 'POST', body: mockPayload(draft, { flaky }) });
      notify.success(`${mock.method} ${draft.path} created`);
      await refresh();
    } catch (err) {
      notify.error(errorText(err));
    }
  };

  return (
    <div className="rise">
      <div className="mb-4 flex flex-wrap items-center gap-x-1 gap-y-2 border-b border-line">
        <div className="flex flex-wrap gap-1" role="tablist" aria-label="Endpoint details">
          {PANELS.map(name => (
            <button key={name} type="button" role="tab" aria-selected={panel === name} onClick={() => setPanel(name)}
              className={`-mb-px border-b-[3px] px-3 py-2.5 font-semibold ${panel === name ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink'}`}>{name}</button>
          ))}
        </div>
        <div className="ml-auto flex flex-wrap items-center gap-1 pb-1.5">
          {collections.length > 0 && (
            <select className="field h-9 w-44 px-2 text-sm" aria-label="Collection" value={mock.collectionId ?? ''} onChange={e => assign(e.target.value || null)}>
              <option value="">No collection</option>
              {collections.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          )}
          <button type="button" className="btn btn-quiet min-h-9 text-sm" onClick={duplicate}><CopyPlus size={16} aria-hidden="true" /> Duplicate</button>
          <button type="button" className="btn btn-quiet min-h-9 text-sm text-stop hover:bg-stop-soft hover:text-stop" onClick={onDelete}><Trash2 size={16} aria-hidden="true" /> Delete</button>
        </div>
      </div>

      {panel === 'Connect' && <ConnectPanel path={mock.path} method={mock.method} response={mock.response} isDynamic={mock.isDynamic} />}
      {panel === 'Try it' && <ApiPlayground path={mock.path} method={mock.method} />}
      {panel === 'Response' && <pre className="code max-h-96" dangerouslySetInnerHTML={{ __html: highlightJson(pretty(mock.response)) }} />}
      {panel === 'Requests' && <RequestHistory mockId={mock._id} />}

      <p className="mt-4 text-sm text-muted">Created {timeAgo(mock.createdAt)}{mock.accessCount > 0 && `, last called ${timeAgo(mock.lastAccessed)}`}.</p>
    </div>
  );
};

export default EndpointsPage;
