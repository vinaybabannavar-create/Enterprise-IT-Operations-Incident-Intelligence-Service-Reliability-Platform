/**
 * TODO(code0): Implement Incident Filter & Pagination Component
 *
 * Contract:
 * Props:
 *   - filters: { status?: string, severity?: string, serviceId?: string, search?: string, page?: number, limit?: number }
 *   - services: Array<{ id: string, name: string }>
 *   - totalCount: number
 *   - onChange: (nextFilters) => void
 *
 * Expected UI:
 *   - Search box (matches title / incidentNumber)
 *   - Dropdowns for status (open, acknowledged, investigating, resolved, closed) and severity (SEV1..SEV4)
 *   - Service selector dropdown + Clear Filters button
 *   - Pagination controls (Previous / Page X of Y / Next)
 */
export function IncidentFilterBar() {
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
      <span className="rounded bg-amber-200/70 px-1.5 py-0.5 font-mono text-[11px] font-bold text-amber-950">
        TODO(code0)
      </span>
      <span>
        <strong>Incident Filter &amp; Pagination:</strong> Reserved component placeholder for Code0
        implementation (status, severity, service filters, search, and pagination).
      </span>
    </div>
  );
}
