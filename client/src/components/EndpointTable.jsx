import { Link } from 'react-router-dom';
import { Activity, Clock, Play, Trash2, Pencil, Eye } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatResponseTime, timeAgo } from '../utils/format';

const METHOD_COLORS = {
  GET: 'bg-sky-100 text-sky-700 dark:bg-sky-500/10 dark:text-sky-400',
  POST: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
  PUT: 'bg-amber-100 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400',
  PATCH: 'bg-violet-100 text-violet-700 dark:bg-violet-500/10 dark:text-violet-400',
  DELETE: 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400',
};

export function MethodBadge({ method }) {
  const m = (method || 'GET').toUpperCase();
  return (
    <span className={`inline-flex rounded px-2 py-0.5 text-[11px] font-bold tracking-wide ${METHOD_COLORS[m] || METHOD_COLORS.GET}`}>
      {m}
    </span>
  );
}

export default function EndpointTable({ endpoints, onCheck, onDelete, checkingId }) {
  if (!endpoints || endpoints.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center dark:border-slate-700 dark:bg-slate-900">
        <Activity className="mx-auto h-10 w-10 text-slate-300 dark:text-slate-600" />
        <p className="mt-3 font-medium">No endpoints yet</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Add your first API endpoint to start monitoring.</p>
        <Link to="/endpoints/new" className="mt-4 inline-block rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700">
          Add endpoint
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
        <thead className="bg-slate-50 dark:bg-slate-800/50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Name</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">URL</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Method</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Status</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Last checked</th>
            <th className="px-4 py-3 text-right font-medium text-slate-500 dark:text-slate-400">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {endpoints.map((ep) => (
            <tr key={ep._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <td className="whitespace-nowrap px-4 py-3 font-medium">
                <Link to={`/endpoints/${ep._id}`} className="hover:text-brand-600 dark:hover:text-brand-400">{ep.name}</Link>
              </td>
              <td className="max-w-xs truncate px-4 py-3 text-slate-500 dark:text-slate-400" title={ep.url}>{ep.url}</td>
              <td className="px-4 py-3"><MethodBadge method={ep.method} /></td>
              <td className="px-4 py-3"><StatusBadge status={ep.currentStatus} /></td>
              <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">
                <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{timeAgo(ep.lastCheckedAt)}</span>
              </td>
              <td className="whitespace-nowrap px-4 py-3">
                <div className="flex items-center justify-end gap-1">
                  <button
                    onClick={() => onCheck?.(ep)}
                    disabled={checkingId === ep._id}
                    className="inline-flex items-center gap-1 rounded-md bg-brand-600 px-2.5 py-1.5 text-xs font-medium text-white hover:bg-brand-700 disabled:opacity-60"
                    title="Check now"
                  >
                    <Play className="h-3.5 w-3.5" /> {checkingId === ep._id ? 'Checking…' : 'Check'}
                  </button>
                  <Link to={`/endpoints/${ep._id}`} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" title="View details">
                    <Eye className="h-4 w-4" />
                  </Link>
                  <Link to={`/endpoints/${ep._id}/edit`} className="rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800" title="Edit">
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button onClick={() => onDelete?.(ep)} className="rounded-md p-1.5 text-slate-500 hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10" title="Delete">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export { formatResponseTime };
