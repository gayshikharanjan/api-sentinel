import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Play, Pencil, Trash2, Globe } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmationModal from '../components/ConfirmationModal';
import MonitoringHistoryTable from '../components/MonitoringHistoryTable';
import StatusBadge from '../components/StatusBadge';
import { MethodBadge } from '../components/EndpointTable';
import { endpointService, monitorService, extractErrorMessage } from '../services/api';
import { formatDateTime, formatResponseTime } from '../utils/format';

export default function EndpointDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [endpoint, setEndpoint] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [checking, setChecking] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ep, hist] = await Promise.all([
        endpointService.get(id),
        monitorService.endpointHistory(id, { page: 1, limit: 20 }).catch(() => ({ logs: [] })),
      ]);
      setEndpoint(ep);
      setHistory(hist.logs || []);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load endpoint'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => { load(); }, [load]);

  async function handleCheck() {
    setChecking(true);
    setError(''); setNotice('');
    try {
      const { log } = await monitorService.check(id);
      setNotice(
        log.isHealthy
          ? `Healthy — HTTP ${log.statusCode} in ${formatResponseTime(log.responseTime)}`
          : `Unhealthy — ${log.errorMessage || `HTTP ${log.statusCode}`}`
      );
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Health check failed'));
    } finally {
      setChecking(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await endpointService.remove(id);
      navigate('/endpoints');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete endpoint'));
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  if (loading) return <LoadingSpinner message="Loading endpoint…" />;
  if (!endpoint) {
    return (
      <ErrorMessage message={error || 'Endpoint not found'} onRetry={() => navigate('/endpoints')} />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/endpoints" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300">
          <ArrowLeft className="h-4 w-4" /> All endpoints
        </Link>
        <div className="flex gap-2">
          <button onClick={handleCheck} disabled={checking} className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60">
            <Play className="h-4 w-4" /> {checking ? 'Checking…' : 'Check now'}
          </button>
          <Link to={`/endpoints/${id}/edit`} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800">
            <Pencil className="h-4 w-4" /> Edit
          </Link>
          <button onClick={() => setConfirmOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 dark:border-red-500/30 dark:hover:bg-red-500/10">
            <Trash2 className="h-4 w-4" /> Delete
          </button>
        </div>
      </div>

      <ErrorMessage message={error} onRetry={load} />
      {notice && (
        <div className="rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm dark:border-slate-800 dark:bg-slate-900" role="status">
          {notice}
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-3">
          <div className="rounded-lg bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"><Globe className="h-6 w-6" /></div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-lg font-bold">{endpoint.name}</h2>
            <a href={endpoint.url} target="_blank" rel="noreferrer noopener" className="block truncate text-sm text-brand-600 hover:underline dark:text-brand-400">
              {endpoint.url}
            </a>
          </div>
          <StatusBadge status={endpoint.currentStatus} />
        </div>
        {endpoint.description && <p className="mt-4 text-sm text-slate-600 dark:text-slate-300">{endpoint.description}</p>}
        <dl className="mt-6 grid grid-cols-2 gap-4 text-sm md:grid-cols-4">
          <div>
            <dt className="text-slate-400">Method</dt>
            <dd className="mt-1"><MethodBadge method={endpoint.method} /></dd>
          </div>
          <div>
            <dt className="text-slate-400">Expected status</dt>
            <dd className="mt-1 font-medium">{endpoint.expectedStatusCode ?? 'Any 2xx'}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Last checked</dt>
            <dd className="mt-1 font-medium">{formatDateTime(endpoint.lastCheckedAt)}</dd>
          </div>
          <div>
            <dt className="text-slate-400">Created</dt>
            <dd className="mt-1 font-medium">{formatDateTime(endpoint.createdAt)}</dd>
          </div>
        </dl>
        {['POST', 'PUT', 'PATCH', 'DELETE'].includes(endpoint.method) && (
          <p className="mt-4 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:bg-amber-500/10 dark:text-amber-300">
            Write method monitoring is {endpoint.allowWriteMethod ? 'enabled — checks send real ' + endpoint.method + ' requests (no body, no credentials).' : 'safe mode — checks use a GET probe and never send ' + endpoint.method + ' requests.'}
          </p>
        )}
      </div>

      <div>
        <h3 className="mb-3 font-semibold">Monitoring history</h3>
        <MonitoringHistoryTable logs={history} showEndpoint={false} />
        <div className="mt-3 text-right">
          <Link to={`/history?endpointId=${id}`} className="text-sm font-medium text-brand-600 hover:underline dark:text-brand-400">
            View full history →
          </Link>
        </div>
      </div>

      <ConfirmationModal
        open={confirmOpen}
        title="Delete endpoint?"
        message="This endpoint and its entire monitoring history will be permanently deleted."
        busy={deleting}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
