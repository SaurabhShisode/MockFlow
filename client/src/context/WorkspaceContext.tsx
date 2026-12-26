import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { api, API_BASE, errorText } from '../lib/api';
import type { Collection, Mock } from '../lib/types';
import { useAuth } from './AuthContext';

export type ServerState = 'checking' | 'up' | 'down';

interface WorkspaceValue {
  mocks: Mock[];
  collections: Collection[];
  /** True until the first load finishes. Later refreshes keep the old data on screen. */
  loading: boolean;
  error: string | null;
  server: ServerState;
  /** Whether the connected server can fail requests at random. Older deployments can't. */
  flaky: boolean;
  refresh: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceValue>({
  mocks: [], collections: [], loading: true, error: null, server: 'checking', flaky: false, refresh: async () => {},
});

export const useWorkspace = () => useContext(WorkspaceContext);

export const WorkspaceProvider = ({ children }: { children: ReactNode }) => {
  const { token, user } = useAuth();
  const uid = user?.uid;
  const [mocks, setMocks] = useState<Mock[]>([]);
  const [collections, setCollections] = useState<Collection[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [server, setServer] = useState<ServerState>('checking');
  const [flaky, setFlaky] = useState(false);

  // Asks the server what it supports. Once it has answered there is no need to ask again.
  const answered = useRef(false);
  const greet = useCallback(async () => {
    if (answered.current) return;
    try {
      const info = await (await fetch(`${API_BASE}/`)).json();
      answered.current = true;
      setServer('up');
      setFlaky(Array.isArray(info.features) && info.features.includes('flaky'));
    } catch {
      setServer('down');
    }
  }, []);

  const refresh = useCallback(async () => {
    if (!token) return;
    greet();
    try {
      const [nextMocks, nextCollections] = await Promise.all([
        api<Mock[]>('/mocks', token),
        api<Collection[]>('/collections', token),
      ]);
      setMocks(nextMocks);
      setCollections(nextCollections);
      setError(null);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setLoading(false);
    }
  }, [token, greet]);

  useEffect(() => {
    setMocks([]);
    setCollections([]);
    setLoading(true);
  }, [uid]);

  const value = useMemo(
    () => ({ mocks, collections, loading, error, server, flaky, refresh }),
    [mocks, collections, loading, error, server, flaky, refresh],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};
