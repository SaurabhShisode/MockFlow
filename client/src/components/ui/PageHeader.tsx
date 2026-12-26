import type { ReactNode } from 'react';

const PageHeader = ({ title, children, action }: { title: string; children?: ReactNode; action?: ReactNode }) => (
  <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
    <div>
      <h1 className="page-title">{title}</h1>
      {children && <p className="mt-2.5 max-w-[60ch] text-ink-2">{children}</p>}
    </div>
    {action && <div className="flex flex-wrap gap-2">{action}</div>}
  </header>
);

export default PageHeader;
