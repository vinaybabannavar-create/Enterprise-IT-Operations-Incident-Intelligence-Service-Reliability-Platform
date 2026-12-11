import { useState } from 'react';
import { Link } from 'react-router-dom';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { incidentsApi } from '../api/incidents.api';
import { servicesApi } from '../api/services.api';
import { usersApi } from '../api/users.api';
import { useAuth } from '../hooks/useAuth';
import { usePollingQuery } from '../hooks/usePollingQuery';
import { LoadingState, ErrorState, EmptyState } from '../components/StateFeedback';
import { SeverityBadge } from '../components/SeverityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { IncidentFilterBar } from '../features/incidents/IncidentFilterBar';
import { CreateIncidentModal } from '../features/incidents/CreateIncidentModal';

export function IncidentsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    severity: '',
    serviceId: '',
    page: 1,
    limit: 10
  });

  const canWorkIncidents = user?.role === 'admin' || user?.role === 'engineer';

  const incidentsQuery = usePollingQuery(['incidents', filters], () => incidentsApi.list(filters), {
    placeholderData: keepPreviousData
  });
  const servicesQuery = usePollingQuery(['services'], servicesApi.list);
  const assigneesQuery = useQuery({
    queryKey: ['users', 'assignees'],
    queryFn: usersApi.listAssignees,
    enabled: canWorkIncidents
  });

  const createMutation = useMutation({
    mutationFn: incidentsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['incidents'] });
      setIsCreateOpen(false);
    }
  });

  if (incidentsQuery.isLoading) {
    return <LoadingState label="Loading incidents..." />;
  }

  if (incidentsQuery.error) {
    return <ErrorState error={incidentsQuery.error} onRetry={incidentsQuery.refetch} />;
  }

  const incidents = incidentsQuery.data?.incidents || [];
  const pagination = incidentsQuery.data?.pagination || {
    total: incidents.length,
    page: 1,
    limit: 10,
    totalPages: 1
  };
  const services = servicesQuery.data?.services || [];
  const assignees = assigneesQuery.data?.assignees || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Incidents</h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Track outages, SLA deadlines, ownership, and resolution history.
          </p>
        </div>

        {canWorkIncidents && (
          <button
            type="button"
            onClick={() => {
              createMutation.reset();
              setIsCreateOpen(true);
            }}
            className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700"
          >
            + Open Incident
          </button>
        )}
      </div>

      <IncidentFilterBar
        filters={filters}
        services={services}
        pagination={pagination}
        onChange={setFilters}
      />

      {incidents.length === 0 ? (
        <EmptyState
          title="No incidents found"
          description="Monitor-triggered and manually opened incidents will appear here."
        />
      ) : (
        <>
          {/* Mobile Card Layout */}
          <div className="space-y-3 md:hidden">
            {incidents.map((inc) => (
              <Link
                key={inc.id}
                to={`/incidents/${inc.id}`}
                className="block rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm transition hover:border-indigo-300"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-slate-500">
                      {inc.incidentNumber}
                    </span>
                    <SeverityBadge severity={inc.severity} />
                  </div>
                  <StatusBadge status={inc.status} />
                </div>
                <div className="mt-2 text-sm font-bold text-slate-900">{inc.title}</div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <span>{inc.serviceId?.name || '—'}</span>
                  <span>{inc.assigneeId?.name || 'Unassigned'}</span>
                  {inc.ackBreached || inc.resolveBreached ? (
                    <span className="rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                      Breached
                    </span>
                  ) : (
                    <span className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                      On Track
                    </span>
                  )}
                </div>
              </Link>
            ))}
          </div>

          {/* Desktop Table Layout */}
          <div className="hidden overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm md:block">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-slate-200 text-sm">
                <thead className="bg-slate-50/80">
                  <tr className="text-left text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3.5">Incident</th>
                    <th className="px-4 py-3.5">Severity</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Service</th>
                    <th className="px-4 py-3.5">Assignee</th>
                    <th className="px-4 py-3.5">SLA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {incidents.map((inc) => (
                    <tr key={inc.id} className="transition hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/incidents/${inc.id}`}
                          className="font-semibold text-slate-900 hover:text-indigo-600"
                        >
                          <span className="mr-2 font-mono text-xs font-bold text-indigo-600">
                            {inc.incidentNumber}
                          </span>
                          {inc.title}
                        </Link>
                        <div className="mt-0.5 text-xs text-slate-400">
                          {inc.source === 'monitor' ? 'Automated Monitor' : 'Manual'} ·{' '}
                          {new Date(inc.createdAt).toLocaleString()}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <SeverityBadge severity={inc.severity} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={inc.status} />
                      </td>
                      <td className="px-4 py-3.5 text-slate-700">{inc.serviceId?.name || '—'}</td>
                      <td className="px-4 py-3.5 text-slate-700">
                        {inc.assigneeId?.name || 'Unassigned'}
                      </td>
                      <td className="px-4 py-3.5">
                        {inc.ackBreached || inc.resolveBreached ? (
                          <span className="rounded-md bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                            Breached
                          </span>
                        ) : (
                          <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                            On Track
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <CreateIncidentModal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onSubmit={(payload) => createMutation.mutateAsync(payload)}
        isSubmitting={createMutation.isPending}
        error={createMutation.error}
        services={services}
        assignees={assignees}
      />
    </div>
  );
}
