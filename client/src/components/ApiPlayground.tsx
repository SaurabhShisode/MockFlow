import { useState } from 'react';
import { Send, Clock, ChevronDown, ChevronUp, Loader2 } from 'lucide-react';

interface ApiPlaygroundProps {
    mockUrl: string;
    method: string;
}

const ApiPlayground = ({ mockUrl, method }: ApiPlaygroundProps) => {
    const [expanded, setExpanded] = useState(true);
    const [reqBody, setReqBody] = useState('');
    const [headers, setHeaders] = useState<{ key: string; value: string }[]>([
        { key: 'Content-Type', value: 'application/json' }
    ]);
    const [loading, setLoading] = useState(false);
    const [response, setResponse] = useState<{
        status: number;
        statusText: string;
        body: string;
        time: number;
        headers: Record<string, string>;
    } | null>(null);
    const [history, setHistory] = useState<Array<{
        status: number;
        time: number;
        timestamp: string;
    }>>([]);

    const sendRequest = async () => {
        if (!mockUrl) return;
        setLoading(true);
        const start = performance.now();

        try {
            const fetchHeaders: Record<string, string> = {};
            headers.forEach(h => {
                if (h.key.trim()) fetchHeaders[h.key.trim()] = h.value;
            });

            const opts: RequestInit = {
                method,
                headers: fetchHeaders,
            };

            if (['POST', 'PUT', 'PATCH'].includes(method) && reqBody.trim()) {
                opts.body = reqBody;
            }

            const res = await fetch(mockUrl, opts);
            const elapsed = Math.round(performance.now() - start);
            const text = await res.text();

            let formattedBody = text;
            try {
                formattedBody = JSON.stringify(JSON.parse(text), null, 2);
            } catch { }

            const resHeaders: Record<string, string> = {};
            res.headers.forEach((v, k) => { resHeaders[k] = v; });

            const result = {
                status: res.status,
                statusText: res.statusText,
                body: formattedBody,
                time: elapsed,
                headers: resHeaders,
            };

            setResponse(result);
            setHistory(prev => [
                { status: res.status, time: elapsed, timestamp: new Date().toLocaleTimeString() },
                ...prev.slice(0, 4)
            ]);
        } catch (err: any) {
            setResponse({
                status: 0,
                statusText: 'Network Error',
                body: err.message || 'Failed to connect',
                time: Math.round(performance.now() - start),
                headers: {},
            });
        } finally {
            setLoading(false);
        }
    };

    const addHeader = () => setHeaders(prev => [...prev, { key: '', value: '' }]);
    const removeHeader = (idx: number) => setHeaders(prev => prev.filter((_, i) => i !== idx));
    const updateHeader = (idx: number, field: 'key' | 'value', val: string) => {
        setHeaders(prev => prev.map((h, i) => i === idx ? { ...h, [field]: val } : h));
    };

    const statusColor = (s: number) => {
        if (s >= 200 && s < 300) return 'bg-green-100 text-green-800 border-green-200';
        if (s >= 400 && s < 500) return 'bg-amber-100 text-amber-800 border-amber-200';
        return 'bg-red-100 text-red-800 border-red-200';
    };

    if (!mockUrl) return null;

    return (
        <div className="mt-6 rounded-2xl bg-slate-50 border border-slate-200 overflow-hidden">
            <button
                onClick={() => setExpanded(!expanded)}
                className="w-full flex items-center justify-between px-5 py-3 hover:bg-slate-50 transition cursor-pointer"
            >
                <div className="flex items-center gap-2">
                    <Send className="w-4 h-4 text-indigo-700" />
                    <span className="text-sm font-semibold text-indigo-700">API Playground</span>
                    <span className="text-[10px] text-slate-500 bg-slate-50 px-2 py-0.5 rounded-full">Test your mock live</span>
                </div>
                {expanded ? <ChevronUp size={16} className="text-slate-500" /> : <ChevronDown size={16} className="text-slate-500" />}
            </button>

            {expanded && (
                <div className="px-5 pb-5 space-y-4 border-t border-slate-200 pt-4">
                    <div className="flex items-center gap-2 bg-slate-50 rounded-xl px-4 py-2.5 border border-slate-200">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${method === 'GET' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                method === 'POST' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                                    method === 'PUT' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                        method === 'DELETE' ? 'bg-rose-50 text-rose-700 border border-rose-100' :
                                            'bg-indigo-500/20 text-indigo-700'
                            }`}>{method}</span>
                        <span className="text-sm text-slate-600 font-mono flex-1 truncate">{mockUrl}</span>
                        <button
                            onClick={sendRequest}
                            disabled={loading}
                            className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-700 rounded-lg text-xs font-semibold text-white flex items-center gap-1.5 transition disabled:opacity-50 cursor-pointer"
                        >
                            {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                            Send
                        </button>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Headers</span>
                            <button onClick={addHeader} className="text-[10px] text-indigo-700 hover:text-indigo-700 cursor-pointer">+ Add</button>
                        </div>
                        {headers.map((h, idx) => (
                            <div key={idx} className="flex gap-2 items-center">
                                <input
                                    value={h.key}
                                    onChange={e => updateHeader(idx, 'key', e.target.value)}
                                    placeholder="Key"
                                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:border-indigo-500 font-mono"
                                />
                                <input
                                    value={h.value}
                                    onChange={e => updateHeader(idx, 'value', e.target.value)}
                                    placeholder="Value"
                                    className="flex-1 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 outline-none focus:border-indigo-500 font-mono"
                                />
                                <button onClick={() => removeHeader(idx)} className="text-slate-400 hover:text-rose-700 text-xs cursor-pointer">✕</button>
                            </div>
                        ))}
                    </div>

                    {['POST', 'PUT', 'PATCH'].includes(method) && (
                        <div className="space-y-2">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold">Request Body</span>
                            <textarea
                                value={reqBody}
                                onChange={e => setReqBody(e.target.value)}
                                placeholder='{"key": "value"}'
                                rows={3}
                                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 font-mono outline-none focus:border-indigo-500 resize-y"
                            />
                        </div>
                    )}

                    {response && (
                        <div className="space-y-3 pt-2 border-t border-slate-200">
                            <div className="flex items-center gap-3">
                                <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${statusColor(response.status)}`}>
                                    {response.status} {response.statusText}
                                </span>
                                <span className="flex items-center gap-1 text-[10px] text-slate-500">
                                    <Clock size={10} />
                                    {response.time}ms
                                </span>
                            </div>
                            <pre className="bg-slate-100 rounded-lg p-4 text-xs text-slate-800 font-mono overflow-auto max-h-60 border border-slate-200">
                                {response.body}
                            </pre>
                        </div>
                    )}

                    {history.length > 0 && (
                        <div className="pt-2 border-t border-slate-200">
                            <span className="text-[10px] text-slate-500 uppercase tracking-wider font-semibold mb-2 block">History</span>
                            <div className="flex gap-2 flex-wrap">
                                {history.map((h, i) => (
                                    <div key={i} className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[10px]">
                                        <span className={`w-1.5 h-1.5 rounded-full ${h.status >= 200 && h.status < 300 ? 'bg-green-400' : h.status >= 400 ? 'bg-yellow-400' : 'bg-red-400'}`} />
                                        <span className="text-slate-500">{h.status}</span>
                                        <span className="text-slate-400">{h.time}ms</span>
                                        <span className="text-slate-400">{h.timestamp}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default ApiPlayground;
