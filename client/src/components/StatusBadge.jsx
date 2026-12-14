export default function StatusBadge({ status }) {
  const styles = {
    healthy: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400',
    unhealthy: 'bg-red-100 text-red-700 dark:bg-red-500/10 dark:text-red-400',
    unknown: 'bg-slate-200 text-slate-600 dark:bg-slate-500/10 dark:text-slate-400',
  };
  const dot = {
    healthy: 'bg-emerald-500',
    unhealthy: 'bg-red-500',
    unknown: 'bg-slate-400',
  };
  const key = ['healthy', 'unhealthy', 'unknown'].includes(status) ? status : 'unknown';
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium capitalize ${styles[key]}`}>
      <span className={`h-1.5 w-1.5 rounded-full ${dot[key]}`} />
      {key}
    </span>
  );
}
