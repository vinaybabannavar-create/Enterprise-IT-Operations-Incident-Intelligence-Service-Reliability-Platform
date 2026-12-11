import { useState } from 'react';
import { useCountdown } from '../../hooks/useCountdown';

function SlaRow({ label, deadlineAt, completedAt, breached }) {
  const isCompleted = Boolean(completedAt);
  const { text, overdue } = useCountdown(deadlineAt, isCompleted);

  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        {breached ? (
          <span className="rounded bg-rose-100 px-2 py-0.5 text-xs font-bold text-rose-800">
            BREACHED
          </span>
        ) : isCompleted ? (
          <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-bold text-emerald-800">
            MET
          </span>
        ) : (
          <span
            className={`rounded px-2 py-0.5 text-xs font-semibold ${
              overdue ? 'bg-rose-100 text-rose-800' : 'bg-indigo-100 text-indigo-800'
            }`}
          >
            {text}
          </span>
        )}
      </div>
      <div className="mt-1 text-xs text-slate-500">
        Deadline: {deadlineAt ? new Date(deadlineAt).toLocaleString() : '—'}
      </div>
    </div>
  );
}

export function SlaCountdown({ incident }) {
  const [showTimestamps, setShowTimestamps] = useState(false);

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">SLA Targets</h3>
        <button
          type="button"
          onClick={() => setShowTimestamps((prev) => !prev)}
          className="text-xs font-medium text-indigo-600 hover:text-indigo-700"
        >
          {showTimestamps ? 'Hide timestamps' : 'Timestamps'}
        </button>
      </div>

      <div className="mt-3 space-y-2.5">
        <SlaRow
          label="Acknowledge SLA"
          deadlineAt={incident.ackDeadlineAt}
          completedAt={incident.acknowledgedAt}
          breached={incident.ackBreached}
        />
        <SlaRow
          label="Resolve SLA"
          deadlineAt={incident.resolveDeadlineAt}
          completedAt={incident.resolvedAt}
          breached={incident.resolveBreached}
        />
      </div>

      {incident.escalatedToUserId && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
          Escalated to team lead:{' '}
          <span className="font-semibold">
            {incident.escalatedToUserId.name || incident.escalatedToUserId}
          </span>
        </div>
      )}

      {showTimestamps && (
        <dl className="mt-3 space-y-1 border-t border-slate-100 pt-3 text-xs text-slate-500">
          <div className="flex justify-between">
            <dt>Opened</dt>
            <dd>{new Date(incident.createdAt).toLocaleString()}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Acknowledged</dt>
            <dd>
              {incident.acknowledgedAt ? new Date(incident.acknowledgedAt).toLocaleString() : '—'}
            </dd>
          </div>
          <div className="flex justify-between">
            <dt>Resolved</dt>
            <dd>{incident.resolvedAt ? new Date(incident.resolvedAt).toLocaleString() : '—'}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}
