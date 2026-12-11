import { Link } from 'react-router-dom';
import { StatusBadge } from '../../components/StatusBadge';

export function BlastRadiusTree({ blastRadius = [], rootServiceName }) {
  if (blastRadius.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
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
          className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 transition hover:border-indigo-300 hover:bg-indigo-50/40"
        >
          <div className="flex items-center gap-2.5">
            <span
              className={`rounded px-2 py-0.5 text-xs font-semibold ${
                svc.depth === 1
                  ? 'bg-rose-100 text-rose-800'
                  : 'bg-amber-100 text-amber-800'
              }`}
            >
              {svc.depth === 1 ? 'Direct (Hop 1)' : `Indirect (Hop ${svc.depth})`}
            </span>
            <span className="text-sm font-medium text-slate-900">{svc.name}</span>
          </div>
          <StatusBadge status={svc.status} kind="service" />
        </Link>
      ))}
    </div>
  );
}
