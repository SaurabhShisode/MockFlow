import { useState, useRef, useEffect } from 'react'
import Sidebar from './components/Sidebar'
import Footer from './components/Footer'
import MockForm from './components/MockForm'
import MockList, { MockListRef } from './components/MockList'
import SidebarRequestLogs from './components/SidebarRequestLogs'
import PreferencesSection from './components/PreferencesSection'
import CommandPalette from './components/CommandPalette'
import MockTemplates from './components/MockTemplates'
import CollectionManager from './components/CollectionManager'
import MockDashboard from './components/MockDashboard'
import { ToastContainer, toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { useAuth } from './context/AuthContext'

import { LogOut, AlertTriangle, PlusCircle, ChevronRight } from 'lucide-react'
import { Activity } from 'lucide-react'
import ConfirmModal from './components/ConfirmModal'

type Page = 'home' | 'create' | 'mocks' | 'logs' | 'analytics' | 'settings'

function App() {
  const [activePage, setActivePage] = useState<Page>('home')
  const [showDeleteModal, setShowDeleteModal] = useState(false)

  const mockListRef = useRef<MockListRef | null>(null)

  const { user, loginWithGoogle, logout, loading, token } = useAuth()

  const handleMockCreated = () => {
    mockListRef.current?.fetchMocks()
  }

  const handlePageChange = async (page: Page) => {
    if (page !== 'create') setEditingMock(null)
    const protectedPages: Page[] = ['create', 'mocks', 'logs', 'analytics', 'settings']
    if (!user && protectedPages.includes(page)) {
      await loginWithGoogle()
      return
    }
    setActivePage(page)
  }

  const deleteAccount = async () => {
    if (!token) {
      toast.error('Not authenticated')
      return
    }
    try {
      const res = await fetch('https://mockflow-backend.onrender.com/user/delete', {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (!res.ok) {
        toast.error(data.error || 'Failed to delete account')
        return
      }

      toast.success('Account deleted')
      await logout()
      setShowDeleteModal(false)
      setActivePage('home')
    } catch (err) {
      toast.error('Error deleting account')
    }
  }


  const [pageKey, setPageKey] = useState(0)
  const [overviewStats, setOverviewStats] = useState<{ mocks: number; requests: number } | null>(null)
  const [editingMock, setEditingMock] = useState<any>(null)
  const [paletteOpen, setPaletteOpen] = useState(false)
  const [allMocks, setAllMocks] = useState<any[]>([])
  const [templateData, setTemplateData] = useState<any>(null)
  const [activeCollection, setActiveCollection] = useState<string | null>(null)
  const [collections, setCollections] = useState<any[]>([])


  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setPaletteOpen(prev => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  useEffect(() => {
    setPageKey(prev => prev + 1)
  }, [activePage])

  useEffect(() => {
    if (!user || !token) { setOverviewStats(null); return }
    const fetchStats = async () => {
      try {
        const mocksRes = await fetch('https://mockflow-backend.onrender.com/mocks', { headers: { Authorization: `Bearer ${token}` } })
        const mocksData = mocksRes.ok ? await mocksRes.json() : []
        const totalRequests = Array.isArray(mocksData) ? mocksData.reduce((sum: number, m: any) => sum + (m.accessCount || 0), 0) : 0
        setOverviewStats({ mocks: Array.isArray(mocksData) ? mocksData.length : 0, requests: totalRequests })
        if (Array.isArray(mocksData)) setAllMocks(mocksData)
      } catch {
        setOverviewStats(null)
      }
    }
    fetchStats()
  }, [user, token])

  useEffect(() => {
    if (!user || !token) { setCollections([]); return }
    const fetchCollections = async () => {
      try {
        const res = await fetch('https://mockflow-backend.onrender.com/collections', { headers: { Authorization: `Bearer ${token}` } })
        if (res.ok) setCollections(await res.json())
      } catch { /* silent */ }
    }
    fetchCollections()
  }, [user, token])

  return (
    <>
      <div className="flex min-h-screen bg-slate-50 text-slate-800">
        <Sidebar activePage={activePage} setActivePage={handlePageChange} onOpenPalette={() => setPaletteOpen(true)} />

        <main className="flex min-w-0 flex-1 flex-col overflow-y-auto px-4 pb-4 md:px-10">

          <div className="mb-8 flex min-h-[67px] items-center justify-end gap-4 border-b border-slate-200">
            {loading ? (
              <div aria-busy="true" aria-label="Loading account" className="flex items-center gap-3">
                <span className="sr-only">Loading account…</span>
                <div className="h-9 w-9 animate-pulse rounded-full bg-slate-200" />
                <div className="h-3 w-24 animate-pulse rounded bg-slate-200" />
                <div className="h-9 w-20 animate-pulse rounded-md bg-slate-100" />
              </div>
            ) : (
              <>
                {user ? (
                  <div className="flex items-center gap-3">
                    {user.photoURL && (
                      <img
                        src={user.photoURL}
                        alt="Avatar"
                        className="w-8 h-8 rounded-full ring-2 ring-indigo-500/50"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <span className="hidden text-xs font-medium text-slate-700 md:inline md:text-sm">
                      {user.displayName || user.email || 'User'}
                    </span>
                    <button
                      onClick={logout}
                      className="cursor-pointer px-3 py-2 rounded-lg bg-white text-slate-600 hover:bg-red-600 hover:text-white text-xs md:text-sm font-sans border border-slate-200 flex items-center gap-2 transition-colors"
                    >
                      <LogOut size={16} />
                      <span className="hidden md:inline">Sign out</span>
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={loginWithGoogle}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-sm font-medium text-white flex items-center gap-2 cursor-pointer transition-colors"
                  >
                    <img
                      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                      alt="Google"
                      className="h-5 w-5"
                    />
                    Sign in with Google
                  </button>
                )}
              </>
            )}
          </div>

          {activePage === 'home' && (
            <div key={pageKey} className="mx-auto w-full max-w-6xl flex-1 animate-pageEnter">
              <div className="mb-7 flex flex-col items-start justify-between gap-5 md:flex-row md:items-end"><div><div className="mb-2 text-[9px] font-bold tracking-[1.25px] text-slate-500">WORKSPACE OVERVIEW</div><h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-slate-900">Build against a backend that isn’t ready yet.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">Create predictable API endpoints, wire up your frontend, and inspect every request in one place.</p></div><button onClick={() => handlePageChange('create')} className="inline-flex items-center gap-2 whitespace-nowrap rounded-md bg-indigo-600 px-4 py-3 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"><PlusCircle size={17} /> New endpoint</button></div>
              <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="min-h-[104px] rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><span className="block text-xs font-medium text-slate-500">Endpoints</span><strong className="mt-1 block text-2xl font-semibold text-slate-900">{overviewStats?.mocks ?? '—'}</strong><small className="text-xs text-slate-500">Configured in this workspace</small></div>
                <div className="min-h-[104px] rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><span className="block text-xs font-medium text-slate-500">Requests served</span><strong className="mt-1 block text-2xl font-semibold text-slate-900">{overviewStats?.requests ?? '—'}</strong><small className="text-xs text-slate-500">Across all mock endpoints</small></div>
                <div className="min-h-[104px] rounded-lg border border-slate-200 bg-white p-4 shadow-sm"><span className="block text-xs font-medium text-slate-500">Workspace status</span><strong className="mt-3 flex items-center gap-2 text-base font-semibold text-emerald-700"><i className="h-2 w-2 rounded-full bg-emerald-500"/> Ready</strong><small className="text-xs text-slate-500">Endpoints respond immediately</small></div>
              </div>
              <div className="grid gap-4 lg:grid-cols-[1.12fr_.88fr]">
                <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><div><div className="mb-2 text-[9px] font-bold tracking-[1.25px] text-slate-500">QUICK START</div><h2 className="text-base font-semibold text-slate-800">Make your first request</h2></div><span className="text-xs text-slate-500">3 steps</span></div>
                  <div className="flex min-h-[71px] items-center gap-3 border-t border-slate-100"><span className="grid h-[29px] w-[29px] place-items-center rounded-md border border-slate-200 font-mono text-[10px] text-slate-500">01</span><div className="flex-1"><strong className="text-sm font-medium text-slate-800">Define an endpoint</strong><p className="mt-1 text-xs text-slate-500">Choose a method, route and JSON response.</p></div><button className="flex items-center text-xs text-indigo-700" onClick={() => handlePageChange('create')}>Create <ChevronRight size={15}/></button></div>
                  <div className="flex min-h-[71px] items-center gap-3 border-t border-slate-100"><span className="grid h-[29px] w-[29px] place-items-center rounded-md border border-slate-200 font-mono text-[10px] text-slate-500">02</span><div className="flex-1"><strong className="text-sm font-medium text-slate-800">Connect your frontend</strong><p className="mt-1 text-xs text-slate-500">Copy the generated URL into your app.</p></div><span className="text-xs text-slate-500">No setup required</span></div>
                  <div className="flex min-h-[71px] items-center gap-3 border-t border-slate-100"><span className="grid h-[29px] w-[29px] place-items-center rounded-md border border-slate-200 font-mono text-[10px] text-slate-500">03</span><div className="flex-1"><strong className="text-sm font-medium text-slate-800">Inspect incoming traffic</strong><p className="mt-1 text-xs text-slate-500">Review payloads and replay requests.</p></div><button className="flex items-center text-xs text-indigo-700" onClick={() => handlePageChange('logs')}>View logs <ChevronRight size={15}/></button></div>
                </section>
                <section className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 flex items-center justify-between"><div><div className="mb-2 text-[9px] font-bold tracking-[1.25px] text-slate-400">EXAMPLE REQUEST</div><h2>Ready for your client</h2></div><span className="method-pill">GET</span></div><div className="my-2 flex items-center gap-3 rounded border border-slate-100 bg-slate-50 px-3 py-3"><span>GET</span><code>/api/users</code></div><div className="overflow-hidden rounded-md border border-slate-200 bg-slate-100 text-slate-700"><div className="flex justify-between border-b border-slate-200 px-3 py-2 font-mono text-[9px] text-slate-500"><span>200 OK</span><span>application/json</span></div><pre className="p-3 font-mono text-xs leading-5">{`{\n  "data": [\n    { "id": 1, "name": "Alex Morgan" },\n    { "id": 2, "name": "Jamie Chen" }\n  ]\n}`}</pre></div><button className="mt-3 flex items-center gap-1 text-[10px] font-semibold text-indigo-700" onClick={() => handlePageChange('mocks')}>Browse endpoints <ChevronRight size={15}/></button></section>
              </div>
              <div className="mt-5 flex items-center gap-2 border-t border-slate-200 py-3 text-[10px] text-slate-400"><Activity size={15}/> Your mock endpoints are isolated and ready to use from any frontend.</div>
            </div>
          )}
          {activePage === 'create' && (
            <div key={pageKey} className="mx-auto w-full max-w-6xl py-5 font-sans animate-pageEnter flex-1">
              <div className="mb-6 border-b border-slate-200 pb-5">
              <p className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-indigo-700">{editingMock ? 'Endpoint settings' : 'New endpoint'}</p>
              <h1 className="text-3xl font-semibold tracking-tight text-slate-900">
                {editingMock ? 'Edit Mock' : 'Create a Mock API'}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                {editingMock
                  ? 'Update your mock endpoint configuration below.'
                  : 'Configure your endpoint, choose a method, set a response, and start using your mock instantly.'
                }
              </p>
              </div>
              {!editingMock && (
                <MockTemplates onApplyTemplate={(data) => {
                  setTemplateData(data)
                }} />
              )}
              <MockForm
                onMockCreated={handleMockCreated}
                editingMock={editingMock}
                onCancelEdit={() => { setEditingMock(null); handlePageChange('mocks'); }}
                templateData={templateData}
              />
            </div>
          )}

          {activePage === 'mocks' && (
            <div key={pageKey} className="mx-auto mt-8 w-full max-w-6xl animate-pageEnter flex-1 font-sans">
              <div className="mb-5 flex flex-col justify-between gap-4 border-b border-slate-200 pb-5 sm:flex-row sm:items-end"><div><p className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-indigo-700">Workspace</p><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Endpoints</h1><p className="mt-1 text-sm text-slate-600">Manage routes, responses and request history.</p></div><button onClick={() => handlePageChange('create')} className="inline-flex items-center gap-2 self-start rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700 sm:self-auto"><PlusCircle size={16}/> New endpoint</button></div>
              <CollectionManager
                activeCollection={activeCollection}
                onSelectCollection={setActiveCollection}
              />
              <MockList
                ref={mockListRef}
                onEditMock={(mock) => { setEditingMock(mock); handlePageChange('create'); }}
                activeCollection={activeCollection}
                collections={collections}
              />
            </div>
          )}

          {activePage === 'analytics' && (
            <div key={pageKey} className="mx-auto mt-8 w-full max-w-6xl animate-pageEnter flex-1 font-sans">
              <div className="mb-6 border-b border-slate-200 pb-5"><p className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-indigo-700">Observe</p><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Analytics</h1><p className="mt-1 text-sm text-slate-600">Understand traffic, latency and endpoint usage.</p></div>
              <MockDashboard onCreate={() => handlePageChange('create')} />
            </div>
          )}

          {activePage === 'logs' && (
            <div key={pageKey} className="mx-auto mt-8 w-full max-w-6xl animate-pageEnter flex-1 font-sans">
              <div className="mb-6 border-b border-slate-200 pb-5"><p className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-indigo-700">Observe</p><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Request logs</h1><p className="mt-1 text-sm text-slate-600">Inspect requests and response payloads from your mock endpoints.</p></div>
              <SidebarRequestLogs />
            </div>
          )}

          {activePage === 'settings' && (
            <div key={pageKey} className="mx-auto mt-8 w-full max-w-4xl space-y-6 font-sans animate-pageEnter flex-1">

              <div className="mb-6 border-b border-slate-200 pb-5"><p className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-indigo-700">Preferences</p><h1 className="text-3xl font-semibold tracking-tight text-slate-900">Settings</h1><p className="mt-1 text-sm text-slate-600">Manage your account and workspace behavior.</p></div>

              <div className="bg-white p-5 md:p-6 rounded-lg border border-slate-200 space-y-4 shadow-sm">
                <h2 className="text-lg md:text-xl font-semibold text-indigo-700">
                  Account
                </h2>

                {user ? (
                  <div className="flex items-center gap-4">
                    {user.photoURL && (
                      <img
                        src={user.photoURL}
                        alt="Avatar"
                        className="w-12 h-12 rounded-full ring-2 ring-indigo-500/50"
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <div className="space-y-1">
                      <p className="text-slate-800 text-sm md:text-base font-medium">
                        {user.displayName || 'User'}
                      </p>
                      <p className="text-slate-500 text-xs md:text-sm">
                        {user.email}
                      </p>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={loginWithGoogle}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-sm font-medium flex items-center justify-center gap-2 cursor-pointer w-full md:w-fit"
                  >
                    <img
                      src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg"
                      alt="Google"
                      className="h-5 w-5"
                    />
                    Sign in with Google
                  </button>
                )}
              </div>

              <PreferencesSection />

              <div className="bg-white p-5 md:p-6 rounded-lg border border-slate-200 space-y-4 shadow-sm">
                <h2 className="text-lg md:text-xl font-semibold text-indigo-700">
                  Security
                </h2>

                <p className="text-slate-600 text-sm md:text-base">
                  You signed in using Google OAuth. Password management is handled by Google.
                </p>

                <a
                  href="https://myaccount.google.com/security"
                  target="_blank"
                  className="text-indigo-700 underline text-sm break-all"
                >
                  Manage Google Security Settings
                </a>
              </div>

              <div className="bg-red-50 p-5 md:p-6 rounded-lg border border-red-200 space-y-4">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-rose-700" />
                  <h2 className="text-lg md:text-xl font-bold text-rose-700">
                    Danger Zone
                  </h2>
                </div>

                <p className="text-slate-600 text-sm md:text-base">
                  Deleting your account will permanently remove all your mocks, request logs, and data. This action is <strong className="text-rose-700">irreversible</strong>.
                </p>

                <button
                  onClick={() => setShowDeleteModal(true)}
                  className="px-6 py-2.5 bg-red-600 hover:bg-red-700 rounded-lg text-white text-sm font-semibold cursor-pointer w-full md:w-fit transition-colors"
                >
                  Delete Account
                </button>
              </div>

            </div>
          )}


          <Footer />
        </main>
      </div>

      <CommandPalette
        isOpen={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNavigate={(page) => handlePageChange(page as Page)}
        onEditMock={(mock) => { setEditingMock(mock); handlePageChange('create'); }}
        mocks={allMocks}
      />

      <ConfirmModal
        {...({
          open: showDeleteModal,
          onClose: () => setShowDeleteModal(false),
          onConfirm: deleteAccount,
          title: "Delete Account",
          description: "Are you sure you want to delete your account? This action cannot be undone."
        } as any)}
      />

      <ToastContainer position="bottom-right" autoClose={4000} hideProgressBar={false} theme="dark" />
    </>
  )
}

export default App
