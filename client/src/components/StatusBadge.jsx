const SERVICE_STYLES = {
  healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  degraded: 'bg-amber-50 text-amber-700 border-amber-200',
  down: 'bg-rose-50 text-rose-700 border-rose-200',
  unknown: 'bg-slate-100 text-slate-600 border-slate-200'
};

const SERVICE_DOTS = {
  healthy: 'bg-emerald-500',
  degraded: 'bg-amber-500',
  down: 'bg-rose-500 animate-pulse',
  unknown: 'bg-slate-400'
};

const INCIDENT_STYLES = {
  open: 'bg-rose-50 text-rose-700 border-rose-200',
  acknowledged: 'bg-amber-50 text-amber-700 border-amber-200',
  investigating: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  closed: 'bg-slate-100 text-slate-600 border-slate-200'
};

export function StatusBadge({ status, kind = 'incident' }) {
  const map = kind === 'service' ? SERVICE_STYLES : INCIDENT_STYLES;
  const style = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  const dotColor = kind === 'service' ? SERVICE_DOTS[status] : null;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}
    >
      {dotColor && <span className={`h-1.5 w-1.5 rounded-full ${dotColor}`} />}
      {status}
    </span>
  );
}
