import { formatDateTime, formatResponseTime } from '../utils/format';

export default function MonitoringHistoryTable({ logs = [], showEndpoint = true }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        No monitoring records yet. Click “Check” on an endpoint to create the first record.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <table className="min-w-full divide-y divide-slate-200 text-sm dark:divide-slate-800">
        <thead className="bg-slate-50 dark:bg-slate-800/50">
          <tr>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Checked at</th>
            {showEndpoint && <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Endpoint</th>}
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Status code</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Response time</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Result</th>
            <th className="px-4 py-3 text-left font-medium text-slate-500 dark:text-slate-400">Error</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
          {logs.map((log) => (
            <tr key={log._id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
              <td className="whitespace-nowrap px-4 py-3 text-slate-500 dark:text-slate-400">{formatDateTime(log.checkedAt)}</td>
              {showEndpoint && (
                <td className="max-w-[180px] truncate px-4 py-3 font-medium" title={log.endpointName || ''}>
                  {log.endpointName || '—'}
                </td>
              )}
              <td className="whitespace-nowrap px-4 py-3 font-mono text-xs">{log.statusCode ?? '—'}</td>
              <td className="whitespace-nowrap px-4 py-3">{formatResponseTime(log.responseTime)}</td>
              <td className="whitespace-nowrap px-4 py-3">
                <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                  log.isHealthy
                    ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                    : 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400'
                }`}>
                  {log.isHealthy ? 'Healthy' : 'Unhealthy'}
                </span>
              </td>
              <td className="max-w-xs truncate px-4 py-3 text-slate-500 dark:text-slate-400" title={log.errorMessage || ''}>
                {log.errorMessage || '—'}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
