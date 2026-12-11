import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { servicesApi } from '../api/services.api';
import { teamsApi } from '../api/teams.api';
import { useAuth } from '../hooks/useAuth';
import { usePollingQuery } from '../hooks/usePollingQuery';
import { LoadingState, ErrorState, EmptyState } from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { BlastRadiusTree } from '../features/services/BlastRadiusTree';
import { ServiceFormModal } from '../features/services/ServiceFormModal';

export function ServiceDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [deleteError, setDeleteError] = useState(null);

  const detailQuery = usePollingQuery(['services', id], () => servicesApi.getById(id));
  const allServicesQuery = usePollingQuery(['services'], servicesApi.list);
  const teamsQuery = usePollingQuery(['teams'], teamsApi.list);

  const updateMutation = useMutation({
    mutationFn: (payload) => servicesApi.update(id, payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      queryClient.invalidateQueries({ queryKey: ['services', id] });
      setIsEditOpen(false);
    }
  });

  const deleteMutation = useMutation({
    mutationFn: () => servicesApi.remove(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      navigate('/services');
    },
    onError: (err) => setDeleteError(err.message)
  });

  if (detailQuery.isLoading) {
    return <LoadingState label="Loading service telemetry..." />;
  }

  if (detailQuery.error) {
    return <ErrorState error={detailQuery.error} onRetry={detailQuery.refetch} />;
  }

  const { service, blastRadius = [], recentChecks = [] } = detailQuery.data || {};
  if (!service) {
    return <EmptyState title="Service not found" />;
  }

  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link to="/services" className="text-xs font-semibold text-indigo-600 hover:underline">
            ← Back to Service Catalog
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{service.name}</h1>
            <StatusBadge status={service.status} kind="service" />
          </div>
          {service.description && (
            <p className="mt-1 text-sm text-slate-600">{service.description}</p>
          )}
        </div>

        {isAdmin && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => {
                updateMutation.reset();
                setIsEditOpen(true);
              }}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
            >
              Edit Service
            </button>
            <button
              type="button"
              disabled={deleteMutation.isPending}
              onClick={() => deleteMutation.mutate()}
              className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100"
            >
              Delete
            </button>
          </div>
        )}
      </div>

      {deleteError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-800">
          {deleteError}
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Health Check URL
          </div>
          <div className="mt-1.5 break-all font-mono text-xs text-slate-800">
            {service.healthUrl}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Owner Team
          </div>
          <div className="mt-1.5 text-sm font-bold text-slate-900">
            {service.ownerTeamId?.name || '—'}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Monitoring: {service.monitoringEnabled ? 'Active (60s interval)' : 'Paused'}
          </div>
        </div>
        <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Probe Streaks
          </div>
          <div className="mt-1.5 text-sm text-slate-800">
            Failures: <strong>{service.consecutiveFailures}</strong> · Successes:{' '}
            <strong>{service.consecutiveSuccesses}</strong>
          </div>
          {service.lastError && (
            <div className="mt-1 truncate text-xs font-medium text-rose-600">
              Last error: {service.lastError}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Upstream Dependencies ({service.dependsOn?.length || 0})
          </h2>
          <p className="text-xs text-slate-500">Services that {service.name} relies on.</p>
          <div className="mt-3 space-y-2">
            {!service.dependsOn || service.dependsOn.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-xs text-slate-500">
                No upstream dependencies configured.
              </div>
            ) : (
              service.dependsOn.map((dep) => (
                <Link
                  key={dep.id}
                  to={`/services/${dep.id}`}
                  className="flex items-center justify-between rounded-xl border border-slate-200/80 px-3.5 py-2.5 text-sm transition hover:border-indigo-300 hover:bg-indigo-50/30"
                >
                  <span className="font-semibold text-slate-900">{dep.name}</span>
                  <StatusBadge status={dep.status} kind="service" />
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
          <h2 className="text-base font-bold text-slate-900">
            Blast Radius ({blastRadius.length})
          </h2>
          <p className="mb-3 text-xs text-slate-500">
            Direct and indirect downstream services impacted if {service.name} goes down.
          </p>
          <BlastRadiusTree blastRadius={blastRadius} rootServiceName={service.name} />
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Recent Health Checks (last 20)</h2>
          <span className="text-xs text-slate-400">7-day TTL retention</span>
        </div>
        {recentChecks.length === 0 ? (
          <p className="mt-3 text-sm text-slate-500">No health check runs recorded yet.</p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-xs">
              <thead>
                <tr className="text-left font-semibold uppercase tracking-wider text-slate-500">
                  <th className="py-2.5 pr-4">Checked At</th>
                  <th className="py-2.5 pr-4">Result</th>
                  <th className="py-2.5 pr-4">HTTP</th>
                  <th className="py-2.5 pr-4">Latency</th>
                  <th className="py-2.5">Error</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recentChecks.map((check) => (
                  <tr key={check.id}>
                    <td className="py-2.5 pr-4 text-slate-600">
                      {new Date(check.checkedAt).toLocaleString()}
                    </td>
                    <td className="py-2.5 pr-4">
                      <span
                        className={`rounded-md px-2 py-0.5 font-semibold ${
                          check.ok
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {check.ok ? 'PASS' : 'FAIL'}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono">{check.statusCode ?? '—'}</td>
                    <td className="py-2.5 pr-4 font-mono">{check.latencyMs}ms</td>
                    <td className="py-2.5 text-rose-700">{check.error || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ServiceFormModal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        onSubmit={(payload) => updateMutation.mutate(payload)}
        isSubmitting={updateMutation.isPending}
        error={updateMutation.error}
        teams={teamsQuery.data?.teams || []}
        allServices={allServicesQuery.data?.services || []}
        initialService={service}
      />
    </div>
  );
}
