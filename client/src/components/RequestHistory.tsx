import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { api, errorText } from '../lib/api';
import type { RequestLog } from '../lib/types';
import LogTable from './LogTable';
import { LoadError, LoadingRows } from './ui/states';

/** The last ten requests to one endpoint. */
const RequestHistory = ({ mockId }: { mockId: string }) => {
  const { token } = useAuth();
  const [logs, setLogs] = useState<RequestLog[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLogs(await api<RequestLog[]>(`/mocks/${mockId}/requests?limit=10`, token));
      setError(null);
    } catch (err) {
      setError(errorText(err));
    }
  }, [mockId, token]);

  useEffect(() => { load(); }, [load]);

  if (error) return <LoadError message={error} onRetry={load} />;
  if (!logs) return <LoadingRows rows={3} label="Loading request history" />;
  if (!logs.length) return <p className="py-4 text-ink-2">Nothing has called this endpoint yet.</p>;
  return <LogTable logs={logs} onReplayed={() => setTimeout(load, 400)} />;
};

export default RequestHistory;
