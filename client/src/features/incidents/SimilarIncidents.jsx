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
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-sm font-bold text-slate-900">Similar Past Incidents</h3>
        <span className="text-[11px] text-slate-400">Text-indexed history</span>
      </div>
      {similar.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">No matching resolved incidents found.</p>
      ) : (
        <ul className="mt-3 space-y-2.5">
          {similar.map((item) => (
            <li key={item.id}>
              <Link
                to={`/incidents/${item.id}`}
                className="block rounded-xl border border-slate-200/80 p-3 text-xs transition hover:border-indigo-300 hover:bg-indigo-50/30"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900">
                    <span className="mr-1.5 font-mono text-indigo-600">{item.incidentNumber}</span>
                    {item.title}
                  </span>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <SeverityBadge severity={item.severity} />
                    <StatusBadge status={item.status} />
                  </div>
                </div>
                {item.rootCause && (
                  <p className="mt-1 line-clamp-1 text-[11px] text-slate-500">
                    Root cause: {item.rootCause}
                  </p>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
