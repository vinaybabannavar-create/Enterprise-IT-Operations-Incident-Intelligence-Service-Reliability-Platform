import { useState } from 'react';

export function IncidentActions({
  incident,
  assignees = [],
  canEdit = false,
  onTransition,
  onAssign,
  onRefresh,
  isBusy = false,
  actionError = null
}) {
  const [showResolveForm, setShowResolveForm] = useState(false);
  const [rootCause, setRootCause] = useState(incident.rootCause || '');
  const [fixNotes, setFixNotes] = useState(incident.fixNotes || '');

  if (!canEdit) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="text-sm font-semibold text-slate-900">Actions</h3>
        <p className="mt-2 text-xs text-slate-500">
          Read-only mode (`viewer`). Engineers and admins can transition and assign incidents.
        </p>
      </div>
    );
  }

  const handleResolve = async (e) => {
    e.preventDefault();
    await onTransition({
      status: 'resolved',
      version: incident.version,
      rootCause,
      fixNotes
    });
    setShowResolveForm(false);
  };

  const isConflict = actionError?.status === 409;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">Workflow & Assignment</h3>
        <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-mono text-slate-600">
          v{incident.version}
        </span>
      </div>

      {actionError && (
        <div
          className={`mt-3 rounded-lg border px-3 py-2 text-xs ${
            isConflict
              ? 'border-amber-300 bg-amber-50 text-amber-900'
              : 'border-rose-200 bg-rose-50 text-rose-800'
          }`}
        >
          <p className="font-semibold">{actionError.message}</p>
          {isConflict && onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="mt-1.5 rounded bg-amber-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-amber-700"
            >
              Refresh Latest State
            </button>
          )}
        </div>
      )}

      <div className="mt-4">
        <label className="block text-xs font-semibold text-slate-600">Assignee</label>
        <select
          disabled={isBusy}
          value={incident.assigneeId?.id || incident.assigneeId?._id || ''}
          onChange={(e) =>
            onAssign({
              assigneeId: e.target.value || null,
              version: incident.version
            })
          }
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
        >
          <option value="">Unassigned</option>
          {assignees.map((user) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {incident.status === 'open' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onTransition({ status: 'acknowledged', version: incident.version })}
            className="w-full rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-600 disabled:opacity-50"
          >
            Acknowledge Incident
          </button>
        )}

        {incident.status === 'acknowledged' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onTransition({ status: 'investigating', version: incident.version })}
            className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            Start Investigating
          </button>
        )}

        {incident.status === 'investigating' && !showResolveForm && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setShowResolveForm(true)}
            className="w-full rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            Resolve Incident...
          </button>
        )}

        {incident.status === 'resolved' && (
          <>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onTransition({ status: 'closed', version: incident.version })}
              className="flex-1 rounded-lg bg-slate-800 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-900 disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => onTransition({ status: 'open', version: incident.version })}
              className="flex-1 rounded-lg border border-amber-500 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
            >
              Reopen
            </button>
          </>
        )}

        {incident.status === 'closed' && (
          <p className="text-xs text-slate-500">This incident is closed. No further transitions allowed.</p>
        )}
      </div>

      {showResolveForm && incident.status === 'investigating' && (
        <form onSubmit={handleResolve} className="mt-4 space-y-3 border-t border-slate-200 pt-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Root Cause (required)
            </label>
            <textarea
              rows={2}
              required
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              placeholder="What caused this failure?"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Fix Notes (required)
            </label>
            <textarea
              rows={2}
              required
              value={fixNotes}
              onChange={(e) => setFixNotes(e.target.value)}
              placeholder="How was service restored?"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setShowResolveForm(false)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="flex-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              Confirm Resolve
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
