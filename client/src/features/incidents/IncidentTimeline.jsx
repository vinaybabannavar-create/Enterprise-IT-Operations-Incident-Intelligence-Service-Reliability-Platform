import { useState } from 'react';

const EVENT_BADGE = {
  created: 'bg-sky-100 text-sky-800',
  status_changed: 'bg-indigo-100 text-indigo-800',
  assigned: 'bg-purple-100 text-purple-800',
  comment: 'bg-slate-200 text-slate-800',
  monitor_recovered: 'bg-emerald-100 text-emerald-800',
  sla_breach: 'bg-rose-100 text-rose-800',
  reopened: 'bg-amber-100 text-amber-800'
};

const DOT_COLOR = {
  created: 'bg-sky-500',
  status_changed: 'bg-indigo-500',
  assigned: 'bg-purple-500',
  comment: 'bg-slate-400',
  monitor_recovered: 'bg-emerald-500',
  sla_breach: 'bg-rose-600',
  reopened: 'bg-amber-500'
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
    <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h3 className="text-sm font-bold text-slate-900">
          Append-Only Timeline ({events.length})
        </h3>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-500">
          Immutable audit log
        </span>
      </div>

      <ol className="relative mt-4 ml-2 space-y-4 border-l-2 border-slate-200 pl-5">
        {events.map((ev) => (
          <li key={ev.id} className="relative">
            <span
              className={`absolute -left-[27px] top-2 h-3 w-3 rounded-full ring-4 ring-white ${
                DOT_COLOR[ev.type] || 'bg-slate-400'
              }`}
            />
            <div className="rounded-xl border border-slate-100 bg-slate-50/80 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold capitalize ${
                      EVENT_BADGE[ev.type] || 'bg-slate-100 text-slate-800'
                    }`}
                  >
                    {ev.type.replace('_', ' ')}
                  </span>
                  <span className="text-xs font-semibold text-slate-700">
                    {ev.actorId?.name || 'System'}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400">
                  {new Date(ev.createdAt).toLocaleString()}
                </span>
              </div>
              <p className="mt-1.5 text-sm text-slate-800">{ev.message}</p>
            </div>
          </li>
        ))}
      </ol>

      {canComment && (
        <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Add investigation note or timeline update..."
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
          <button
            type="submit"
            disabled={isAddingComment || !message.trim()}
            className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
          >
            {isAddingComment ? 'Posting...' : 'Add Note'}
          </button>
        </form>
      )}
    </div>
  );
}
