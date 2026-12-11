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
import { IconActivity, IconAlert, IconCheck, IconClock, IconServer } from '../components/Icons';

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
  const totalServices = services.length || 1;
  const healthPct = Math.round((healthyCount / totalServices) * 100);

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Operations Overview</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Real-time service health, active incidents, and SLA compliance.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link
            to="/services"
            className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50"
          >
            Service Map
          </Link>
          <Link
            to="/incidents"
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            View Incidents
          </Link>
        </div>
      </div>

      {/* System Status Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5 shadow-sm ${
          downCount > 0
            ? 'border-rose-200 bg-rose-50 text-rose-900'
            : degradedCount > 0 || activeIncidents.length > 0
              ? 'border-amber-200 bg-amber-50 text-amber-950'
              : 'border-emerald-200 bg-emerald-50 text-emerald-950'
        }`}
      >
        <div className="flex items-center gap-3">
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-full ${
              downCount > 0
                ? 'bg-rose-600 text-white'
                : degradedCount > 0 || activeIncidents.length > 0
                  ? 'bg-amber-500 text-white'
                  : 'bg-emerald-600 text-white'
            }`}
          >
            {downCount > 0 || activeIncidents.length > 0 ? (
              <IconAlert className="h-4 w-4" />
            ) : (
              <IconCheck className="h-4 w-4" />
            )}
          </div>
          <div>
            <div className="text-sm font-bold">
              {downCount > 0
                ? `${downCount} Service Outage Detected`
                : activeIncidents.length > 0
                  ? `${activeIncidents.length} Active Incident(s) Under Investigation`
                  : 'All Registered Services Operational'}
            </div>
            <div className="text-xs opacity-80">
              {services.length} monitored services · {healthPct}% healthy
            </div>
          </div>
        </div>
        <span className="rounded-full bg-white/80 px-3 py-1 text-xs font-semibold shadow-sm">
          {healthyCount}/{services.length} Healthy
        </span>
      </div>

      {/* Team Lead Escalation Banner */}
      {myEscalations.length > 0 && (
        <div className="rounded-2xl border border-rose-300 bg-rose-50 p-4 text-rose-900 shadow-sm">
          <div className="flex items-center gap-2 text-sm font-bold">
            <span className="h-2.5 w-2.5 animate-ping rounded-full bg-rose-600" />
            Team Lead Escalation Alert ({myEscalations.length})
          </div>
          <p className="mt-1 text-xs text-rose-800">
            The following active incidents breached SLA deadlines and were escalated to you:
          </p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {myEscalations.map((inc) => (
              <Link
                key={inc.id}
                to={`/incidents/${inc.id}`}
                className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-900 shadow-sm transition hover:bg-rose-100"
              >
                {inc.incidentNumber} — {inc.title}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Services
            </span>
            <span className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
              <IconServer className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {services.length}
          </div>
          <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div
              className="bg-emerald-500"
              style={{ width: `${(healthyCount / totalServices) * 100}%` }}
            />
            <div
              className="bg-amber-400"
              style={{ width: `${(degradedCount / totalServices) * 100}%` }}
            />
            <div
              className="bg-rose-500"
              style={{ width: `${(downCount / totalServices) * 100}%` }}
            />
          </div>
          <div className="mt-2 text-xs text-slate-500">
            {healthyCount} healthy · {degradedCount} degraded · {downCount} down
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Services Down
            </span>
            <span
              className={`rounded-lg p-2 ${
                downCount > 0 ? 'bg-rose-50 text-rose-600' : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <IconActivity className="h-4 w-4" />
            </span>
          </div>
          <div
            className={`mt-2 text-3xl font-bold tracking-tight ${
              downCount > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {downCount}
          </div>
          <div className="mt-2 text-xs text-slate-500">3 consecutive probe failures</div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Active Incidents
            </span>
            <span className="rounded-lg bg-amber-50 p-2 text-amber-600">
              <IconAlert className="h-4 w-4" />
            </span>
          </div>
          <div className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
            {activeIncidents.length}
          </div>
          <div className="mt-2 text-xs text-slate-500">{incidents.length} total recorded</div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              SLA Breaches
            </span>
            <span
              className={`rounded-lg p-2 ${
                escalatedIncidents.length > 0
                  ? 'bg-rose-50 text-rose-600'
                  : 'bg-emerald-50 text-emerald-600'
              }`}
            >
              <IconClock className="h-4 w-4" />
            </span>
          </div>
          <div
            className={`mt-2 text-3xl font-bold tracking-tight ${
              escalatedIncidents.length > 0 ? 'text-rose-600' : 'text-emerald-600'
            }`}
          >
            {escalatedIncidents.length}
          </div>
          <div className="mt-2 text-xs text-slate-500">Active escalated incidents</div>
        </div>
      </div>

      {user?.role === 'admin' && <DemoSwitchCard />}

      {/* Analytics summary (501 reserved for Code0, renders live metrics once implemented) */}
      {analyticsQuery.error?.status === 501 ? (
        <div className="rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="rounded bg-amber-200/70 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                TODO(code0)
              </span>
              <h2 className="mt-1.5 text-sm font-bold text-amber-950">
                Reliability Analytics Aggregation
              </h2>
              <p className="text-xs text-amber-800">
                <code className="font-mono">GET /api/analytics/summary</code> returns 501 until
                implemented with Code0 (MTTA, MTTR, and SLA compliance %).
              </p>
            </div>
            <div className="flex gap-4 text-center opacity-60">
              <div className="rounded-xl bg-white/80 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-slate-500">MTTA</div>
                <div className="text-sm font-bold text-slate-700">-- min</div>
              </div>
              <div className="rounded-xl bg-white/80 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-slate-500">MTTR</div>
                <div className="text-sm font-bold text-slate-700">-- min</div>
              </div>
              <div className="rounded-xl bg-white/80 px-3 py-2">
                <div className="text-[10px] font-semibold uppercase text-slate-500">SLA</div>
                <div className="text-sm font-bold text-slate-700">-- %</div>
              </div>
            </div>
          </div>
        </div>
      ) : analyticsQuery.data?.summary ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold text-slate-900">Reliability Metrics</h2>
          <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Mean Time to Acknowledge</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {Math.round(analyticsQuery.data.summary.mttaMinutes || 0)} min
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="text-xs text-slate-500">Mean Time to Resolve</div>
              <div className="mt-1 text-2xl font-bold text-slate-900">
                {Math.round(analyticsQuery.data.summary.mttrMinutes || 0)} min
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 p-4">
              <div className="text-xs text-slate-500">SLA Compliance</div>
              <div className="mt-1 text-2xl font-bold text-emerald-600">
                {Math.round(analyticsQuery.data.summary.slaComplianceRate || 0)}%
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* Main 2-column Operations Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Active Incidents</h2>
            <Link to="/incidents" className="text-xs font-semibold text-indigo-600 hover:underline">
              View all →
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/30"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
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
                      <p className="mt-1.5 truncate text-sm font-semibold text-slate-900">
                        {inc.title}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        Service: {inc.serviceId?.name || 'Unknown'} ·{' '}
                        {inc.assigneeId?.name || 'Unassigned'}
                      </p>
                    </div>
                    <StatusBadge status={inc.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-base font-bold text-slate-900">Service Health</h2>
            <Link to="/services" className="text-xs font-semibold text-indigo-600 hover:underline">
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-200/80 p-3.5 transition hover:border-indigo-300 hover:bg-indigo-50/30"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">{svc.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {svc.ownerTeamId?.name || '—'} ·{' '}
                        {svc.lastLatencyMs !== null ? `${svc.lastLatencyMs}ms` : 'Not checked'}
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
