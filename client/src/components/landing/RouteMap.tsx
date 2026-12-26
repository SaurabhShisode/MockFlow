import { useState, type KeyboardEvent } from 'react';
import { highlightJson } from '../../lib/json';
import { snippet, toTypeScript } from '../../lib/snippets';

type Line = 'main' | 'import' | 'trouble' | 'code';

interface Station {
  id: string;
  name: string;
  line: Line;
  x: number;
  y: number;
  /** Which side of the dot the name sits on. */
  side: 'above' | 'below' | 'below-left';
  title: string;
  text: string;
  sample: string;
  json?: boolean;
}

const ORDERS = [{ id: 1, item: 'Masala chai', price: 20, paid: true }, { id: 2, item: 'Poha', price: 40, paid: false }];
const source = { path: '/mock/orders', method: 'GET' as const, response: ORDERS };

const STATIONS: Station[] = [
  { id: 'write', name: 'Write the reply', line: 'main', x: 90, y: 250, side: 'below', title: 'Write the JSON your API will send', text: 'Type it, build it field by field, or start from a template. MockFlow checks it as you go.', sample: `[\n${ORDERS.map(o => '  ' + JSON.stringify(o).replace(/([:,])(?=")/g, '$1 ').replace(/:(?=\S)/g, ': ')).join(',\n')}\n]`, json: true },
  { id: 'url', name: 'Get a URL', line: 'main', x: 400, y: 250, side: 'below-left', title: 'Save it and the URL is live', text: 'Pick the method and status code. Anything that can make an HTTP request can call it straight away.', sample: snippet('cURL', source) },
  { id: 'connect', name: 'Connect your app', line: 'main', x: 620, y: 170, side: 'below', title: 'Point your frontend at the route', text: 'Your code does what it will do in production: fetch, wait, render.', sample: snippet('fetch', source) },
  { id: 'watch', name: 'Watch requests', line: 'main', x: 850, y: 170, side: 'above', title: 'See every request that arrives', text: 'Headers, body, status and timing are logged for each call. Replay one when you need to see it again.', sample: 'GET   /mock/orders     200   3 ms\nPOST  /mock/orders     201   4 ms\nGET   /mock/orders/2   200   2 ms\nGET   /mock/orders/9   404   2 ms' },
  { id: 'switch', name: 'Switch over', line: 'main', x: 1050, y: 170, side: 'below', title: 'Swap in the real API', text: 'When the backend arrives, change the base URL. The rest of your code stays as it is.', sample: '# .env\n- API_URL=https://mockflow-backend.onrender.com/mock\n+ API_URL=https://api.yourcompany.com' },
  { id: 'openapi', name: 'OpenAPI file', line: 'import', x: 90, y: 90, side: 'above', title: 'Bring an OpenAPI or Swagger file', text: 'Every operation becomes a route, with a reply made from its examples and schema. Choose which ones to create.', sample: 'paths:\n  /orders/{orderId}:\n    get:\n      responses:\n        "200":\n          $ref: "#/components/responses/Order"' },
  { id: 'samples', name: 'Sample records', line: 'import', x: 230, y: 90, side: 'above', title: 'Fill it with believable data', text: 'Generate up to 50 users, products, orders, comments or posts in one go.', sample: '{\n  "customer": "Emma Garcia",\n  "items": 3,\n  "total": 412.5,\n  "status": "shipped"\n}', json: true },
  { id: 'delays', name: 'Delays', line: 'trouble', x: 530, y: 330, side: 'below', title: 'Make it slow on purpose', text: 'Hold the reply for as long as you like and find out whether your loading state is any good.', sample: 'GET /mock/orders\nDelay   3000 ms\n\n200 OK after 3004 ms' },
  { id: 'flaky', name: 'Random failures', line: 'trouble', x: 665, y: 330, side: 'below', title: 'Make it fail some of the time', text: 'Set a failure rate, say one request in four, and check that your retries work.', sample: 'Failure rate   25%\n\n200  200  503  200\n200  503  200  200' },
  { id: 'snippets', name: 'Code snippets', line: 'code', x: 760, y: 90, side: 'above', title: 'Copy the call, ready to paste', text: 'fetch, Axios, a React hook, cURL or Python, already filled in with your route.', sample: snippet('Axios', source) },
  { id: 'types', name: 'TypeScript types', line: 'code', x: 910, y: 90, side: 'above', title: 'Get types from the JSON', text: 'MockFlow reads your reply and writes the interfaces, with optional fields and nested types worked out.', sample: toTypeScript(source.path, ORDERS) },
];

const LINE_COLOR: Record<Line, string> = { main: 'var(--ink)', import: '#2f6fd6', trouble: '#d23a29', code: '#1f9159' };
const TRACKS: { line: Line; d: string; width: number }[] = [
  { line: 'import', d: 'M90 90H240L400 250', width: 9 },
  { line: 'trouble', d: 'M400 250L480 330H690L850 170', width: 9 },
  { line: 'code', d: 'M620 170L700 90H970L1050 170', width: 9 },
  { line: 'main', d: 'M90 250H470L550 170H1050', width: 13 },
];

const RouteMap = () => {
  const [activeId, setActiveId] = useState('write');
  const active = STATIONS.find(s => s.id === activeId)!;

  const onKey = (e: KeyboardEvent, id: string) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setActiveId(id); }
  };

  return (
    <>
      <div className="hidden lg:block">
        <svg viewBox="20 30 1110 350" className="w-full" role="group" aria-label="Route map. Choose a station to read about it.">
          {TRACKS.map(t => (
            <path key={t.line} d={t.d} fill="none" stroke={LINE_COLOR[t.line]} strokeWidth={t.width} strokeLinejoin="round" strokeLinecap="round" />
          ))}
          {STATIONS.map(s => {
            const on = s.id === activeId;
            const main = s.line === 'main';
            return (
              <g key={s.id} role="button" tabIndex={0} aria-pressed={on} aria-label={s.name} onClick={() => setActiveId(s.id)} onKeyDown={e => onKey(e, s.id)} className="group cursor-pointer outline-none">
                <rect x={s.x - 72} y={s.side === 'above' ? s.y - 50 : s.y - 18} width="144" height="68" fill="transparent" />
                <circle cx={s.x} cy={s.y} r={main ? 15 : 11} fill={on ? '#ffcb05' : 'var(--ground)'} stroke={LINE_COLOR[s.line]} strokeWidth="5" className="transition-[fill] group-hover:fill-[#ffcb05] group-focus-visible:fill-[#ffcb05]" />
                <text x={s.side === 'below-left' ? s.x + 6 : s.x} y={s.side === 'above' ? s.y - 26 : s.y + 40} textAnchor={s.side === 'below-left' ? 'end' : 'middle'} fill="var(--ink)" fontSize={main ? 19 : 17} fontWeight={on || main ? 600 : 500}
                  className="group-hover:underline group-focus-visible:underline">{s.name}</text>
              </g>
            );
          })}
        </svg>
        <div key={active.id} className="rise mt-4 grid min-h-56 grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start gap-10" aria-live="polite">
          <div className="pt-2">
            <h3 className="font-sign text-4xl leading-[1.05] font-semibold">{active.title}</h3>
            <p className="mt-3 max-w-[46ch] text-lg text-ink-2">{active.text}</p>
          </div>
          <Sample station={active} />
        </div>
      </div>

      <ol className="lg:hidden">
        {STATIONS.filter(s => s.line === 'main').map((s, i, all) => {
          const branch = STATIONS.filter(b => b.line === ({ write: 'import', url: 'trouble', connect: 'code' } as Record<string, Line>)[s.id]);
          return (
            <li key={s.id} className="relative pb-9 pl-11 last:pb-0">
              {i < all.length - 1 && <span className="absolute top-3 bottom-[-0.75rem] left-[10px] w-[7px] bg-ink" aria-hidden="true" />}
              <span className="absolute top-1 left-0 h-[27px] w-[27px] rounded-full border-[5px] border-ink bg-sign" aria-hidden="true" />
              <h3 className="font-sign text-2xl leading-tight font-semibold">{s.title}</h3>
              <p className="mt-1 text-ink-2">{s.text}</p>
              {branch.length > 0 && (
                <ul className="mt-4 space-y-3 border-l-[5px] pl-4" style={{ borderColor: LINE_COLOR[branch[0].line] }}>
                  {branch.map(b => <li key={b.id}><h4 className="font-semibold">{b.title}</h4><p className="text-ink-2">{b.text}</p></li>)}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </>
  );
};

const Sample = ({ station }: { station: Station }) =>
  station.json
    ? <pre className="code max-h-64" dangerouslySetInnerHTML={{ __html: highlightJson(station.sample) }} />
    : <pre className="code max-h-64">{station.sample}</pre>;

export default RouteMap;
