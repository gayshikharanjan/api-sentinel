import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import EndpointTable from '../components/EndpointTable';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorMessage from '../components/ErrorMessage';
import ConfirmationModal from '../components/ConfirmationModal';
import { endpointService, monitorService, extractErrorMessage } from '../services/api';

export default function EndpointsPage() {
  const [endpoints, setEndpoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [method, setMethod] = useState('');
  const [checkingId, setCheckingId] = useState(null);
  const [selected, setSelected] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await endpointService.list({
        search: search.trim() || undefined,
        status: status || undefined,
        method: method || undefined,
      });
      setEndpoints(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load endpoints'));
    } finally {
      setLoading(false);
    }
  }, [search, status, method]);

  useEffect(() => { load(); }, [load]);

  async function handleCheck(endpoint) {
    setCheckingId(endpoint._id);
    setError('');
    try {
      await monitorService.check(endpoint._id);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Health check failed'));
    } finally {
      setCheckingId(null);
    }
  }

  async function handleDelete() {
    if (!selected) return;
    setDeleting(true);
    try {
      await endpointService.remove(selected._id);
      setSelected(null);
      await load();
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete endpoint'));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold">API Endpoints</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">Search and manage monitored services.</p>
        </div>
        <Link to="/endpoints/new" className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          <Plus className="h-4 w-4" /> Add endpoint
        </Link>
      </div>
      <ErrorMessage message={error} onRetry={load} />
      <div className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:grid-cols-3">
        <input value={search} onChange={(e) => setSearch(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900" placeholder="Search by name…" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="">All statuses</option>
          <option value="healthy">Healthy</option>
          <option value="unhealthy">Unhealthy</option>
          <option value="unknown">Unknown</option>
        </select>
        <select value={method} onChange={(e) => setMethod(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900">
          <option value="">All methods</option>
          {['GET', 'POST', 'PUT', 'PATCH', 'DELETE'].map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
      </div>
      {loading ? <LoadingSpinner message="Loading endpoints…" /> : (
        <EndpointTable endpoints={endpoints} onCheck={handleCheck} onDelete={setSelected} checkingId={checkingId} />
      )}
      <ConfirmationModal open={!!selected} title="Delete endpoint?" message={`“${selected?.name || ''}” and its monitoring history will be permanently deleted.`} busy={deleting} onCancel={() => setSelected(null)} onConfirm={handleDelete} />
    </div>
  );
}
