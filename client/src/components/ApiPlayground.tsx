import { useState } from 'react';
import { Plus, Send, X } from 'lucide-react';
import { mockUrl } from '../lib/api';
import { highlightJson, pretty } from '../lib/json';
import type { Method } from '../lib/types';
import { MethodBadge, StatusLamp } from './ui/badges';

interface Reply { status: number; ms: number; body: string; json: boolean }

/** Sends real requests to a saved endpoint. */
const ApiPlayground = ({ path, method }: { path: string; method: Method }) => {
  const [url, setUrl] = useState(() => mockUrl(path));
  const [headers, setHeaders] = useState([{ key: 'Content-Type', value: 'application/json' }]);
  const [body, setBody] = useState('{\n  "example": "value"\n}');
  const [sending, setSending] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const [history, setHistory] = useState<{ status: number; ms: number }[]>([]);
  const withBody = method === 'POST' || method === 'PUT' || method === 'PATCH';

  const send = async () => {
    setSending(true);
    const started = performance.now();
    let next: Reply;
    try {
      const res = await fetch(url, {
        method,
        headers: Object.fromEntries(headers.filter(h => h.key.trim()).map(h => [h.key.trim(), h.value])),
        body: withBody && body.trim() ? body : undefined,
      });
      const text = await res.text();
      let shown = text;
      let json = true;
      try { shown = pretty(JSON.parse(text)); } catch { json = false; }
      next = { status: res.status, ms: Math.round(performance.now() - started), body: shown, json };
    } catch {
      next = { status: 0, ms: Math.round(performance.now() - started), body: 'The request didn’t get a reply. Check the URL and that the mock server is up.', json: false };
    }
    setReply(next);
    setHistory(prev => [next, ...prev].slice(0, 8));
    setSending(false);
  };

  const setHeader = (i: number, patch: Partial<{ key: string; value: string }>) =>
    setHeaders(prev => prev.map((h, n) => (n === i ? { ...h, ...patch } : h)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <MethodBadge method={method} />
        <input className="field min-w-0 flex-1 font-mono text-sm" value={url} onChange={e => setUrl(e.target.value)} aria-label="Request URL" spellCheck={false} />
        <button type="button" className="btn btn-sign h-11" onClick={send} disabled={sending}><Send size={16} aria-hidden="true" /> {sending ? 'Sending' : 'Send'}</button>
      </div>

      <details>
        <summary className="text-sm font-semibold text-ink-2 hover:text-ink">Headers ({headers.length})</summary>
        <div className="mt-3 space-y-2">
          {headers.map((h, i) => (
            <div key={i} className="flex gap-2">
              <input className="field h-9 min-w-0 flex-1 font-mono text-sm" value={h.key} placeholder="Name" aria-label="Header name" onChange={e => setHeader(i, { key: e.target.value })} />
              <input className="field h-9 min-w-0 flex-1 font-mono text-sm" value={h.value} placeholder="Value" aria-label="Header value" onChange={e => setHeader(i, { value: e.target.value })} />
              <button type="button" className="btn-icon" aria-label={`Remove header ${h.key || i + 1}`} onClick={() => setHeaders(prev => prev.filter((_, n) => n !== i))}><X size={16} /></button>
            </div>
          ))}
          <button type="button" className="btn btn-quiet min-h-9 text-sm" onClick={() => setHeaders(prev => [...prev, { key: '', value: '' }])}><Plus size={16} aria-hidden="true" /> Add header</button>
        </div>
      </details>

      {withBody && (
        <div>
          <label className="label" htmlFor="playground-body">Request body</label>
          <textarea id="playground-body" className="field font-mono text-sm" rows={4} value={body} onChange={e => setBody(e.target.value)} spellCheck={false} />
        </div>
      )}

      <div aria-live="polite">
        {reply && (
          <>
            <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm">
              <StatusLamp status={reply.status} />
              <span className="text-muted tabular-nums">{reply.ms} ms</span>
              {history.length > 1 && <span className="text-muted tabular-nums">Earlier: {history.slice(1).map(h => h.status || 'no reply').join(', ')}</span>}
            </div>
            {reply.json
              ? <pre className="code max-h-72" dangerouslySetInnerHTML={{ __html: highlightJson(reply.body) }} />
              : <pre className="code max-h-72 whitespace-pre-wrap">{reply.body || '(empty body)'}</pre>}
          </>
        )}
      </div>
    </div>
  );
};

export default ApiPlayground;
