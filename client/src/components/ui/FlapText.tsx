import { memo, useEffect, useRef, useState } from 'react';

const DRUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789/-:';
const TICK_MS = 50;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const fit = (text: string, cells: number) =>
  text.length > cells ? `${text.slice(0, cells - 1)}…` : text.padEnd(cells);

interface FlapTextProps {
  text: string;
  cells: number;
  className?: string;
  /** Ticks to wait before turning, so rows can ripple. */
  wait?: number;
}

/** A row of split-flap cells. Only cells whose character changes turn over. */
const FlapText = memo(({ text, cells, className = '', wait = 0 }: FlapTextProps) => {
  const [shown, setShown] = useState(() => fit(reducedMotion() ? text : '', cells));
  const shownRef = useRef(shown);

  useEffect(() => {
    const put = (next: string) => { shownRef.current = next; setShown(next); };
    const from = fit(shownRef.current, cells);
    const to = fit(text, cells);
    if (reducedMotion() || from === to) { put(to); return; }

    let tick = -wait;
    const timer = setInterval(() => {
      tick++;
      if (tick <= 0) return;
      let settled = true;
      let next = '';
      for (let i = 0; i < cells; i++) {
        const turns = 3 + Math.floor(i * 0.5);
        if (from[i] === to[i] || tick >= turns) next += to[i];
        else { settled = false; next += DRUM[Math.floor(Math.random() * DRUM.length)]; }
      }
      put(next);
      if (settled) clearInterval(timer);
    }, TICK_MS);
    return () => clearInterval(timer);
  }, [text, cells, wait]);

  // The board can change size before the next tick, so never draw more cells than fit now.
  const drawn = shown.length === cells ? shown : fit(shown.trimEnd(), cells);

  return (
    <span className={`relative inline-flex gap-[2px] ${className}`}>
      <span className="sr-only">{text}</span>
      {[...drawn].map((char, i) => (
        <span key={i} className="flap" aria-hidden="true"><i key={char}>{char}</i></span>
      ))}
    </span>
  );
});

export default FlapText;
