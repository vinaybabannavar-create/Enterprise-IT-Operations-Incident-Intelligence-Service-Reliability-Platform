import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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

  const canWorkIncidents = user?.role === 'admin' || user?.role === 'engineer';

  const incidentsQuery = usePollingQuery(['incidents'], () => incidentsApi.list());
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
  const services = servicesQuery.data?.services || [];
  const assignees = assigneesQuery.data?.assignees || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Incidents</h1>
          <p className="text-sm text-slate-500">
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
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700"
          >
            + Open Incident
          </button>
        )}
      </div>

      {/* Reserved placeholder for Code0 */}
      <IncidentFilterBar />

      {incidents.length === 0 ? (
        <EmptyState
          title="No incidents found"
          description="Monitor-triggered and manually opened incidents will appear here."
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50">
                <tr className="text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th className="px-4 py-3">Incident</th>
                  <th className="px-4 py-3">Severity</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Assignee</th>
                  <th className="px-4 py-3">SLA</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {incidents.map((inc) => (
                  <tr key={inc.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <Link
                        to={`/incidents/${inc.id}`}
                        className="font-semibold text-indigo-600 hover:underline"
                      >
                        <span className="font-mono text-xs text-slate-500">
                          {inc.incidentNumber}
                        </span>{' '}
                        {inc.title}
                      </Link>
                      <div className="text-xs text-slate-400">
                        Source: {inc.source} · {new Date(inc.createdAt).toLocaleString()}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <SeverityBadge severity={inc.severity} />
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={inc.status} />
                    </td>
                    <td className="px-4 py-3 text-slate-700">{inc.serviceId?.name || '—'}</td>
                    <td className="px-4 py-3 text-slate-700">
                      {inc.assigneeId?.name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3">
                      {inc.ackBreached || inc.resolveBreached ? (
                        <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
                          Breached
                        </span>
                      ) : (
                        <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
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
