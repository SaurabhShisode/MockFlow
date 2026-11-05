import { useState, useEffect, useRef, useMemo } from 'react';
import {
    Search,
    Home,
    PlusCircle,
    List,
    ScrollText,
    Settings,
    Pencil,
    ArrowRight,
    Command,
    BarChart3
} from 'lucide-react';

interface Mock {
    _id: string;
    path: string;
    method: string;
    status: number;
    response: any;
    delay: number;
    isDynamic?: boolean;
}

interface CommandPaletteProps {
    isOpen: boolean;
    onClose: () => void;
    onNavigate: (page: string) => void;
    onEditMock?: (mock: Mock) => void;
    mocks: Mock[];
}

interface PaletteItem {
    id: string;
    label: string;
    category: 'Pages' | 'Actions' | 'Mocks';
    icon: React.ReactNode;
    action: () => void;
    subtitle?: string;
    badge?: string;
}

const methodBadgeColor = (m: string) => {
    switch (m) {
        case 'GET': return 'bg-emerald-50 text-emerald-700 border border-emerald-100';
        case 'POST': return 'bg-indigo-50 text-indigo-700 border border-indigo-100';
        case 'PUT': return 'bg-amber-50 text-amber-700 border border-amber-100';
        case 'DELETE': return 'bg-rose-50 text-rose-700 border border-rose-100';
        default: return 'bg-indigo-500/20 text-indigo-700';
    }
};

const CommandPalette = ({ isOpen, onClose, onNavigate, onEditMock, mocks }: CommandPaletteProps) => {
    const [query, setQuery] = useState('');
    const [selectedIndex, setSelectedIndex] = useState(0);
    const inputRef = useRef<HTMLInputElement>(null);
    const listRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 50);
        }
    }, [isOpen]);

    const allItems: PaletteItem[] = useMemo(() => {
        const pages: PaletteItem[] = [
            { id: 'page-home', label: 'Overview', category: 'Pages', icon: <Home className="w-4 h-4" />, action: () => { onNavigate('home'); onClose(); } },
            { id: 'page-mocks', label: 'Endpoints', category: 'Pages', icon: <List className="w-4 h-4" />, action: () => { onNavigate('mocks'); onClose(); } },
            { id: 'page-logs', label: 'Request Logs', category: 'Pages', icon: <ScrollText className="w-4 h-4" />, action: () => { onNavigate('logs'); onClose(); } },
            { id: 'page-analytics', label: 'Analytics', category: 'Pages', icon: <BarChart3 className="w-4 h-4" />, action: () => { onNavigate('analytics'); onClose(); } },
            { id: 'page-settings', label: 'Settings', category: 'Pages', icon: <Settings className="w-4 h-4" />, action: () => { onNavigate('settings'); onClose(); } },
        ];

        const actions: PaletteItem[] = [
            { id: 'action-new', label: 'New endpoint', category: 'Actions', icon: <PlusCircle className="w-4 h-4 text-indigo-700" />, subtitle: 'Create a new mock API route', action: () => { onNavigate('create'); onClose(); } },
        ];

        const mockItems: PaletteItem[] = mocks.map(mock => ({
            id: `mock-${mock._id}`,
            label: mock.path,
            category: 'Mocks' as const,
            icon: <Pencil className="w-4 h-4" />,
            badge: mock.method,
            subtitle: `Status ${mock.status} • ${mock.isDynamic ? 'Dynamic' : 'Static'}`,
            action: () => {
                if (onEditMock) onEditMock(mock);
                onClose();
            }
        }));

        return [...pages, ...actions, ...mockItems];
    }, [mocks, onNavigate, onEditMock, onClose]);

    const filtered = useMemo(() => {
        if (!query.trim()) return allItems;
        const q = query.toLowerCase();
        return allItems.filter(item =>
            item.label.toLowerCase().includes(q) ||
            item.subtitle?.toLowerCase().includes(q) ||
            item.badge?.toLowerCase().includes(q) ||
            item.category.toLowerCase().includes(q)
        );
    }, [allItems, query]);

    useEffect(() => {
        setSelectedIndex(0);
    }, [query]);

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex(prev => Math.min(prev + 1, filtered.length - 1));
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex(prev => Math.max(prev - 1, 0));
        } else if (e.key === 'Enter' && filtered[selectedIndex]) {
            e.preventDefault();
            filtered[selectedIndex].action();
        } else if (e.key === 'Escape') {
            onClose();
        }
    };

    useEffect(() => {
        if (listRef.current) {
            const selected = listRef.current.querySelector('[data-selected="true"]');
            selected?.scrollIntoView({ block: 'nearest' });
        }
    }, [selectedIndex]);

    if (!isOpen) return null;

    const grouped = filtered.reduce<Record<string, PaletteItem[]>>((acc, item) => {
        if (!acc[item.category]) acc[item.category] = [];
        acc[item.category].push(item);
        return acc;
    }, {});

    let flatIndex = -1;

    return (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/25 px-4 pt-[12vh] backdrop-blur-[2px]" onClick={onClose}>

            <div
                className="relative w-full max-w-xl overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/15 animate-paletteIn"
                onClick={e => e.stopPropagation()}
            >
                <div className="flex items-center gap-3 border-b border-slate-100 px-4 py-3.5">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-indigo-50 text-indigo-700"><Search className="h-4 w-4" /></div>
                    <input
                        ref={inputRef}
                        type="text"
                        value={query}
                        onChange={e => setQuery(e.target.value)}
                        onKeyDown={handleKeyDown}
                        placeholder="Search mocks, pages, actions..."
                        className="flex-1 bg-transparent text-slate-800 text-sm outline-none placeholder:text-slate-500"
                    />
                    <kbd className="hidden md:inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-slate-50 border border-slate-200 text-[10px] text-slate-500 font-mono">
                        ESC
                    </kbd>
                </div>

                <div ref={listRef} className="max-h-[55vh] overflow-y-auto p-2.5">
                    {filtered.length === 0 ? (
                        <div className="text-center py-8 text-slate-500 text-sm">
                            No results for "{query}"
                        </div>
                    ) : (
                        Object.entries(grouped).map(([category, items]) => (
                            <div key={category} className="mb-3">
                                <div className="px-2 py-2 text-[10px] font-semibold uppercase tracking-[.12em] text-slate-400">
                                    {category}
                                </div>
                                {items.map(item => {
                                    flatIndex++;
                                    const isSelected = flatIndex === selectedIndex;
                                    const currentIndex = flatIndex;
                                    return (
                                        <button
                                            key={item.id}
                                            data-selected={isSelected}
                                            onClick={item.action}
                                            onMouseEnter={() => setSelectedIndex(currentIndex)}
                                            className={`w-full flex items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors cursor-pointer ${isSelected ? 'bg-indigo-50 text-indigo-900 ring-1 ring-inset ring-indigo-100' : 'text-slate-600 hover:bg-slate-50'
                                                }`}
                                        >
                                            <span className={`shrink-0 ${isSelected ? 'text-indigo-700' : 'text-slate-500'}`}>{item.icon}</span>
                                            <div className="flex-1 min-w-0">
                                                <div className="flex items-center gap-2">
                                                    {item.badge && (
                                                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold ${methodBadgeColor(item.badge)}`}>
                                                            {item.badge}
                                                        </span>
                                                    )}
                                                    <span className="text-sm truncate">{item.label}</span>
                                                </div>
                                                {item.subtitle && (
                                                    <span className="text-[11px] text-slate-500 truncate block">{item.subtitle}</span>
                                                )}
                                            </div>
                                            <ArrowRight className={`w-3.5 h-3.5 shrink-0 transition-opacity ${isSelected ? 'opacity-100 text-indigo-700' : 'opacity-0'}`} />
                                        </button>
                                    );
                                })}
                            </div>
                        ))
                    )}
                </div>

                <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-[10px] text-slate-500">
                    <div className="flex items-center gap-3">
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-slate-50 border border-slate-200 font-mono">↑↓</kbd> navigate</span>
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-slate-50 border border-slate-200 font-mono">↵</kbd> select</span>
                        <span className="flex items-center gap-1"><kbd className="px-1 py-0.5 rounded bg-slate-50 border border-slate-200 font-mono">esc</kbd> close</span>
                    </div>
                    <span className="flex items-center gap-1"><Command className="w-3 h-3" />K to open</span>
                </div>
            </div>
        </div>
    );
};

export default CommandPalette;
