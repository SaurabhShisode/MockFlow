import type { ReactNode } from 'react';
import { RotateCw } from 'lucide-react';

/** A plain message where content would be. */
export const Notice = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <div className="rounded-[6px] border-2 border-dashed border-line px-6 py-12 text-center">
    <h2 className="section-title">{title}</h2>
    {children && <p className="mx-auto mt-1.5 max-w-[52ch] text-ink-2">{children}</p>}
    {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
  </div>
);

export const LoadError = ({ message, onRetry }: { message: string; onRetry: () => void }) => (
  <Notice title="This didn’t load" action={<button type="button" className="btn btn-line" onClick={onRetry}><RotateCw size={16} aria-hidden="true" /> Try again</button>}>
    {message}
  </Notice>
);

export const LoadingRows = ({ rows = 5, label }: { rows?: number; label: string }) => (
  <div role="status" className="sheet divide-y divide-line">
    <span className="sr-only">{label}</span>
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="flex h-16 animate-pulse items-center gap-4 px-5">
        <span className="h-6 w-16 rounded-[3px] bg-well" />
        <span className="h-4 rounded-[3px] bg-well" style={{ width: `${40 - (i % 3) * 9}%` }} />
        <span className="ml-auto h-4 w-14 rounded-[3px] bg-well" />
      </div>
    ))}
  </div>
);
