import { useEffect, useState } from 'react';
import { ToastContainer } from 'react-toastify';
import CommandPalette from './components/CommandPalette';
import EndpointsPage from './components/EndpointsPage';
import Footer from './components/Footer';
import Landing from './components/landing/Landing';
import MockDashboard from './components/MockDashboard';
import MockForm from './components/MockForm';
import Overview from './components/Overview';
import RequestLogs from './components/RequestLogs';
import SettingsPage from './components/SettingsPage';
import Sidebar from './components/Sidebar';
import { LogoMark } from './components/ui/Logo';
import { useAuth } from './context/AuthContext';
import { useWorkspace } from './context/WorkspaceContext';
import type { MockDraft } from './lib/types';
import { hrefFor, useRoute } from './lib/useRoute';

/* A route tried on the landing page is kept through sign-in and opened in the form. */
const DRAFT_KEY = 'mockflow-draft';

function takeDraft(): MockDraft | null {
  const saved = sessionStorage.getItem(DRAFT_KEY);
  sessionStorage.removeItem(DRAFT_KEY);
  try {
    return saved ? JSON.parse(saved) : null;
  } catch {
    return null;
  }
}

function App() {
  const { user, loading, returning, loginWithGoogle } = useAuth();
  const { refresh } = useWorkspace();
  const { page, editId, welcome, go } = useRoute();
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [draft, setDraft] = useState<MockDraft | null>(null);

  useEffect(() => {
    if (!user) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen(open => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [user]);

  // Loads the workspace, and brings request counts up to date on each page change.
  useEffect(() => { refresh(); }, [page, refresh]);

  // A draft belongs to one visit to the form.
  useEffect(() => { if (page !== 'create') setDraft(null); }, [page]);

  const enter = async (nextDraft?: MockDraft) => {
    if (nextDraft) sessionStorage.setItem(DRAFT_KEY, JSON.stringify(nextDraft));
    if (!user && !(await loginWithGoogle())) return;
    const kept = takeDraft();
    if (kept) setDraft(kept);
    go(hrefFor(kept ? 'create' : 'home'));
  };

  const toasts = <ToastContainer position="bottom-right" autoClose={4000} theme="light" />;

  if (loading && returning) {
    return (
      <div className="grid min-h-screen place-items-center" role="status">
        <span className="sr-only">Opening your workspace</span>
        <LogoMark className="h-14 w-14 animate-pulse" />
      </div>
    );
  }

  if (!user || welcome) {
    return <><Landing signedIn={!!user} onEnter={() => enter()} onKeepDraft={enter} />{toasts}</>;
  }

  return (
    <>
      <div className="min-h-screen md:grid md:grid-cols-[15rem_minmax(0,1fr)]">
        <Sidebar page={page} editing={!!editId} onOpenPalette={() => setPaletteOpen(true)} />
        <div className="flex min-h-screen min-w-0 flex-col px-4 pt-6 md:px-10 md:pt-10">
          <main className="mx-auto w-full max-w-[1120px] flex-1">
            {page === 'home' && <Overview />}
            {page === 'create' && <MockForm key={editId ?? draft?.path ?? 'new'} editId={editId} initialDraft={draft} />}
            {page === 'mocks' && <EndpointsPage />}
            {page === 'logs' && <RequestLogs />}
            {page === 'analytics' && <MockDashboard />}
            {page === 'settings' && <SettingsPage />}
          </main>
          <div className="mx-auto w-full max-w-[1120px]"><Footer /></div>
        </div>
      </div>
      {paletteOpen && <CommandPalette onClose={() => setPaletteOpen(false)} go={go} />}
      {toasts}
    </>
  );
}

export default App;
