import { useEffect, useState } from 'react';
import { LogOut, Menu, Plus, Search, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useWorkspace, type ServerState } from '../context/WorkspaceContext';
import type { Page } from '../lib/types';
import { hrefFor } from '../lib/useRoute';
import { Logo } from './ui/Logo';
import ThemeToggle from './ui/ThemeToggle';

const STOPS: { page: Page; label: string }[] = [
  { page: 'home', label: 'Overview' },
  { page: 'mocks', label: 'Endpoints' },
  { page: 'logs', label: 'Request logs' },
  { page: 'analytics', label: 'Analytics' },
  { page: 'settings', label: 'Settings' },
];

const SERVER: Record<ServerState, { label: string; dot: string }> = {
  checking: { label: 'Waking the mock server', dot: 'bg-caution animate-pulse' },
  up: { label: 'Mock server is up', dot: 'bg-go' },
  down: { label: 'Mock server isn’t answering', dot: 'bg-stop' },
};

interface SidebarProps {
  page: Page;
  editing: boolean;
  onOpenPalette: () => void;
}

const Sidebar = ({ page, editing, onOpenPalette }: SidebarProps) => {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const { server } = useWorkspace();
  const isMac = /Mac|iPhone|iPad/.test(navigator.userAgent);
  // Editing an endpoint belongs to the Endpoints stop. A new one has its own button.
  const current: Page = editing ? 'mocks' : page;

  useEffect(() => { setOpen(false); }, [page, editing]);

  return (
    <>
      <div className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-panel px-4 py-2.5 md:hidden">
        <a href={hrefFor('home')} className="text-ink"><Logo /></a>
        <button type="button" className="btn-icon" onClick={() => setOpen(o => !o)} aria-expanded={open} aria-controls="sidebar" aria-label={open ? 'Close menu' : 'Open menu'}>
          {open ? <X size={22} /> : <Menu size={22} />}
        </button>
      </div>

      <aside
        id="sidebar"
        className={`${open ? 'flex' : 'hidden'} fixed inset-x-0 top-[57px] bottom-0 z-20 flex-col overflow-y-auto border-line bg-panel px-4 py-5 md:sticky md:top-0 md:flex md:h-dvh md:border-r md:py-7`}
      >
        <a href={hrefFor('home')} className="mb-7 hidden px-1 text-ink md:block"><Logo /></a>

        <a href={hrefFor('create')} className="btn btn-sign h-11"><Plus size={18} aria-hidden="true" /> New endpoint</a>
        <button type="button" onClick={() => { setOpen(false); onOpenPalette(); }} className="btn btn-line mt-2 h-11 justify-between px-3 font-normal text-muted">
          <span className="flex items-center gap-2"><Search size={16} aria-hidden="true" /> Search</span>
          <kbd className="kbd">{isMac ? '⌘K' : 'Ctrl K'}</kbd>
        </button>

        {/* The menu is a stretch of track. The stop you are at is lit. */}
        <nav aria-label="Workspace" className="relative mt-7">
          <span className="absolute top-5 bottom-5 left-[14px] w-[6px] bg-ink" aria-hidden="true" />
          <ul>
            {STOPS.map(stop => {
              const on = stop.page === current;
              return (
                <li key={stop.page}>
                  <a href={hrefFor(stop.page)} aria-current={on ? 'page' : undefined} className={`group relative flex h-11 items-center gap-3.5 rounded-[4px] pr-3 pl-1.5 ${on ? 'font-semibold text-ink' : 'text-ink-2 hover:text-ink'}`}>
                    <span className={`grid h-[22px] w-[22px] shrink-0 place-items-center rounded-full border-[5px] border-ink transition-colors ${on ? 'bg-sign' : 'bg-panel group-hover:bg-sign'}`} aria-hidden="true" />
                    {stop.label}
                  </a>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="mt-auto pt-8">
          <p className="mb-4 flex items-center gap-2.5 px-1 text-sm text-muted" role="status">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${SERVER[server].dot}`} aria-hidden="true" />{SERVER[server].label}
          </p>
          <div className="flex items-center gap-2 border-t border-line pt-4">
            {user?.photoURL && <img src={user.photoURL} alt="" className="h-8 w-8 rounded-full" referrerPolicy="no-referrer" />}
            <span className="min-w-0 flex-1 truncate text-sm font-medium">{user?.displayName || user?.email || 'Signed in'}</span>
            <ThemeToggle />
            <button type="button" className="btn-icon" onClick={logout} aria-label="Sign out" title="Sign out"><LogOut size={18} /></button>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
