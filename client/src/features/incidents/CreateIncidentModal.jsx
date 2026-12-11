import { useState } from 'react';
import { Modal } from '../../components/Modal';

export function CreateIncidentModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  error,
  services = [],
  assignees = []
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [severity, setSeverity] = useState('SEV2');
  const [serviceId, setServiceId] = useState('');
  const [assigneeId, setAssigneeId] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit({
      title,
      description,
      severity,
      serviceId: serviceId || services[0]?.id,
      assigneeId: assigneeId || null
    });
    setTitle('');
    setDescription('');
    setSeverity('SEV2');
    setAssigneeId('');
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Open New Incident">
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error.message}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700">Title</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Elevated 500 error rate on Payments"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Severity</label>
            <select
              value={severity}
              onChange={(e) => setSeverity(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="SEV1">SEV1 (15m ack / 4h resolve)</option>
              <option value="SEV2">SEV2 (30m ack / 8h resolve)</option>
              <option value="SEV3">SEV3 (2h ack / 24h resolve)</option>
              <option value="SEV4">SEV4 (8h ack / 72h resolve)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">Affected Service</label>
            <select
              required
              value={serviceId || services[0]?.id || ''}
              onChange={(e) => setServiceId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            >
              <option value="">Select service...</option>
              {services.map((svc) => (
                <option key={svc.id} value={svc.id}>
                  {svc.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">
            Assign To (optional)
          </label>
          <select
            value={assigneeId}
            onChange={(e) => setAssigneeId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Unassigned</option>
            {assignees.map((u) => (
              <option key={u.id} value={u.id}>
                {u.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Observed symptoms, customer impact, metrics..."
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting || services.length === 0}
            className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Opening...' : 'Open Incident'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
