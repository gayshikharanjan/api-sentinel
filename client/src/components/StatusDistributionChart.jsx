import { useMemo } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const COLORS = {
  healthy: '#10b981',
  unhealthy: '#ef4444',
  unknown: '#94a3b8',
};

export default function StatusDistributionChart({ distribution }) {
  const data = useMemo(() => {
    if (!distribution) return [];
    return [
      { name: 'Healthy', key: 'healthy', value: distribution.healthy || 0 },
      { name: 'Unhealthy', key: 'unhealthy', value: distribution.unhealthy || 0 },
      { name: 'Unknown', key: 'unknown', value: distribution.unknown || 0 },
    ].filter((d) => d.value > 0);
  }, [distribution]);

  if (data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-xl border border-dashed border-slate-300 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
        No endpoints yet.
      </div>
    );
  }

  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={3} strokeWidth={0}>
            {data.map((entry) => (
              <Cell key={entry.key} fill={COLORS[entry.key]} />
            ))}
          </Pie>
          <Tooltip formatter={(value, name) => [`${value} endpoint(s)`, name]} contentStyle={{ borderRadius: 8, fontSize: 12 }} />
          <Legend />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}
