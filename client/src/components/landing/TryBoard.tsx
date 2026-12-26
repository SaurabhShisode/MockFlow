import { useEffect, useRef, useState, type FormEvent } from 'react';
import { ArrowRight, Send } from 'lucide-react';
import DeparturesBoard, { plannedRemark, type BoardRow } from '../ui/DeparturesBoard';
import { StatusLamp } from '../ui/badges';
import { highlightJson, jsonProblem, pretty } from '../../lib/json';
import { pathProblem } from '../../lib/api';
import { METHODS, type Method, type MockDraft } from '../../lib/types';

const row = (method: string, path: string, delay: number, status: number): BoardRow =>
  ({ method, path, delay, status, remark: plannedRemark(delay, status) });

const TIMETABLE: BoardRow[] = [
  row('GET', '/mock/users', 0, 200),
  row('POST', '/mock/orders', 350, 201),
  row('GET', '/mock/search', 2400, 200),
  row('PATCH', '/mock/cart/7', 120, 200),
  row('GET', '/mock/payments', 0, 503),
];

const STATUSES = [
  [200, 'OK'], [201, 'Created'], [401, 'Unauthorized'], [404, 'Not Found'], [422, 'Unprocessable'], [500, 'Server Error'], [503, 'Unavailable'],
] as const;

interface Reply { status: number; ms: number; body: string }

/** The departures board on the landing page. Requests are played out in the browser, nothing is sent. */
const TryBoard = ({ onKeep, keepLabel }: { onKeep: (draft: MockDraft) => void; keepLabel: string }) => {
  const [rows, setRows] = useState<BoardRow[]>(TIMETABLE);
  const [method, setMethod] = useState<Method>('GET');
  const [path, setPath] = useState('/mock/trains');
  const [status, setStatus] = useState(200);
  const [delay, setDelay] = useState(800);
  const [body, setBody] = useState('{\n  "train": "18233 Narmada Express",\n  "platform": 4,\n  "onTime": true\n}');
  const [waiting, setWaiting] = useState(false);
  const [reply, setReply] = useState<Reply | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  const badPath = pathProblem(path);
  const badJson = jsonProblem(body);

  const send = (e: FormEvent) => {
    e.preventDefault();
    if (badPath || badJson || waiting) return;
    const started = performance.now();
    setWaiting(true);
    setReply(null);
    setRows(prev => [{ method, path, delay, status, remark: 'BOARDING' }, ...prev.slice(0, TIMETABLE.length - 1)]);
    timer.current = setTimeout(() => {
      setWaiting(false);
      setReply({ status, ms: Math.round(performance.now() - started), body: pretty(JSON.parse(body)) });
      const remark = status >= 400 ? plannedRemark(0, status) : 'DEPARTED';
      setRows(prev => prev.map((r, i) => (i === 0 ? { ...r, remark } : r)));
    }, delay);
  };

  const control = 'h-11 rounded-[4px] border border-[#3f4b56] bg-[#0f1418] px-3 text-chalk focus:border-sign focus:outline-2 focus:-outline-offset-1 focus:outline-sign';
  const label = 'mb-1.5 block text-sm text-chalk-2';

  return (
    <DeparturesBoard title="Departures" rows={rows}>
      <form onSubmit={send} className="mt-6 border-t border-[#313c46] pt-5">
        <div className="grid grid-cols-2 gap-x-4 gap-y-4 md:grid-cols-[7.5rem_minmax(0,1fr)_11rem] lg:grid-cols-[7.5rem_minmax(0,1fr)_11rem_13rem_auto]">
          <div>
            <label className={label} htmlFor="try-method">Method</label>
            <select id="try-method" className={`${control} w-full`} value={method} onChange={e => setMethod(e.target.value as Method)}>
              {METHODS.map(m => <option key={m}>{m}</option>)}
            </select>
          </div>
          <div className="order-first col-span-2 md:order-none md:col-span-1">
            <label className={label} htmlFor="try-path">Route</label>
            <input id="try-path" className={`${control} w-full font-mono text-[0.9375rem]`} value={path} onChange={e => setPath(e.target.value)} spellCheck={false} autoComplete="off" aria-invalid={!!badPath} aria-describedby="try-problem" />
          </div>
          <div>
            <label className={label} htmlFor="try-status">Status</label>
            <select id="try-status" className={`${control} w-full`} value={status} onChange={e => setStatus(Number(e.target.value))}>
              {STATUSES.map(([code, name]) => <option key={code} value={code}>{code} {name}</option>)}
            </select>
          </div>
          <div className="col-span-2 md:col-span-2 lg:col-span-1">
            <label className={`${label} flex justify-between`} htmlFor="try-delay">Delay <span className="text-chalk tabular-nums">{delay} ms</span></label>
            <input id="try-delay" type="range" min={0} max={4000} step={100} value={delay} onChange={e => setDelay(Number(e.target.value))} className="block h-11 w-full cursor-pointer accent-[#ffcb05]" />
          </div>
          <button type="submit" disabled={waiting || !!badPath || !!badJson} className="btn btn-sign col-span-2 h-11 self-end md:col-span-1">
            <Send size={16} aria-hidden="true" /> Send request
          </button>
        </div>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="flex flex-col">
            <label className={label} htmlFor="try-body">Your JSON</label>
            <textarea id="try-body" value={body} onChange={e => setBody(e.target.value)} spellCheck={false} rows={7} aria-invalid={!!badJson} aria-describedby="try-problem"
              className={`${control} h-auto min-h-44 w-full flex-1 resize-y py-3 font-mono text-[0.8125rem] leading-6`} />
          </div>
          <div className="flex min-w-0 flex-col">
            <div className="mb-1.5 flex min-h-[1.3125rem] items-center justify-between gap-3 text-sm text-chalk-2">
              <span>What your frontend gets</span>
              {reply && <span className="flex items-center gap-3 text-chalk [--go:#7ddba9] [--stop:#ff9f92]"><StatusLamp status={reply.status} /> <span className="tabular-nums">{reply.ms} ms</span></span>}
            </div>
            <div aria-live="polite" className="min-h-44 flex-1 overflow-auto rounded-[4px] bg-[#0f1418] p-3 font-mono text-[0.8125rem] leading-6 text-chalk-2">
              {reply
                ? <pre className="rise whitespace-pre-wrap" dangerouslySetInnerHTML={{ __html: highlightJson(reply.body) }} />
                : waiting ? 'Waiting for the delay to pass…' : 'Send a request and the reply arrives here.'}
            </div>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p id="try-problem" className={`text-sm ${badPath || badJson ? 'text-[#ff9f92]' : 'text-chalk-2'}`}>
            {badPath ?? (badJson ? `That JSON won’t parse. ${badJson}` : 'This demo runs in your browser. Sign in to put the route on a real URL.')}
          </p>
          {reply && (
            <button type="button" className="btn rise border border-sign text-sign hover:bg-sign hover:text-coal" onClick={() => onKeep({ path, method, status, delay, response: body, isDynamic: false })}>
              {keepLabel} <ArrowRight size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </form>
    </DeparturesBoard>
  );
};

export default TryBoard;
