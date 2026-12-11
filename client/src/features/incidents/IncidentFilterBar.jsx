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
    <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 px-4 py-3 text-xs text-amber-900">
      <span className="font-semibold">Incident Filter & Pagination (`TODO(code0)`):</span>{' '}
      Reserved component placeholder for Code0 implementation (status, severity, service filters,
      search, and pagination).
    </div>
  );
}
