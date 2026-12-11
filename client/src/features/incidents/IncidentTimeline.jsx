import { useState } from 'react';

const EVENT_BADGE = {
  created: 'bg-sky-100 text-sky-800',
  status_changed: 'bg-indigo-100 text-indigo-800',
  assigned: 'bg-purple-100 text-purple-800',
  comment: 'bg-slate-100 text-slate-800',
  monitor_recovered: 'bg-emerald-100 text-emerald-800',
  sla_breach: 'bg-rose-100 text-rose-800',
  reopened: 'bg-amber-100 text-amber-800'
};

export function IncidentTimeline({
  events = [],
  canComment = false,
  onAddComment,
  isAddingComment = false
}) {
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;
    await onAddComment(message.trim());
    setMessage('');
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-slate-900">
          Append-Only Timeline ({events.length})
        </h3>
        <span className="text-xs text-slate-400">Immutable audit log</span>
      </div>

      <ol className="mt-4 space-y-3">
        {events.map((ev) => (
          <li key={ev.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className={`rounded px-2 py-0.5 text-xs font-semibold ${
                    EVENT_BADGE[ev.type] || 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {ev.type.replace('_', ' ')}
                </span>
                <span className="text-xs font-medium text-slate-700">
                  {ev.actorId?.name || 'System'}
                </span>
              </div>
              <span className="text-xs text-slate-400">
                {new Date(ev.createdAt).toLocaleString()}
              </span>
            </div>
            <p className="mt-1.5 text-sm text-slate-800">{ev.message}</p>
          </li>
        ))}
      </ol>

      {canComment && (
        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add investigation note or timeline update..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="submit"
            disabled={isAddingComment || !message.trim()}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
          >
            {isAddingComment ? 'Posting...' : 'Add Note'}
          </button>
        </form>
      )}
    </div>
  );
}
