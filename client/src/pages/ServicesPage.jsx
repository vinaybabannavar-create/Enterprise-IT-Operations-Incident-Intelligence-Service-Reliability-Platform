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
    return <LoadingState label="Loading services..." />;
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
          <h1 className="text-2xl font-bold text-slate-900">Services & Dependencies</h1>
          <p className="text-sm text-slate-500">
            Monitored endpoints, ownership teams, and upstream dependencies.
          </p>
        </div>

        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              createMutation.reset();
              setIsModalOpen(true);
            }}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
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
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {services.map((svc) => (
            <Link
              key={svc.id}
              to={`/services/${svc.id}`}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-sm"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">{svc.name}</h2>
                  <StatusBadge status={svc.status} kind="service" />
                </div>
                {svc.description && (
                  <p className="mt-1.5 line-clamp-2 text-xs text-slate-600">{svc.description}</p>
                )}
              </div>

              <dl className="mt-4 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <div className="flex justify-between">
                  <dt>Owner Team</dt>
                  <dd className="font-medium text-slate-800">{svc.ownerTeamId?.name || '—'}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Dependencies</dt>
                  <dd className="font-medium text-slate-800">{svc.dependsOn?.length || 0}</dd>
                </div>
                <div className="flex justify-between">
                  <dt>Last Check</dt>
                  <dd>
                    {svc.lastCheckedAt
                      ? `${svc.lastLatencyMs ?? '—'}ms (${new Date(svc.lastCheckedAt).toLocaleTimeString()})`
                      : 'Pending'}
                  </dd>
                </div>
              </dl>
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
