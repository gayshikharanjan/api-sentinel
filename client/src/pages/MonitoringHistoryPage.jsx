import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import MonitoringHistoryTable from '../components/MonitoringHistoryTable';
import { endpointService, monitorService, extractErrorMessage } from '../services/api';

export default function MonitoringHistoryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [endpoints, setEndpoints] = useState([]);
  const [logs, setLogs] = useState([]);
  const [pagination, setPagination] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const endpointId = searchParams.get('endpointId') || '';
  const status = searchParams.get('status') || '';
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  useEffect(() => {
    endpointService.list().then(setEndpoints).catch(() => setEndpoints([]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    monitorService.history({ endpointId: endpointId || undefined, status: status || undefined, page, limit: 20 })
      .then((data) => {
        if (cancelled) return;
        setLogs(data.logs || []);
        setPagination(data.pagination || null);
      })
      .catch((err) => {
        if (!cancelled) setError(extractErrorMessage(err, 'Failed to load monitoring history'));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => { cancelled = true; };
  }, [endpointId, status, page]);

  function updateFilter(key, value) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setSearchParams(next);
  }

  function changePage(nextPage) {
    const next = new URLSearchParams(searchParams);
    next.set('page', String(nextPage));
    setSearchParams(next);
  }

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-xl font-bold">Monitoring History</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400">Review health checks and response results.</p>
      </div>
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-2">
        <select value={endpointId} onChange={(e) => updateFilter('endpointId', e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="">All endpoints</option>
          {endpoints.map((endpoint) => <option key={endpoint._id} value={endpoint._id}>{endpoint.name}</option>)}
        </select>
        <select value={status} onChange={(e) => updateFilter('status', e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="">All results</option>
          <option value="healthy">Healthy</option>
          <option value="unhealthy">Unhealthy</option>
        </select>
      </div>
      <ErrorMessage message={error} />
      {loading ? <LoadingSpinner message="Loading history…" /> : <MonitoringHistoryTable logs={logs} />}
      {pagination && pagination.pages > 1 && (
        <div className="flex items-center justify-between text-sm">
          <button disabled={page <= 1} onClick={() => changePage(page - 1)} className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-50 dark:border-slate-700">Previous</button>
          <span className="text-slate-500 dark:text-slate-400">Page {pagination.page} of {pagination.pages}</span>
          <button disabled={page >= pagination.pages} onClick={() => changePage(page + 1)} className="rounded-lg border border-slate-300 px-3 py-2 disabled:opacity-50 dark:border-slate-700">Next</button>
        </div>
      )}
    </div>
  );
}
