import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';

export function BlastRadiusTree({ blastRadius = [], rootServiceName }) {
  if (blastRadius.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
        No downstream services depend on {rootServiceName || 'this service'}.
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {blastRadius.map((svc) => (
        <Link
          key={svc.id}
          to={`/services/${svc.id}`}
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-white px-3.5 py-2.5 shadow-sm transition hover:border-indigo-300 hover:bg-indigo-50/40"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold ${
                svc.depth === 1
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {svc.depth === 1 ? 'Direct · Hop 1' : `Indirect · Hop ${svc.depth}`}
            </span>
            <span className="truncate text-sm font-semibold text-slate-900">{svc.name}</span>
          </div>
          <StatusBadge status={svc.status} kind="service" />
        </Link>
      ))}
    </div>
  );
}
