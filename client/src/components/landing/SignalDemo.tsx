import { useEffect, useState } from 'react';
import { RotateCw } from 'lucide-react';

type Aspect = 'go' | 'caution' | 'stop';

interface Scene { id: string; label: string; detail: string; aspect: Aspect; wait: number }

const SCENES: Scene[] = [
  { id: 'ok', label: 'All clear', detail: '200 straight away', aspect: 'go', wait: 250 },
  { id: 'slow', label: 'Slow', detail: '200 after 3 seconds', aspect: 'caution', wait: 3000 },
  { id: 'empty', label: 'Empty', detail: '200 with an empty list', aspect: 'caution', wait: 250 },
  { id: 'expired', label: 'Signed out', detail: '401 Unauthorized', aspect: 'stop', wait: 250 },
  { id: 'down', label: 'Down', detail: '503 Service Unavailable', aspect: 'stop', wait: 250 },
];

const LAMPS: { aspect: Aspect; on: string }[] = [
  { aspect: 'stop', on: '#ff4a36' },
  { aspect: 'caution', on: '#ffcb05' },
  { aspect: 'go', on: '#35d07f' },
];

const ORDERS = [['Masala chai', '₹20', 'Ready'], ['Poha', '₹40', 'Cooking'], ['Kachori', '₹30', 'Ready']];

const SignalDemo = () => {
  const [sceneId, setSceneId] = useState('ok');
  const [run, setRun] = useState(0);
  const [loading, setLoading] = useState(false);
  const scene = SCENES.find(s => s.id === sceneId)!;

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), scene.wait);
    return () => clearTimeout(timer);
  }, [scene, run]);

  const pick = (id: string) => { setSceneId(id); setRun(n => n + 1); };

  return (
    <div className="grid items-center gap-10 md:grid-cols-[auto_minmax(0,1fr)] lg:grid-cols-[auto_minmax(0,1fr)_minmax(0,24rem)] lg:gap-14">
      <div className="hidden flex-col items-center md:flex" aria-hidden="true">
        <div className="flex flex-col gap-3 rounded-[28px] bg-[#0f1418] p-4 ring-4 ring-[#2b343d]">
          {LAMPS.map(l => {
            const lit = l.aspect === scene.aspect;
            return <span key={l.aspect} className="h-14 w-14 rounded-full transition-[background-color,box-shadow] duration-200" style={{ backgroundColor: lit ? l.on : '#222b33', boxShadow: lit ? `0 0 32px ${l.on}88` : 'inset 0 3px 6px #0008' }} />;
          })}
        </div>
        <span className="h-24 w-3 bg-[#2b343d]" />
        <span className="h-3 w-16 bg-[#2b343d]" />
      </div>

      <div>
        <h2 className="font-sign text-5xl leading-[0.98] font-extrabold md:text-6xl">Test the bad days too</h2>
        <p className="mt-4 max-w-[48ch] text-lg text-ink-2">Real APIs are slow, empty and sometimes down. Set the signal and see what your users would.</p>
        <div className="mt-7 flex flex-wrap gap-2" role="group" aria-label="Choose what the API does">
          {SCENES.map(s => (
            <button key={s.id} type="button" aria-pressed={s.id === sceneId} onClick={() => pick(s.id)} className={`btn ${s.id === sceneId ? 'bg-ink text-ground' : 'btn-line'}`}>{s.label}</button>
          ))}
        </div>
        <p className="mt-4 font-mono text-sm text-muted">GET /mock/orders: {scene.detail}</p>
      </div>

      <div className="overflow-hidden rounded-[18px] bg-ground shadow-[0_0_0_6px_var(--ink)] md:col-span-2 lg:col-span-1">
        <div className="flex items-center justify-between px-5 pt-5 pb-3">
          <span className="text-xl font-semibold">Platform Canteen</span>
          <span className="text-sm text-muted">Sample app</span>
        </div>
        <div className="flex min-h-64 flex-col px-5 pb-5" aria-live="polite">
          {loading ? (
            <div role="status" className="space-y-3">
              <span className="sr-only">Loading orders</span>
              {[0, 1, 2].map(i => <div key={i} className="flex h-16 animate-pulse items-center justify-between rounded-[10px] bg-well px-4"><span className="h-4 w-28 rounded bg-line" /><span className="h-4 w-12 rounded bg-line" /></div>)}
            </div>
          ) : sceneId === 'empty' ? (
            <Message title="No orders yet" text="Order something and it will show up here." />
          ) : sceneId === 'expired' ? (
            <Message title="You’ve been signed out" text="Sign in again to see your orders." />
          ) : sceneId === 'down' ? (
            <Message title="The kitchen isn’t answering" text="Your orders are safe. Try again in a minute.">
              <button type="button" className="btn btn-line mt-4" onClick={() => setRun(n => n + 1)}><RotateCw size={16} aria-hidden="true" /> Try again</button>
            </Message>
          ) : (
            <ul className="rise space-y-3">
              {ORDERS.map(([name, price, state]) => (
                <li key={name} className="flex h-16 items-center justify-between rounded-[10px] bg-panel px-4">
                  <span><span className="block font-semibold">{name}</span><span className="text-sm text-muted">{state}</span></span>
                  <span className="font-semibold tabular-nums">{price}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

const Message = ({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) => (
  <div className="rise flex flex-1 flex-col items-center justify-center py-6 text-center">
    <p className="text-lg font-semibold">{title}</p>
    <p className="mt-1 max-w-[28ch] text-ink-2">{text}</p>
    {children}
  </div>
);

export default SignalDemo;
