import { Fragment, useState } from 'react';
import { ChevronDown, RotateCw } from 'lucide-react';
import { API_BASE } from '../lib/api';
import { highlightJson, pretty } from '../lib/json';
import { notify } from '../lib/prefs';
import type { RequestLog } from '../lib/types';
import { useColumnCount } from '../lib/useMedia';
import { MethodBadge, StatusLamp } from './ui/badges';

/* The browser sets these itself, or they only made sense on the original trip. */
const NOT_REPLAYED = /^(host|connection|content-length|accept-encoding|origin|referer|user-agent|cookie|sec-.*|x-forwarded-.*|cf-.*|true-client-ip|render-.*|rndr-.*|cdn-loop|priority|if-none-match)$/i;
const SHOWN_HEADERS = ['content-type', 'authorization', 'accept', 'origin', 'user-agent', 'cookie'];

const hasContent = (value: unknown) => value !== undefined && value !== null && !(typeof value === 'object' && Object.keys(value).length === 0);

const Block = ({ title, value }: { title: string; value: unknown }) => (
  <div className="min-w-0">
    <h3 className="mb-1.5 text-sm font-semibold">{title}</h3>
    {hasContent(value)
      ? <pre className="code max-h-64 whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: highlightJson(pretty(value)) }} />
      : <p className="text-sm text-muted">None</p>}
  </div>
);

const LogTable = ({ logs, onReplayed }: { logs: RequestLog[]; onReplayed?: () => void }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const [replaying, setReplaying] = useState<string | null>(null);
  const columns = useColumnCount(4, 5, 6);

  const replay = async (log: RequestLog) => {
    setReplaying(log._id);
    try {
      const headers = Object.fromEntries(Object.entries(log.headers ?? {}).filter(([name]) => !NOT_REPLAYED.test(name)));
      const sendsBody = ['POST', 'PUT', 'PATCH'].includes(log.method) && hasContent(log.requestBody);
      const res = await fetch(API_BASE + log.path, { method: log.method, headers, body: sendsBody ? JSON.stringify(log.requestBody) : undefined });
      notify.success(`Replayed. The endpoint answered ${res.status}.`);
      onReplayed?.();
    } catch {
      notify.error('The replay didn’t get a reply. Check that the mock server is up.');
    } finally {
      setReplaying(null);
    }
  };

  return (
    <div className="sheet overflow-hidden">
      <table className="w-full table-fixed text-left">
        <thead className="border-b border-line text-sm text-muted">
          <tr>
            <th scope="col" className="w-24 py-2.5 pl-4 font-normal">Method</th>
            <th scope="col" className="py-2.5 pl-2 font-normal">Path</th>
            <th scope="col" className="w-20 py-2.5 font-normal">Status</th>
            <th scope="col" className="hidden w-20 py-2.5 text-right font-normal sm:table-cell">Time</th>
            <th scope="col" className="hidden w-48 py-2.5 text-right font-normal md:table-cell">Received</th>
            <th scope="col" className="w-12"><span className="sr-only">Details</span></th>
          </tr>
        </thead>
        <tbody>
          {logs.map(log => {
            const open = openId === log._id;
            const toggle = () => setOpenId(open ? null : log._id);
            return (
              <Fragment key={log._id}>
                <tr onClick={toggle} className={`cursor-pointer border-b border-line last:border-0 ${open ? 'bg-well/60' : 'hover:bg-well/40'}`}>
                  <td className="py-3 pl-4"><MethodBadge method={log.method} /></td>
                  <td className="py-3 pr-2 pl-2 font-mono text-sm max-sm:break-all sm:truncate">{log.path}</td>
                  <td className="py-3 text-sm"><StatusLamp status={log.statusCode} /></td>
                  <td className="hidden py-3 text-right text-sm text-muted tabular-nums sm:table-cell">{log.responseTime ?? 0} ms</td>
                  <td className="hidden py-3 text-right text-sm text-muted tabular-nums md:table-cell">{new Date(log.timestamp).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit', second: '2-digit' })}</td>
                  <td className="pr-2 text-right">
                    <button type="button" className="btn-icon" aria-expanded={open} aria-label={`Details of ${log.method} ${log.path}`} onClick={e => { e.stopPropagation(); toggle(); }}>
                      <ChevronDown size={18} className={`transition-transform ${open ? 'rotate-180' : ''}`} />
                    </button>
                  </td>
                </tr>
                {open && (
                  <tr className="border-b border-line bg-well/60 last:border-0">
                    <td colSpan={columns} className="p-4 pt-1">
                      <div className="grid gap-4 lg:grid-cols-2">
                        <Block title="Response body" value={log.responseBody} />
                        <Block title="Request body" value={log.requestBody} />
                        <Block title="Headers" value={Object.fromEntries(Object.entries(log.headers ?? {}).filter(([k]) => SHOWN_HEADERS.includes(k.toLowerCase())))} />
                        <div className="flex flex-col items-start gap-3 text-sm text-ink-2">
                          {log.clientIP && <p>Sent from <span className="font-mono">{log.clientIP}</span></p>}
                          <button type="button" className="btn btn-line min-h-9 text-sm" disabled={replaying === log._id} onClick={() => replay(log)}>
                            <RotateCw size={16} className={replaying === log._id ? 'animate-spin' : ''} aria-hidden="true" /> Replay request
                          </button>
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default LogTable;
