import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { Globe, CheckCircle2, XCircle, Timer, AlertTriangle, Plus } from 'lucide-react';
import StatCard from '../components/StatCard';
import StatusDistributionChart from '../components/StatusDistributionChart';
import ResponseTimeChart from '../components/ResponseTimeChart';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import { dashboardService, extractErrorMessage } from '../services/api';
import { formatDateTime, formatResponseTime } from '../utils/format';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState([]);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [s, a, h] = await Promise.all([
        dashboardService.stats(),
        dashboardService.activity(10),
        dashboardService.responseTimeHistory(30),
      ]);
      setStats(s);
      setActivity(a || []);
      setHistory(h || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  if (loading && !stats) return <LoadingSpinner message="Loading dashboard…" />;
  if (error && !stats) return <ErrorMessage message={error} onRetry={load} />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">Overview</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Live health of everything you’re monitoring.</p>
        </div>
        <Link to="/endpoints/new" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          <Plus className="h-4 w-4" /> Add endpoint
        </Link>
      </div>

      <ErrorMessage message={error} onRetry={load} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total endpoints" value={stats?.totalEndpoints ?? 0} icon={Globe} accent="brand" />
        <StatCard title="Healthy APIs" value={stats?.healthyCount ?? 0} icon={CheckCircle2} accent="emerald" />
        <StatCard title="Failed APIs" value={stats?.failedCount ?? 0} icon={XCircle} accent="red" />
        <StatCard title="Avg response time" value={formatResponseTime(stats?.avgResponseTime ?? 0)} icon={Timer} accent="amber" />
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-5">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-3">
          <h3 className="mb-1 font-semibold">Response-time history</h3>
          <p className="mb-4 text-xs text-slate-400">Recent checks across all endpoints (oldest → newest).</p>
          <ResponseTimeChart history={history} />
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 xl:col-span-2">
          <h3 className="mb-1 font-semibold">Status distribution</h3>
          <p className="mb-4 text-xs text-slate-400">Current health across your endpoints.</p>
          <StatusDistributionChart distribution={stats?.statusDistribution} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 font-semibold">Recent monitoring activity</h3>
          {activity.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No checks yet. Add an endpoint and click Check.</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {activity.slice(0, 8).map((a) => (
                <li key={a._id} className="flex items-center justify-between py-2.5 text-sm">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{a.endpointName}</p>
                    <p className="truncate text-xs text-slate-400">{a.url}</p>
                  </div>
                  <div className="ml-4 shrink-0 text-right">
                    <span className={`font-medium ${a.isHealthy ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                      {a.statusCode ?? '—'}
                    </span>
                    <p className="text-xs text-slate-400">{formatResponseTime(a.responseTime)} · {formatDateTime(a.checkedAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="mb-4 flex items-center gap-2 font-semibold">
            <AlertTriangle className="h-4 w-4 text-red-500" /> Recent failures
          </h3>
          {!stats?.recentFailures?.length ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">No failures recorded. 🎉</p>
          ) : (
            <ul className="divide-y divide-slate-100 dark:divide-slate-800">
              {stats.recentFailures.map((f) => (
                <li key={f._id} className="py-2.5 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="font-medium">{f.endpointName}</span>
                    <span className="text-xs text-slate-400">{formatDateTime(f.checkedAt)}</span>
                  </div>
                  <p className="mt-0.5 text-xs text-red-600 dark:text-red-400">
                    {f.statusCode ? `HTTP ${f.statusCode}` : 'No response'} — {f.errorMessage || 'Unexpected status'}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
