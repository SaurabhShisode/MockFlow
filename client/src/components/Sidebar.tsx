import { Activity, Boxes, ChevronRight, Command, Home, List, Menu, Plus, Settings, X } from 'lucide-react'
import { JSX, useState } from 'react'

type Page = 'home' | 'create' | 'mocks' | 'logs' | 'analytics' | 'settings'
interface SidebarProps { activePage: Page; setActivePage: (page: Page) => void; onOpenPalette?: () => void }

const menu: { id: Page; label: string; icon: JSX.Element; group: string }[] = [
  { id: 'home', label: 'Overview', icon: <Home size={17} />, group: 'WORKSPACE' },
  { id: 'mocks', label: 'Endpoints', icon: <Boxes size={17} />, group: 'WORKSPACE' },
  { id: 'create', label: 'New endpoint', icon: <Plus size={17} />, group: 'WORKSPACE' },
  { id: 'logs', label: 'Request logs', icon: <List size={17} />, group: 'OBSERVE' },
  { id: 'analytics', label: 'Analytics', icon: <Activity size={17} />, group: 'OBSERVE' },
  { id: 'settings', label: 'Settings', icon: <Settings size={17} />, group: 'PREFERENCES' },
]

function Sidebar({ activePage, setActivePage, onOpenPalette }: SidebarProps) {
  const [mobileOpen, setMobileOpen] = useState(false)
  const navigate = (page: Page) => { setActivePage(page); setMobileOpen(false) }
  const content = <>
    <div className="mb-7 flex items-center gap-2 px-2"><svg className="h-8 w-8 text-indigo-700" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 9l3 3-3 3m5 0h3M5 21h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2z" /></svg><strong className="font-sans text-lg font-semibold text-slate-800">MockFlow</strong></div>
    <button className="mb-6 mx-0.5 flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3 py-2.5 text-xs text-slate-500" onClick={onOpenPalette}><span className="flex items-center gap-2"><Command size={14} /> Quick search</span><kbd className="rounded border border-slate-200 bg-white px-1.5 py-0.5 font-mono text-[10px] text-slate-400">⌘ K</kbd></button>
    {['WORKSPACE', 'OBSERVE', 'PREFERENCES'].map(group => <div className="mb-5" key={group}>
      <div className="mb-2 px-3 text-[9px] font-bold tracking-[1.1px] text-slate-400">{group}</div>
      {menu.filter(item => item.group === group).map(item => <button key={item.id} onClick={() => navigate(item.id)} className={`flex h-[38px] w-full cursor-pointer items-center gap-3 rounded-md px-3 text-left text-xs transition-colors ${activePage === item.id ? 'bg-[#eef3fb] font-semibold text-[#284a7c]' : 'text-slate-500 hover:bg-slate-50 hover:text-slate-700'}`}>
        {item.icon}<span>{item.label}</span>{activePage === item.id && <ChevronRight size={14} className="ml-auto" />}
      </button>)}
    </div>)}
    <div className="mt-auto border-t border-slate-100 px-2 pt-3"><div className="flex items-center gap-2 py-2 pb-4 text-[11px] text-slate-500"><i className="h-[7px] w-[7px] rounded-full bg-emerald-500 ring-[3px] ring-emerald-50"/>Mock server ready</div><a className="flex justify-between py-2 text-[11px] text-slate-400 no-underline hover:text-blue-700" href="https://github.com/SaurabhShisode" target="_blank" rel="noreferrer">GitHub <span>↗</span></a></div>
  </>
  return <>
    <button className="fixed left-3 top-3 z-30 grid h-9 w-9 place-items-center rounded-md border border-slate-200 bg-white text-slate-600 md:hidden" onClick={() => setMobileOpen(true)} aria-label="Open navigation"><Menu size={20} /></button>
    <aside className="hidden min-h-screen w-[248px] shrink-0 flex-col border-r border-slate-200 bg-white px-4 py-[26px] text-slate-600 md:flex">{content}</aside>
    {mobileOpen && <div className="fixed inset-0 z-50 bg-slate-900/40 md:hidden" onClick={() => setMobileOpen(false)}><aside className="relative flex min-h-screen w-[255px] flex-col bg-white px-4 py-[26px] shadow-xl" onClick={e => e.stopPropagation()}><button className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded bg-slate-100 text-slate-600" onClick={() => setMobileOpen(false)}><X size={18} /></button>{content}</aside></div>}
  </>
}
export default Sidebar
