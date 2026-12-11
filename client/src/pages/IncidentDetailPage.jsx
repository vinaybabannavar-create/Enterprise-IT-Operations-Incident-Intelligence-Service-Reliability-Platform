import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { incidentsApi } from '../api/incidents.api';
import { usersApi } from '../api/users.api';
import { useAuth } from '../hooks/useAuth';
import { usePollingQuery } from '../hooks/usePollingQuery';
import { LoadingState, ErrorState, EmptyState } from '../components/StateFeedback';
import { SeverityBadge } from '../components/SeverityBadge';
import { StatusBadge } from '../components/StatusBadge';
import { SlaCountdown } from '../features/incidents/SlaCountdown';
import { IncidentActions } from '../features/incidents/IncidentActions';
import { IncidentTimeline } from '../features/incidents/IncidentTimeline';
import { SimilarIncidents } from '../features/incidents/SimilarIncidents';
import { BlastRadiusTree } from '../features/services/BlastRadiusTree';

export function IncidentDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [actionError, setActionError] = useState(null);

  const canWorkIncidents = user?.role === 'admin' || user?.role === 'engineer';

  const detailQuery = usePollingQuery(['incidents', id], () => incidentsApi.getById(id));
  const assigneesQuery = useQuery({
    queryKey: ['users', 'assignees'],
    queryFn: usersApi.listAssignees,
    enabled: canWorkIncidents
  });

  const refreshDetail = () => {
    setActionError(null);
    queryClient.invalidateQueries({ queryKey: ['incidents'] });
    queryClient.invalidateQueries({ queryKey: ['incidents', id] });
  };

  const transitionMutation = useMutation({
    mutationFn: (payload) => incidentsApi.transition(id, payload),
    onSuccess: () => refreshDetail(),
    onError: (err) => setActionError(err)
  });

  const assignMutation = useMutation({
    mutationFn: (payload) => incidentsApi.assign(id, payload),
    onSuccess: () => refreshDetail(),
    onError: (err) => setActionError(err)
  });

  const commentMutation = useMutation({
    mutationFn: (message) => incidentsApi.addComment(id, { message }),
    onSuccess: () => refreshDetail(),
    onError: (err) => setActionError(err)
  });

  if (detailQuery.isLoading) {
    return <LoadingState label="Loading incident detail..." />;
  }

  if (detailQuery.error) {
    return <ErrorState error={detailQuery.error} onRetry={detailQuery.refetch} />;
  }

  const { incident, events = [], blastRadius = [] } = detailQuery.data || {};
  if (!incident) {
    return <EmptyState title="Incident not found" />;
  }

  const isBusy =
    transitionMutation.isPending || assignMutation.isPending || commentMutation.isPending;

  return (
    <div className="space-y-6">
      <div>
        <Link to="/incidents" className="text-xs font-semibold text-indigo-600 hover:underline">
          ← Back to Incidents
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <span className="font-mono text-sm font-bold text-slate-500">
            {incident.incidentNumber}
          </span>
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-700">
            {incident.source}
          </span>
        </div>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{incident.title}</h1>
        {incident.description && (
          <p className="mt-1.5 text-sm text-slate-600">{incident.description}</p>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Affected Service:{' '}
          <Link
            to={`/services/${incident.serviceId?.id || incident.serviceId}`}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {incident.serviceId?.name || 'Service'}
          </Link>{' '}
          · Owner Team: <strong>{incident.ownerTeamId?.name || '—'}</strong>
        </p>
      </div>

      {(incident.rootCause || incident.fixNotes) && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Resolution Summary
          </h2>
          {incident.rootCause && (
            <p className="mt-1.5">
              <strong>Root Cause:</strong> {incident.rootCause}
            </p>
          )}
          {incident.fixNotes && (
            <p className="mt-1">
              <strong>Fix Notes:</strong> {incident.fixNotes}
            </p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <IncidentTimeline
            events={events}
            canComment={canWorkIncidents}
            onAddComment={(msg) => commentMutation.mutateAsync(msg)}
            isAddingComment={commentMutation.isPending}
          />

          <section className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              Blast Radius ({blastRadius.length} downstream service{blastRadius.length === 1 ? '' : 's'})
            </h3>
            <p className="mb-3 text-xs text-slate-500">
              Direct and indirect services affected through dependency chains.
            </p>
            <BlastRadiusTree
              blastRadius={blastRadius}
              rootServiceName={incident.serviceId?.name}
            />
          </section>

          <SimilarIncidents incidentId={id} />
        </div>

        <div className="space-y-6">
          <SlaCountdown incident={incident} />
          <IncidentActions
            incident={incident}
            assignees={assigneesQuery.data?.assignees || []}
            canEdit={canWorkIncidents}
            onTransition={(payload) => transitionMutation.mutateAsync(payload)}
            onAssign={(payload) => assignMutation.mutateAsync(payload)}
            onRefresh={refreshDetail}
            isBusy={isBusy}
            actionError={actionError}
          />
        </div>
      </div>
    </div>
  );
}
