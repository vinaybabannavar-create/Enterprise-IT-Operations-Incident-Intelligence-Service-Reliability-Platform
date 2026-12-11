import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { servicesApi } from '../api/services.api';
import { incidentsApi } from '../api/incidents.api';
import { analyticsApi } from '../api/analytics.api';
import { useAuth } from '../hooks/useAuth';
import { usePollingQuery } from '../hooks/usePollingQuery';
import { LoadingState, ErrorState, EmptyState } from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { SeverityBadge } from '../components/SeverityBadge';
import { DemoSwitchCard } from '../features/admin/DemoSwitchCard';

export function DashboardPage() {
  const { user } = useAuth();
  const servicesQuery = usePollingQuery(['services'], servicesApi.list);
  const incidentsQuery = usePollingQuery(['incidents'], () => incidentsApi.list());
  const analyticsQuery = useQuery({
    queryKey: ['analytics', 'summary'],
    queryFn: analyticsApi.getSummary,
    retry: false
  });

  if (servicesQuery.isLoading || incidentsQuery.isLoading) {
    return <LoadingState label="Loading reliability overview..." />;
  }

  if (servicesQuery.error || incidentsQuery.error) {
    return (
      <ErrorState
        error={servicesQuery.error || incidentsQuery.error}
        onRetry={() => {
          servicesQuery.refetch();
          incidentsQuery.refetch();
        }}
      />
    );
  }

  const services = servicesQuery.data?.services || [];
  const incidents = incidentsQuery.data?.incidents || [];

  const activeStatuses = ['open', 'acknowledged', 'investigating'];
  const activeIncidents = incidents.filter((inc) => activeStatuses.includes(inc.status));
  const escalatedIncidents = activeIncidents.filter(
    (inc) => inc.ackBreached || inc.resolveBreached
  );
  const myEscalations = escalatedIncidents.filter(
    (inc) => (inc.escalatedToUserId?.id || inc.escalatedToUserId) === user?.id
  );

  const healthyCount = services.filter((s) => s.status === 'healthy').length;
  const degradedCount = services.filter((s) => s.status === 'degraded').length;
  const downCount = services.filter((s) => s.status === 'down').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Operations Dashboard</h1>
          <p className="text-sm text-slate-500">
            Live service health, active incidents, and SLA escalations (polls every 10s).
          </p>
        </div>
        <Link
          to="/incidents"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
        >
          View All Incidents
        </Link>
      </div>

      {myEscalations.length > 0 && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-rose-900">
          <h2 className="text-sm font-bold">
            Team Lead Escalation Alert ({myEscalations.length})
          </h2>
          <p className="mt-0.5 text-xs text-rose-800">
            The following active incidents breached SLA deadlines and were escalated to you:
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {myEscalations.map((inc) => (
              <Link
                key={inc.id}
                to={`/incidents/${inc.id}`}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 hover:bg-rose-100"
              >
                {inc.incidentNumber} — {inc.title}
              </Link>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Total Services</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{services.length}</div>
          <div className="mt-1 text-xs text-slate-500">
            {healthyCount} healthy · {degradedCount} degraded
          </div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Services Down</div>
          <div
            className={`mt-1 text-2xl font-bold ${
              downCount > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {downCount}
          </div>
          <div className="mt-1 text-xs text-slate-500">3-failure automated detection</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">Active Incidents</div>
          <div className="mt-1 text-2xl font-bold text-slate-900">{activeIncidents.length}</div>
          <div className="mt-1 text-xs text-slate-500">{incidents.length} total recorded</div>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-semibold uppercase text-slate-500">SLA Breaches</div>
          <div
            className={`mt-1 text-2xl font-bold ${
              escalatedIncidents.length > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {escalatedIncidents.length}
          </div>
          <div className="mt-1 text-xs text-slate-500">Active breached incidents</div>
        </div>
      </div>

      {user?.role === 'admin' && <DemoSwitchCard />}

      {/* Analytics summary (reserved for Code0 on 501, renders metrics once implemented) */}
      {analyticsQuery.error?.status === 501 ? (
        <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900">
          <span className="font-semibold">Reliability Analytics (`TODO(code0)`):</span>{' '}
          `GET /api/analytics/summary` returns 501 until implemented with Code0 (MTTA, MTTR, and
          SLA compliance percentage).
        </div>
      ) : analyticsQuery.data?.summary ? (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="text-sm font-semibold text-slate-900">Reliability Metrics</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <div className="text-xs text-slate-500">Mean Time to Acknowledge</div>
              <div className="text-xl font-bold text-slate-900">
                {Math.round(analyticsQuery.data.summary.mttaMinutes || 0)} min
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Mean Time to Resolve</div>
              <div className="text-xl font-bold text-slate-900">
                {Math.round(analyticsQuery.data.summary.mttrMinutes || 0)} min
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">SLA Compliance</div>
              <div className="text-xl font-bold text-emerald-600">
                {Math.round(analyticsQuery.data.summary.slaComplianceRate || 0)}%
              </div>
            </div>
          </div>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Active Incidents</h2>
            <Link to="/incidents" className="text-xs font-semibold text-indigo-600">
              All incidents →
            </Link>
          </div>
          {activeIncidents.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No active incidents"
                description="All systems are operating normally."
              />
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {activeIncidents.slice(0, 6).map((inc) => (
                <li key={inc.id}>
                  <Link
                    to={`/incidents/${inc.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-indigo-300 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-slate-500">
                          {inc.incidentNumber}
                        </span>
                        <SeverityBadge severity={inc.severity} />
                        {(inc.ackBreached || inc.resolveBreached) && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-800">
                            SLA BREACH
                          </span>
                        )}
                      </div>
                      <p className="mt-1 truncate text-sm font-medium text-slate-900">
                        {inc.title}
                      </p>
                      <p className="text-xs text-slate-500">
                        Service: {inc.serviceId?.name || 'Unknown'}
                      </p>
                    </div>
                    <StatusBadge status={inc.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-slate-900">Service Health</h2>
            <Link to="/services" className="text-xs font-semibold text-indigo-600">
              Manage services →
            </Link>
          </div>
          {services.length === 0 ? (
            <div className="mt-4">
              <EmptyState
                title="No services registered"
                description="Admins can register services and dependencies."
              />
            </div>
          ) : (
            <ul className="mt-4 space-y-2.5">
              {services.slice(0, 8).map((svc) => (
                <li key={svc.id}>
                  <Link
                    to={`/services/${svc.id}`}
                    className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 p-3 transition hover:border-indigo-300 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{svc.name}</p>
                      <p className="text-xs text-slate-500">
                        Team: {svc.ownerTeamId?.name || '—'} ·{' '}
                        {svc.lastLatencyMs !== null ? `${svc.lastLatencyMs}ms` : 'Not checked yet'}
                      </p>
                    </div>
                    <StatusBadge status={svc.status} kind="service" />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
