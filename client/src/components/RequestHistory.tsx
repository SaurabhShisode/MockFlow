import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import { useAuth } from '../context/AuthContext';


const IMPORTANT_HEADERS = [
  'content-type',
  'authorization',
  'accept',
  'origin',
  'user-agent',
  'cookie'
];

interface RequestLog {
  _id: string;
  timestamp: string;
  method: string;
  path: string;
  headers: Record<string, string>;
  queryParams: Record<string, string>;
  requestBody: any;
  responseBody: any;
  statusCode: number;
  clientIP: string;
  responseTime: number;
}

interface RequestHistoryProps {
  mockId?: string;
}

const RequestHistory = ({ mockId }: RequestHistoryProps) => {
  const [requests, setRequests] = useState<RequestLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedRequest, setExpandedRequest] = useState<string | null>(null);
  const [replayingRequest, setReplayingRequest] = useState<string | null>(null);
  const { token } = useAuth();

  const fetchRequests = async () => {
    if (!token) {
      setRequests([]);
      setLoading(false);
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(`https://mockflow-backend.onrender.com/mocks/${mockId}/requests?limit=10`, {
        headers: {
          Authorization: `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        setRequests(data);
      } else {
        toast.error('Failed to fetch request history');
      }
    } catch (error) {
      toast.error('Error fetching request history');
    } finally {
      setLoading(false);
    }
  };


  const replayRequest = async (request: RequestLog) => {
    setReplayingRequest(request._id);
    try {
      const url = `https://mockflow-backend.onrender.com${request.path}`;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...request.headers
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const options: RequestInit = {
        method: request.method,
        headers
      };

      if (request.requestBody && ['POST', 'PUT', 'PATCH'].includes(request.method)) {
        options.body = JSON.stringify(request.requestBody);
      }

      const response = await fetch(url, options);
      const responseData = await response.text();

      toast.success(`Request replayed. Status: ${response.status}`);
      console.log('Replay Response:', responseData);
    } catch (error) {
      toast.error('Failed to replay request');
    } finally {
      setReplayingRequest(null);
    }
  };





  const formatTimestamp = (timestamp: string) => {
    return new Date(timestamp).toLocaleString();
  };

  useEffect(() => {
    fetchRequests();
  }, [mockId]);

  if (loading) {
    return (
      <section aria-busy="true" aria-label="Loading request history" className="space-y-3 py-2">
        <span className="sr-only">Loading request history…</span>
        <div className="flex items-center justify-between"><div className="h-4 w-36 animate-pulse rounded bg-slate-200"/><div className="h-8 w-20 animate-pulse rounded-md bg-slate-100"/></div>
        {[0, 1, 2].map(i => <div key={i} className="rounded-lg border border-slate-200 bg-white p-3"><div className="flex items-center gap-3"><div className="h-6 w-14 animate-pulse rounded bg-indigo-50"/><div className="h-4 w-12 animate-pulse rounded bg-emerald-50"/><div className="h-4 flex-1 animate-pulse rounded bg-slate-100"/><div className="h-3 w-16 animate-pulse rounded bg-slate-100"/></div></div>)}
      </section>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between gap-2 md:gap-0 items-center">
        <h3 className="text-sm md:text-lg font-semibold text-slate-800">
          {mockId ? 'Recent 10 Request Logs for this Mock' : 'All Request Logs'}
        </h3>
        <button
          onClick={fetchRequests}
          disabled={loading}
          className="px-3 py-1 bg-indigo-600 text-white rounded text-xs md:text-sm hover:bg-indigo-700 transition-colors disabled:opacity-50 cursor-pointer"
        >
          Refresh
        </button>
      </div>

      {requests.length === 0 ? (
        <div className="text-center py-8">
          <p className="text-slate-500">No request logs recorded yet.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {requests.map(request => (
            <div
              key={request._id}
              className="bg-slate-50 rounded-lg border border-slate-200 overflow-hidden"
            >
              <div className="p-4">
                <div className="flex justify-between items-start">
                  <div className="flex items-center space-x-3">
                    <span
                      className={`px-2 py-1 rounded text-xs font-medium ${request.method === 'GET'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                        : request.method === 'POST'
                          ? 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                          : request.method === 'PUT'
                            ? 'bg-amber-50 text-amber-700 border border-amber-100'
                            : request.method === 'DELETE'
                              ? 'bg-rose-50 text-rose-700 border border-rose-100'
                              : 'bg-indigo-500/20 text-indigo-700'
                        }`}
                    >
                      {request.method}
                    </span>

                    <span
                      className={`px-2 py-1 rounded text-xs ${request.statusCode >= 200 && request.statusCode < 300
                        ? 'text-emerald-700'
                        : request.statusCode >= 400 && request.statusCode < 500
                          ? 'text-amber-700'
                          : 'text-rose-700'
                        }`}
                    >
                      {request.statusCode}
                    </span>

                    <span className="text-slate-600 text-xs md:text-sm">{formatTimestamp(request.timestamp)}</span>
                  </div>

                  <button
                    onClick={() =>
                      setExpandedRequest(expandedRequest === request._id ? null : request._id)
                    }
                    className="px-2 py-1 bg-slate-100 text-slate-600 rounded text-xs hover:bg-gray-600/30 transition cursor-pointer"
                  >
                    {expandedRequest === request._id ? 'Hide' : 'Details'}
                  </button>
                </div>

                {expandedRequest === request._id && (
                  <div className="mt-4 space-y-4 border-t border-slate-200 pt-4">
                    <div>
                      <h4 className="text-sm font-medium text-slate-800 mb-2">Headers</h4>
                      <pre className="bg-slate-100 p-3 rounded text-xs text-slate-800 overflow-auto whitespace-pre-wrap break-all max-w-full max-h-48 border border-slate-200">
                        {JSON.stringify(
                          Object.fromEntries(
                            Object.entries(request.headers || {}).filter(([key]) =>
                              IMPORTANT_HEADERS.includes(key.toLowerCase())
                            )
                          ),
                          null,
                          2
                        )}

                      </pre>


                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-slate-800 mb-2">Request Body</h4>
                      <pre className="bg-slate-100 p-3 rounded text-xs text-slate-800 overflow-auto whitespace-pre-wrap break-all max-w-full max-h-48 border border-slate-200">
                        {JSON.stringify(request.requestBody, null, 2)}
                      </pre>


                    </div>

                    <div>
                      <h4 className="text-sm font-medium text-slate-800 mb-2">Response Body</h4>
                      <pre className="bg-slate-100 p-3 rounded text-xs text-slate-800 overflow-auto whitespace-pre-wrap break-all max-w-full max-h-48 border border-slate-200">
                        {JSON.stringify(request.responseBody, null, 2)}
                      </pre>


                    </div>


                    <button
                      onClick={() => replayRequest(request)}
                      disabled={replayingRequest === request._id}
                      className="px-3 py-1 bg-indigo-600 text-white text-xs rounded hover:bg-indigo-700 transition disabled:opacity-50 cursor-pointer"
                    >
                      Replay Request
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default RequestHistory;
