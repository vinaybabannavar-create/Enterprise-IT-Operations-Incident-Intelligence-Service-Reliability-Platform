const SERVICE_STYLES = {
  healthy: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  degraded: 'bg-amber-100 text-amber-800 border-amber-200',
  down: 'bg-rose-100 text-rose-800 border-rose-200',
  unknown: 'bg-slate-100 text-slate-700 border-slate-200'
};

const INCIDENT_STYLES = {
  open: 'bg-rose-100 text-rose-800 border-rose-200',
  acknowledged: 'bg-amber-100 text-amber-800 border-amber-200',
  investigating: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  resolved: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  closed: 'bg-slate-100 text-slate-700 border-slate-200'
};

export function StatusBadge({ status, kind = 'incident' }) {
  const map = kind === 'service' ? SERVICE_STYLES : INCIDENT_STYLES;
  const style = map[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style}`}
    >
      {status}
    </span>
  );
}
