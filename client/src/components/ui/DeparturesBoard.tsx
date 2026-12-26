import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import FlapText from './FlapText';

export interface BoardRow {
  method: string;
  path: string;
  delay: number;
  status: number;
  remark: string;
}

interface DeparturesBoardProps {
  title: string;
  rows: (BoardRow | null)[];
  remarkLabel?: string;
  onRowClick?: (index: number) => void;
  children?: ReactNode;
}

/* How many cells each column gets. Zero hides the column. */
const LAYOUTS = {
  wide: { method: 6, route: 24, delay: 6, status: 3, remark: 10, gap: 18 },
  mid: { method: 6, route: 22, delay: 6, status: 3, remark: 0, gap: 14 },
  narrow: { method: 4, route: 14, delay: 0, status: 3, remark: 0, gap: 10 },
};
const CELL_GAP = 2;

const METHOD_INK: Record<string, string> = {
  GET: 'text-[#7ddba9]', POST: 'text-[#a3c4ff]', PUT: 'text-[#ffc56b]', PATCH: 'text-[#cfb0f7]', DELETE: 'text-[#ff9f92]',
};
const SHORT_METHOD: Record<string, string> = { PATCH: 'PTCH', DELETE: 'DEL' };

const statusInk = (status: number) => (status >= 400 ? 'text-[#ff9f92]' : status >= 300 ? 'text-[#ffc56b]' : 'text-[#7ddba9]');

export const delayText = (ms: number) => (ms > 9999 ? `${(ms / 1000).toFixed(1)}S` : `${ms}MS`);

export const plannedRemark = (delay: number, status: number) =>
  status >= 500 ? 'CANCELLED' : status >= 400 ? 'REFUSED' : delay >= 1000 ? 'DELAYED' : 'ON TIME';

const clock = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

const DeparturesBoard = ({ title, rows, remarkLabel = 'Remarks', onRowClick, children }: DeparturesBoardProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(1000);
  const [time, setTime] = useState(clock);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    setWidth(el.clientWidth);
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setTime(clock()), 5000);
    return () => clearInterval(timer);
  }, []);

  const layout = LAYOUTS[width >= 820 ? 'wide' : width >= 540 ? 'mid' : 'narrow'];
  const columns = [layout.method, layout.route, layout.delay, layout.status, layout.remark].filter(Boolean);
  const cells = columns.reduce((a, b) => a + b, 0);
  const free = width - (columns.length - 1) * layout.gap - (cells - columns.length) * CELL_GAP;
  const cell = Math.min(Math.floor((free / cells) * 10) / 10, 22);
  const style = {
    '--flap-w': `${cell}px`,
    '--flap-h': `${Math.round(cell * 1.62)}px`,
    fontSize: `${(cell * 1.32).toFixed(1)}px`,
  } as CSSProperties;

  const head = 'pb-2 text-left text-sm font-normal text-chalk-2';
  const pad = { paddingRight: layout.gap };

  return (
    <section aria-label={title} className="rounded-[6px] bg-board p-4 text-chalk sm:p-6">
      <header className="mb-4 flex items-center justify-between gap-4">
        <h2 className="font-sign text-2xl leading-none font-semibold text-sign sm:text-3xl">{title}</h2>
        <span className="font-sign text-2xl leading-none font-semibold tabular-nums sm:text-3xl">{time}</span>
      </header>

      <div ref={ref} className="overflow-hidden">
        <table className="border-collapse" style={style}>
          <thead>
            <tr>
              <th scope="col" className={head}>Method</th>
              <th scope="col" className={head}>Route</th>
              {layout.delay > 0 && <th scope="col" className={head}>Delay</th>}
              <th scope="col" className={head}>Status</th>
              {layout.remark > 0 && <th scope="col" className={head}>{remarkLabel}</th>}
            </tr>
          </thead>
          <tbody className="font-sign font-semibold">
            {rows.map((row, i) => {
              const method = row ? (layout.method < 6 ? SHORT_METHOD[row.method] ?? row.method : row.method) : '';
              return (
                <tr
                  key={i}
                  onClick={row && onRowClick ? () => onRowClick(i) : undefined}
                  className={row && onRowClick ? 'cursor-pointer hover:brightness-125' : undefined}
                >
                  <td className="py-[3px] leading-none" style={pad}><FlapText text={method} cells={layout.method} wait={i * 2} className={METHOD_INK[row?.method ?? '']} /></td>
                  <td className="py-[3px] leading-none" style={pad}><FlapText text={row?.path ?? ''} cells={layout.route} wait={i * 2} /></td>
                  {layout.delay > 0 && <td className="py-[3px] leading-none" style={pad}><FlapText text={row ? delayText(row.delay) : ''} cells={layout.delay} wait={i * 2} /></td>}
                  <td className="py-[3px] leading-none" style={layout.remark ? pad : undefined}><FlapText text={row ? String(row.status) : ''} cells={layout.status} wait={i * 2} className={row ? statusInk(row.status) : ''} /></td>
                  {layout.remark > 0 && <td className="py-[3px] leading-none"><FlapText text={row?.remark ?? ''} cells={layout.remark} wait={i * 2} className="text-sign" /></td>}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {children}
    </section>
  );
};

export default DeparturesBoard;
