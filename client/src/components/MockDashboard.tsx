import { useEffect, useState, useRef } from 'react';
import { useAuth } from '../context/AuthContext';
import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    BarElement,
    ArcElement,
    Tooltip,
    Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import { BarChart3, Zap, Clock, AlertTriangle, TrendingUp } from 'lucide-react';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

interface Mock {
    _id: string;
    path: string;
    method: string;
    status: number;
    accessCount: number;
    delay: number;
    createdAt: string;
    lastAccessed: string;
}

interface LogEntry {
    method: string;
    path: string;
    statusCode: number;
    timestamp: string;
}

const AnimatedCounter = ({ target, duration = 1200 }: { target: number; duration?: number }) => {
    const [count, setCount] = useState(0);
    const ref = useRef<number | null>(null);

    useEffect(() => {
        if (target === 0) { setCount(0); return; }
        const start = performance.now();
        const animate = (now: number) => {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            setCount(Math.round(eased * target));
            if (progress < 1) ref.current = requestAnimationFrame(animate);
        };
        ref.current = requestAnimationFrame(animate);
        return () => { if (ref.current) cancelAnimationFrame(ref.current); };
    }, [target, duration]);

    return <span>{count.toLocaleString()}</span>;
};

const METHOD_COLORS: Record<string, string> = {
    GET: '#059669',
    POST: '#4f46e5',
    PUT: '#d97706',
    DELETE: '#e11d48',
    PATCH: '#7c3aed',
};

const MockDashboard = ({ onCreate }: { onCreate?: () => void }) => {
    const { token } = useAuth();
    const [mocks, setMocks] = useState<Mock[]>([]);
    const [logs, setLogs] = useState<LogEntry[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!token) return;
        const fetchData = async () => {
            setLoading(true);
            try {
                const [mocksRes, logsRes] = await Promise.all([
                    fetch('https://mockflow-backend.onrender.com/mocks', { headers: { Authorization: `Bearer ${token}` } }),
                    fetch('https://mockflow-backend.onrender.com/logs/paginated?page=1&limit=50', { headers: { Authorization: `Bearer ${token}` } }),
                ]);
                if (mocksRes.ok) setMocks(await mocksRes.json());
                if (logsRes.ok) {
                    const logsData = await logsRes.json();
                    setLogs(logsData.logs || []);
                }
            } catch { }
            setLoading(false);
        };
        fetchData();
    }, [token]);

    if (loading) {
        return (
            <section aria-busy="true" aria-label="Loading analytics" className="mt-6 space-y-5">
                <span className="sr-only">Loading analytics data…</span>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {[...Array(4)].map((_, i) => (
                        <div key={i} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                            <div className="mb-4 flex items-center justify-between"><div className="h-3 w-24 animate-pulse rounded bg-slate-200"/><div className="h-8 w-8 animate-pulse rounded-md bg-slate-100"/></div>
                            <div className="h-7 w-16 animate-pulse rounded bg-slate-200"/>
                        </div>
                    ))}
                </div>
                <div className="grid gap-4 md:grid-cols-3">
                    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
                        <div className="mb-5 h-4 w-48 animate-pulse rounded bg-slate-200"/>
                        <div className="flex h-52 items-end gap-3 border-b border-slate-100 px-4">
                            {[42, 68, 52, 84, 60, 74, 47, 63].map((height, i) => <div key={i} style={{ height: `${height}%` }} className="flex-1 animate-pulse rounded-t bg-indigo-100"/>)}
                        </div>
                    </div>
                    <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                        <div className="mb-5 h-4 w-36 animate-pulse rounded bg-slate-200"/>
                        <div className="mx-auto mt-6 h-36 w-36 animate-pulse rounded-full border-[18px] border-slate-100"/>
                        <div className="mx-auto mt-4 h-3 w-28 animate-pulse rounded bg-slate-100"/>
                    </div>
                </div>
                <div className="grid gap-4 md:grid-cols-2">
                    {[0, 1].map(panel => <div key={panel} className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm"><div className="mb-4 h-4 w-32 animate-pulse rounded bg-slate-200"/><div className="space-y-3">{[0, 1, 2, 3].map(row => <div key={row} className="flex items-center gap-3 border-b border-slate-100 pb-3"><div className="h-5 w-10 animate-pulse rounded bg-slate-100"/><div className="h-3 flex-1 animate-pulse rounded bg-slate-100"/><div className="h-3 w-12 animate-pulse rounded bg-slate-100"/></div>)}</div></div>)}
                </div>
            </section>
        );
    }

    if (mocks.length === 0) return (
        <section className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700"><BarChart3 size={22}/></div>
            <h2 className="text-base font-semibold text-slate-900">Analytics will appear here</h2>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Create an endpoint and start sending requests. MockFlow will show traffic, response times and errors as they come in.</p>
            {onCreate && <button onClick={onCreate} className="mt-5 rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-700">Create your first endpoint</button>}
        </section>
    );

    const totalRequests = mocks.reduce((sum, m) => sum + (m.accessCount || 0), 0);
    const avgDelay = mocks.length > 0 ? Math.round(mocks.reduce((sum, m) => sum + (m.delay || 0), 0) / mocks.length) : 0;
    const errorLogs = logs.filter(l => l.statusCode >= 400).length;
    const errorRate = logs.length > 0 ? Math.round((errorLogs / logs.length) * 100) : 0;

    const methodCounts: Record<string, number> = {};
    mocks.forEach(m => { methodCounts[m.method] = (methodCounts[m.method] || 0) + 1; });

    const topEndpoints = [...mocks]
        .sort((a, b) => (b.accessCount || 0) - (a.accessCount || 0))
        .slice(0, 5);

    const barData = {
        labels: topEndpoints.map(m => m.path.length > 20 ? m.path.slice(0, 20) + '…' : m.path),
        datasets: [{
            label: 'Requests',
            data: topEndpoints.map(m => m.accessCount || 0),
            backgroundColor: topEndpoints.map(m => METHOD_COLORS[m.method] || '#6366f1'),
            borderRadius: 6,
            borderSkipped: false as const,
        }],
    };

    const barOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
            x: { grid: { display: false }, ticks: { color: '#6b7280', font: { size: 10, family: 'monospace' } } },
            y: { grid: { color: 'rgba(148,163,184,0.2)' }, ticks: { color: '#64748b', font: { size: 10 } } },
        },
    };

    const doughnutData = {
        labels: Object.keys(methodCounts),
        datasets: [{
            data: Object.values(methodCounts),
            backgroundColor: Object.keys(methodCounts).map(m => METHOD_COLORS[m] || '#6366f1'),
            borderWidth: 0,
            hoverOffset: 8,
        }],
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
            legend: {
                position: 'bottom' as const,
                labels: { color: '#475569', font: { size: 11, family: 'Inter' }, padding: 12, usePointStyle: true, pointStyleWidth: 8 },
            },
        },
    };

    const recentLogs = logs.slice(0, 8);

    const statCards = [
        { label: 'Total endpoints', value: mocks.length, icon: BarChart3, color: 'text-indigo-700', bg: 'bg-indigo-50' },
        { label: 'Requests served', value: totalRequests, icon: Zap, color: 'text-emerald-700', bg: 'bg-emerald-50' },
        { label: 'Average delay', value: avgDelay, icon: Clock, color: 'text-amber-700', bg: 'bg-amber-50', suffix: 'ms' },
        { label: 'Error rate', value: errorRate, icon: AlertTriangle, color: 'text-rose-700', bg: 'bg-rose-50', suffix: '%' },
    ];

    return (
        <div className="mt-6 space-y-5 animate-fadeUp-3">
            <div className="mb-3 flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-indigo-700" />
                <h2 className="text-lg font-bold text-slate-800">Mock Analytics</h2>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {statCards.map(card => (
                    <div key={card.label} className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                        <div className="mb-3 flex items-center justify-between">
                            <span className="text-xs font-medium text-slate-500">{card.label}</span>
                            <div className={`flex h-8 w-8 items-center justify-center rounded-md ${card.bg}`}>
                                <card.icon className={`w-4 h-4 ${card.color}`} />
                            </div>
                        </div>
                        <div className="text-2xl font-semibold tracking-tight text-slate-900">
                            <AnimatedCounter target={card.value} />
                            {card.suffix && <span className="text-sm ml-0.5">{card.suffix}</span>}
                        </div>
                    </div>
                ))}
            </div>

            <div className="grid md:grid-cols-3 gap-4">
                <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm md:col-span-2">
                    <h3 className="text-sm font-semibold text-slate-600 mb-4">Request Volume by Endpoint</h3>
                    <div className="h-52">
                        <Bar data={barData} options={barOptions} />
                    </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-semibold text-slate-600 mb-4">Method Distribution</h3>
                    <div className="h-52">
                        <Doughnut data={doughnutData} options={doughnutOptions} />
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
                <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-5 rounded-xl">
                    <h3 className="text-sm font-semibold text-slate-600 mb-3">Top Endpoints</h3>
                    <div className="space-y-2">
                        {topEndpoints.map((m, i) => (
                            <div key={m._id} className="flex items-center gap-2 py-1.5 border-b border-slate-200 last:border-0">
                                <span className="w-5 h-5 rounded-full bg-slate-50 text-[10px] font-bold text-slate-500 flex items-center justify-center">{i + 1}</span>
                                <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${m.method === 'GET' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                        m.method === 'POST' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                                            m.method === 'PUT' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                                'bg-rose-50 text-rose-700 border border-rose-100'
                                    }`}>{m.method}</span>
                                <span className="text-xs text-slate-600 font-mono flex-1 truncate">{m.path}</span>
                                <span className="text-xs text-indigo-700 font-bold">{(m.accessCount || 0).toLocaleString()}</span>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="rounded-lg border border-slate-200 bg-white shadow-sm p-5 rounded-xl">
                    <h3 className="text-sm font-semibold text-slate-600 mb-3">Recent Activity</h3>
                    <div className="space-y-2">
                        {recentLogs.length === 0 ? (
                            <p className="text-xs text-slate-400 py-4 text-center">No request logs yet</p>
                        ) : (
                            recentLogs.map((log, i) => (
                                <div key={i} className="flex items-center gap-2 py-1.5 border-b border-slate-200 last:border-0">
                                    <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${log.method === 'GET' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                                            log.method === 'POST' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                                                log.method === 'PUT' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                                                    'bg-rose-50 text-rose-700 border border-rose-100'
                                        }`}>{log.method}</span>
                                    <span className="text-xs text-slate-600 font-mono flex-1 truncate">{log.path}</span>
                                    <span className={`text-[10px] font-medium ${log.statusCode >= 400 ? 'text-rose-700' : 'text-emerald-700'}`}>{log.statusCode}</span>
                                    <span className="text-[10px] text-slate-400">{new Date(log.timestamp).toLocaleTimeString()}</span>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default MockDashboard;
