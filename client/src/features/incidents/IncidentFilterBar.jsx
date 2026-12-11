export function IncidentFilterBar({
  filters,
  services = [],
  pagination = { total: 0, page: 1, limit: 10, totalPages: 1 },
  onChange
}) {
  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.status) ||
    Boolean(filters.severity) ||
    Boolean(filters.serviceId);

  const updateFilter = (patch) => {
    onChange({
      ...filters,
      ...patch,
      page: 1
    });
  };

  const clearFilters = () => {
    onChange({
      search: '',
      status: '',
      severity: '',
      serviceId: '',
      page: 1,
      limit: filters.limit || 10
    });
  };

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <label className="sr-only" htmlFor="incident-search">
            Search incidents
          </label>
          <input
            id="incident-search"
            type="text"
            value={filters.search || ''}
            onChange={(e) => updateFilter({ search: e.target.value })}
            placeholder="Search by INC-0001 or title..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        <select
          aria-label="Filter by status"
          value={filters.status || ''}
          onChange={(e) => updateFilter({ status: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="investigating">Investigating</option>
          <option value="resolved">Resolved</option>
          <option value="closed">Closed</option>
        </select>

        <select
          aria-label="Filter by severity"
          value={filters.severity || ''}
          onChange={(e) => updateFilter({ severity: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Severities</option>
          <option value="SEV1">SEV1</option>
          <option value="SEV2">SEV2</option>
          <option value="SEV3">SEV3</option>
          <option value="SEV4">SEV4</option>
        </select>

        <select
          aria-label="Filter by service"
          value={filters.serviceId || ''}
          onChange={(e) => updateFilter({ serviceId: e.target.value })}
          className="rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Services</option>
          {services.map((svc) => (
            <option key={svc.id} value={svc.id}>
              {svc.name}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
        <div className="flex items-center gap-3">
          <span>
            <strong className="text-slate-800">{pagination.total}</strong> incident
            {pagination.total === 1 ? '' : 's'} matched
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-semibold text-indigo-600 hover:text-indigo-700"
            >
              Clear filters
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={pagination.page <= 1}
            onClick={() => onChange({ ...filters, page: pagination.page - 1 })}
            className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Previous
          </button>
          <span className="font-medium text-slate-700">
            Page {pagination.page} of {pagination.totalPages}
          </span>
          <button
            type="button"
            disabled={pagination.page >= pagination.totalPages}
            onClick={() => onChange({ ...filters, page: pagination.page + 1 })}
            className="rounded-lg border border-slate-200 px-2.5 py-1 font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-40"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
