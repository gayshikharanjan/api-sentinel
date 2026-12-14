import { useMemo } from 'react';
import {
  ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
} from 'recharts';
import { formatDateTime, formatResponseTime } from '../utils/format';

export default function ResponseTimeChart({ history = [] }) {
  const data = useMemo(
    () =>
      history.map((h) => ({
        time: formatDateTime(h.checkedAt),
        responseTime: h.responseTime ?? 0,
        healthy: h.isHealthy,
        endpoint: h.endpointName || 'Unknown',
        statusCode: h.statusCode,
      })),
    [history]
  );

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        No response-time data yet. Run a check to see history here.
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 0, left: 0 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-slate-200 dark:stroke-slate-800" />
          <XAxis dataKey="time" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} hide />
          <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} tickFormatter={(v) => `${v}ms`} width={56} />
          <Tooltip
            formatter={(value, name, item) => [formatResponseTime(value), 'Response time']}
            labelFormatter={(label, payload) => payload?.[0]?.payload?.time || label}
            contentStyle={{ borderRadius: 8, border: '1px solid #e2e8f0', fontSize: 12 }}
          />
          <Legend />
          <Line type="monotone" dataKey="responseTime" name="Response time (ms)" stroke="#1d7d68" strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
