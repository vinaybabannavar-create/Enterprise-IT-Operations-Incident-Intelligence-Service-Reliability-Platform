import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { incidentsApi } from '../../api/incidents.api';
import { SeverityBadge } from '../../components/SeverityBadge';
import { StatusBadge } from '../../components/StatusBadge';

export function SimilarIncidents({ incidentId }) {
  const { data, error, isLoading } = useQuery({
    queryKey: ['incidents', incidentId, 'similar'],
    queryFn: () => incidentsApi.getSimilar(incidentId),
    retry: false
  });

  if (isLoading) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5 text-xs text-slate-500">
        Checking similar past incidents...
      </div>
    );
  }

  if (error?.status === 501) {
    return (
      <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-5">
        <div className="flex items-center gap-2">
          <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-950">
            TODO(code0)
          </span>
          <h3 className="text-sm font-bold text-amber-950">Similar Past Incidents</h3>
        </div>
        <p className="mt-1.5 text-xs text-amber-800">
          Reserved for Code0 implementation (<code className="font-mono">GET /api/incidents/:id/similar</code>{' '}
          currently returns 501). Once implemented with a MongoDB text index, matching past
          incidents will appear here automatically.
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
        Could not load similar incidents: {error.message}
      </div>
    );
  }

  const similar = data?.similarIncidents || [];

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <h3 className="text-sm font-semibold text-slate-900">Similar Past Incidents</h3>
      {similar.length === 0 ? (
        <p className="mt-2 text-xs text-slate-500">No matching resolved incidents found.</p>
      ) : (
        <ul className="mt-3 space-y-2">
          {similar.map((item) => (
            <li key={item.id}>
              <Link
                to={`/incidents/${item.id}`}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
              >
                <span className="font-medium text-slate-900">
                  {item.incidentNumber} — {item.title}
                </span>
                <div className="flex items-center gap-1.5">
                  <SeverityBadge severity={item.severity} />
                  <StatusBadge status={item.status} />
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
