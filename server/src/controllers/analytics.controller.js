const asyncHandler = require('../utils/asyncHandler');

/**
 * TODO(code0): Implement Analytics Aggregation API
 * Contract for GET /api/analytics/summary:
 * 1. Aggregate Incident documents using MongoDB `$facet` or `$group`:
 *    - `totalIncidents`: total count
 *    - `activeIncidents`: count where status in ['open', 'acknowledged', 'investigating']
 *    - `mttaMinutes`: average of `(acknowledgedAt - createdAt) / 60000` where `acknowledgedAt != null`
 *    - `mttrMinutes`: average of `(resolvedAt - createdAt) / 60000` where `resolvedAt != null`
 *    - `slaComplianceRate`: percentage (0-100) of incidents where `ackBreached === false && resolveBreached === false`
 *    - `bySeverity`: breakdown array `[{ severity, count, ackBreaches, resolveBreaches }]`
 * 2. Return 200 `{ summary: { totalIncidents, activeIncidents, mttaMinutes, mttrMinutes, slaComplianceRate, bySeverity } }`.
 */
const getAnalyticsSummary = asyncHandler(async (_req, res) => {
  res.status(501).json({
    error: {
      code: 'NOT_IMPLEMENTED',
      message: 'Analytics aggregation is reserved for Code0 implementation',
      details: {
        todo: 'Compute MTTA, MTTR, and SLA compliance using MongoDB aggregation'
      }
    }
  });
});

module.exports = { getAnalyticsSummary };
