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

const WORKFLOW_STEPS = ['open', 'acknowledged', 'investigating', 'resolved', 'closed'];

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
  const activeStepIdx = WORKFLOW_STEPS.indexOf(incident.status);

  return (
    <div className="space-y-6">
      <div>
        <Link to="/incidents" className="text-xs font-semibold text-indigo-600 hover:underline">
          ← Back to Incidents
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-2.5">
          <span className="rounded-md bg-slate-900 px-2.5 py-0.5 font-mono text-xs font-bold text-white">
            {incident.incidentNumber}
          </span>
          <SeverityBadge severity={incident.severity} />
          <StatusBadge status={incident.status} />
          <span className="rounded-md bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-700">
            {incident.source === 'monitor' ? 'Automated Monitor' : 'Manual'}
          </span>
        </div>
        <h1 className="mt-2.5 text-2xl font-bold tracking-tight text-slate-900">
          {incident.title}
        </h1>
        {incident.description && (
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{incident.description}</p>
        )}
        <p className="mt-2 text-xs text-slate-500">
          Affected Service:{' '}
          <Link
            to={`/services/${incident.serviceId?.id || incident.serviceId}`}
            className="font-semibold text-indigo-600 hover:underline"
          >
            {incident.serviceId?.name || 'Service'}
          </Link>{' '}
          · Owner Team: <strong className="text-slate-700">{incident.ownerTeamId?.name || '—'}</strong>
        </p>
      </div>

      {/* Workflow Progress Stepper */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {WORKFLOW_STEPS.map((step, idx) => {
            const reached = idx <= activeStepIdx;
            const current = idx === activeStepIdx;
            return (
              <div
                key={step}
                className={`flex min-w-[125px] flex-1 items-center gap-2 rounded-xl border px-3 py-2 text-xs font-semibold capitalize ${
                  current
                    ? 'border-indigo-500 bg-indigo-50 text-indigo-800'
                    : reached
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-slate-50 text-slate-400'
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ${
                    current
                      ? 'bg-indigo-600 text-white'
                      : reached
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-500'
                  }`}
                >
                  {idx + 1}
                </span>
                <span>{step}</span>
              </div>
            );
          })}
        </div>
      </div>

      {(incident.rootCause || incident.fixNotes) && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-950 shadow-sm">
          <h2 className="text-xs font-bold uppercase tracking-wider text-emerald-800">
            Resolution Summary
          </h2>
          {incident.rootCause && (
            <p className="mt-2">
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

          <section className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">
              Blast Radius ({blastRadius.length} downstream service
              {blastRadius.length === 1 ? '' : 's'})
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
