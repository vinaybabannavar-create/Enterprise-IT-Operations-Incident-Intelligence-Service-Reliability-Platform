import { useEffect, useState } from 'react';
import { Modal } from '../../components/Modal';

export function ServiceFormModal({
  isOpen,
  onClose,
  onSubmit,
  isSubmitting,
  error,
  teams = [],
  allServices = [],
  initialService = null
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [ownerTeamId, setOwnerTeamId] = useState('');
  const [healthUrl, setHealthUrl] = useState('');
  const [dependsOn, setDependsOn] = useState([]);
  const [monitoringEnabled, setMonitoringEnabled] = useState(true);

  useEffect(() => {
    if (initialService) {
      setName(initialService.name || '');
      setDescription(initialService.description || '');
      setOwnerTeamId(initialService.ownerTeamId?.id || initialService.ownerTeamId?._id || '');
      setHealthUrl(initialService.healthUrl || '');
      setDependsOn(
        (initialService.dependsOn || []).map((d) => (typeof d === 'string' ? d : d.id || d._id))
      );
      setMonitoringEnabled(initialService.monitoringEnabled ?? true);
    } else {
      setName('');
      setDescription('');
      setOwnerTeamId(teams[0]?.id || '');
      setHealthUrl('');
      setDependsOn([]);
      setMonitoringEnabled(true);
    }
  }, [initialService, isOpen, teams]);

  const toggleDep = (id) => {
    setDependsOn((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      name,
      description,
      ownerTeamId,
      healthUrl,
      dependsOn,
      monitoringEnabled
    });
  };

  const availableDeps = allServices.filter((svc) => svc.id !== initialService?.id);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={initialService ? `Edit ${initialService.name}` : 'Register New Service'}
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
            {error.message}
          </div>
        )}

        <div>
          <label className="block text-xs font-semibold text-slate-700">Service Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Checkout API"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Owner Team</label>
          <select
            required
            value={ownerTeamId}
            onChange={(e) => setOwnerTeamId(e.target.value)}
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          >
            <option value="">Select team...</option>
            {teams.map((team) => (
              <option key={team.id} value={team.id}>
                {team.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Health Check URL</label>
          <input
            type="url"
            required
            value={healthUrl}
            onChange={(e) => setHealthUrl(e.target.value)}
            placeholder="https://status.example.com/health"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700">Description</label>
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short summary of what this service does"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
        </div>

        {availableDeps.length > 0 && (
          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Depends On (upstream services)
            </label>
            <div className="mt-1.5 max-h-36 space-y-1.5 overflow-y-auto rounded-lg border border-slate-200 p-2.5">
              {availableDeps.map((svc) => (
                <label key={svc.id} className="flex items-center gap-2 text-sm text-slate-700">
                  <input
                    type="checkbox"
                    checked={dependsOn.includes(svc.id)}
                    onChange={() => toggleDep(svc.id)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>{svc.name}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <label className="flex items-center gap-2 text-sm text-slate-700">
          <input
            type="checkbox"
            checked={monitoringEnabled}
            onChange={(e) => setMonitoringEnabled(e.target.checked)}
            className="rounded border-slate-300 text-indigo-600"
          />
          <span>Enable automated 60s health monitoring</span>
        </label>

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
            disabled={isSubmitting}
            className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {isSubmitting ? 'Saving...' : initialService ? 'Save Changes' : 'Create Service'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
