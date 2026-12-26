import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { useWorkspace } from '../context/WorkspaceContext';
import { editHref, hrefFor } from '../lib/useRoute';
import { MethodBadge } from './ui/badges';

interface Item {
  id: string;
  group: string;
  label: string;
  href: string;
  method?: string;
}

const PLACES: Item[] = [
  { id: 'new', group: 'Go to', label: 'New endpoint', href: hrefFor('create') },
  { id: 'home', group: 'Go to', label: 'Overview', href: hrefFor('home') },
  { id: 'mocks', group: 'Go to', label: 'Endpoints', href: hrefFor('mocks') },
  { id: 'logs', group: 'Go to', label: 'Request logs', href: hrefFor('logs') },
  { id: 'analytics', group: 'Go to', label: 'Analytics', href: hrefFor('analytics') },
  { id: 'settings', group: 'Go to', label: 'Settings', href: hrefFor('settings') },
  { id: 'welcome', group: 'Go to', label: 'Landing page', href: '#/welcome' },
];

const CommandPalette = ({ onClose, go }: { onClose: () => void; go: (href: string) => void }) => {
  const { mocks } = useWorkspace();
  const [query, setQuery] = useState('');
  const [index, setIndex] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = dialog.current;
    el?.showModal();
    return () => el?.close();
  }, []);

  const items = useMemo(() => {
    const all: Item[] = [...PLACES, ...mocks.map(m => ({ id: m._id, group: 'Edit endpoint', label: m.path, href: editHref(m._id), method: m.method }))];
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return all.filter(item => words.every(w => `${item.method ?? ''} ${item.label}`.toLowerCase().includes(w)));
  }, [mocks, query]);

  useEffect(() => { setIndex(0); }, [query]);
  useEffect(() => { list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }, [index]);

  const open = (item?: Item) => {
    if (!item) return;
    go(item.href);
    onClose();
  };

  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      setIndex(i => Math.min(items.length - 1, Math.max(0, i + (e.key === 'ArrowDown' ? 1 : -1))));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      open(items[index]);
    }
  };

  return (
    <dialog
      ref={dialog}
      aria-label="Search"
      onCancel={e => { e.preventDefault(); onClose(); }}
      onMouseDown={e => { if (e.target === dialog.current) onClose(); }}
      className="mx-auto mt-[12vh] w-[calc(100%-2rem)] max-w-xl rounded-[6px] bg-panel p-0 text-ink shadow-2xl backdrop:bg-[#0c1014]/60"
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search size={18} className="text-muted" aria-hidden="true" />
        <input
          autoFocus
          className="h-14 flex-1 bg-transparent text-lg outline-none placeholder:text-muted"
          placeholder="Find a page or endpoint"
          role="combobox"
          aria-expanded="true"
          aria-controls="palette-list"
          aria-activedescendant={items[index] && `palette-${items[index].id}`}
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={onKeyDown}
        />
        <kbd className="kbd">Esc</kbd>
      </div>
      <div ref={list} id="palette-list" role="listbox" aria-label="Results" className="max-h-[52vh] overflow-y-auto p-2">
        {!items.length && <p className="px-3 py-8 text-center text-ink-2">Nothing matches “{query}”.</p>}
        {items.map((item, i) => (
          <div key={item.id}>
            {item.group !== items[i - 1]?.group && <p className="px-3 pt-3 pb-1 text-sm text-muted" role="presentation">{item.group}</p>}
            <div
              id={`palette-${item.id}`}
              role="option"
              aria-selected={i === index}
              onClick={() => open(item)}
              onPointerMove={() => setIndex(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-[4px] px-3 py-2.5 ${i === index ? 'bg-sign text-coal' : ''}`}
            >
              {item.method && <MethodBadge method={item.method} />}
              <span className={`min-w-0 flex-1 truncate ${item.method ? 'font-mono text-sm' : 'font-medium'}`}>{item.label}</span>
              {i === index && <ArrowRight size={17} aria-hidden="true" />}
            </div>
          </div>
        ))}
      </div>
    </dialog>
  );
};

export default CommandPalette;
