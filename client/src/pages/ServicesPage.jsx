import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { servicesApi } from '../api/services.api';
import { teamsApi } from '../api/teams.api';
import { useAuth } from '../hooks/useAuth';
import { usePollingQuery } from '../hooks/usePollingQuery';
import { LoadingState, ErrorState, EmptyState } from '../components/StateFeedback';
import { StatusBadge } from '../components/StatusBadge';
import { ServiceFormModal } from '../features/services/ServiceFormModal';
import { IconBranch, IconServer } from '../components/Icons';

export function ServicesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const servicesQuery = usePollingQuery(['services'], servicesApi.list);
  const teamsQuery = usePollingQuery(['teams'], teamsApi.list);

  const createMutation = useMutation({
    mutationFn: servicesApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['services'] });
      setIsModalOpen(false);
    }
  });

  if (servicesQuery.isLoading) {
    return <LoadingState label="Loading service catalog..." />;
  }

  if (servicesQuery.error) {
    return <ErrorState error={servicesQuery.error} onRetry={servicesQuery.refetch} />;
  }

  const services = servicesQuery.data?.services || [];
  const teams = teamsQuery.data?.teams || [];
  const isAdmin = user?.role === 'admin';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Service Catalog</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Monitored HTTP endpoints, owning teams, and dependency topology.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              createMutation.reset();
              setIsModalOpen(true);
            }}
            className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
          >
            + Register Service
          </button>
        )}
      </div>

      {services.length === 0 ? (
        <EmptyState
          title="No services registered yet"
          description={
            isAdmin
              ? 'Register your first service to begin 60s health monitoring and dependency tracking.'
              : 'Ask an admin to register monitored services.'
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {services.map((svc) => (
            <Link
              key={svc.id}
              to={`/services/${svc.id}`}
              className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:border-indigo-300 hover:shadow-md"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <span className="rounded-xl bg-slate-100 p-2 text-slate-600 transition group-hover:bg-indigo-50 group-hover:text-indigo-600">
                      <IconServer className="h-4 w-4" />
                    </span>
                    <div>
                      <h2 className="text-sm font-bold text-slate-900">{svc.name}</h2>
                      <span className="text-[11px] font-medium text-slate-400">
                        {svc.ownerTeamId?.name || 'Unassigned team'}
                      </span>
                    </div>
                  </div>
                  <StatusBadge status={svc.status} kind="service" />
                </div>

                {svc.description && (
                  <p className="mt-3 line-clamp-2 text-xs leading-relaxed text-slate-600">
                    {svc.description}
                  </p>
                )}
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-medium text-slate-700">
                  <IconBranch className="h-3.5 w-3.5 text-slate-400" />
                  {svc.dependsOn?.length || 0} dep{svc.dependsOn?.length === 1 ? '' : 's'}
                </span>
                <span className="font-mono text-[11px]">
                  {svc.lastCheckedAt
                    ? `${svc.lastLatencyMs ?? '—'}ms · ${new Date(svc.lastCheckedAt).toLocaleTimeString()}`
                    : svc.monitoringEnabled
                      ? 'Pending probe'
                      : 'Monitor paused'}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      <ServiceFormModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSubmit={(payload) => createMutation.mutate(payload)}
        isSubmitting={createMutation.isPending}
        error={createMutation.error}
        teams={teams}
        allServices={services}
      />
    </div>
  );
}
