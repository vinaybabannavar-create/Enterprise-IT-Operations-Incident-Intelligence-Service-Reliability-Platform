import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { teamsApi } from '../../api/teams.api';
import { Modal } from '../../components/Modal';

export function TeamsManager({ teams = [], users = [] }) {
  const queryClient = useQueryClient();
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTeam, setEditingTeam] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [leadUserId, setLeadUserId] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);

  const activeUsers = users.filter((u) => u.isActive);

  const openCreate = () => {
    setEditingTeam(null);
    setName('');
    setDescription('');
    setLeadUserId(activeUsers[0]?.id || '');
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEdit = (team) => {
    setEditingTeam(team);
    setName(team.name);
    setDescription(team.description || '');
    setLeadUserId(team.leadUserId?.id || team.leadUserId?._id || '');
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const saveMutation = useMutation({
    mutationFn: (payload) =>
      editingTeam ? teamsApi.update(editingTeam.id, payload) : teamsApi.create(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      setIsModalOpen(false);
      setErrorMsg(null);
    },
    onError: (err) => setErrorMsg(err.message)
  });

  const deleteMutation = useMutation({
    mutationFn: teamsApi.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['teams'] });
      setErrorMsg(null);
    },
    onError: (err) => setErrorMsg(err.message)
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    saveMutation.mutate({ name, description, leadUserId });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900">Teams & Escalation Leads</h2>
          <p className="text-xs text-slate-500">
            SLA breaches escalate in-app to the owning team&apos;s lead.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-700"
        >
          + Create Team
        </button>
      </div>

      {errorMsg && !isModalOpen && (
        <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
          {errorMsg}
        </div>
      )}

      {teams.length === 0 ? (
        <p className="mt-4 text-sm text-slate-500">No teams configured yet.</p>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
          {teams.map((team) => (
            <div
              key={team.id}
              className="flex flex-col justify-between rounded-lg border border-slate-200 bg-slate-50 p-4"
            >
              <div>
                <h3 className="text-sm font-semibold text-slate-900">{team.name}</h3>
                {team.description && (
                  <p className="mt-1 text-xs text-slate-600">{team.description}</p>
                )}
                <p className="mt-2 text-xs text-slate-500">
                  Team Lead:{' '}
                  <span className="font-semibold text-slate-800">
                    {team.leadUserId?.name || 'Unknown'}
                  </span>
                </p>
              </div>
              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(team)}
                  className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100"
                >
                  Edit
                </button>
                <button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => deleteMutation.mutate(team.id)}
                  className="rounded border border-rose-200 bg-white px-2.5 py-1 text-xs font-medium text-rose-700 hover:bg-rose-50"
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingTeam ? `Edit ${editingTeam.name}` : 'Create Team'}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              {errorMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700">Team Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Team Lead</label>
            <select
              required
              value={leadUserId}
              onChange={(e) => setLeadUserId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            >
              <option value="">Select lead...</option>
              {activeUsers.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.name} ({u.role})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700">Description</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saveMutation.isPending}
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              {saveMutation.isPending ? 'Saving...' : 'Save Team'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
