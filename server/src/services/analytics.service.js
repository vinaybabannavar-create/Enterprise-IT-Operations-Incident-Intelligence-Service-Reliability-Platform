const Incident = require('../models/Incident');

/**
 * Computes operational reliability metrics (MTTA, MTTR, SLA compliance rate,
 * and severity breakdown) using MongoDB's aggregation pipeline.
 *
 * @returns {Promise<{
 *   totalIncidents: number,
 *   activeIncidents: number,
 *   mttaMinutes: number,
 *   mttrMinutes: number,
 *   slaComplianceRate: number,
 *   bySeverity: Array<{ severity: string, count: number, ackBreaches: number, resolveBreaches: number }>
 * }>}
 */
async function getAnalyticsSummary() {
  const [result] = await Incident.aggregate([
    {
      $facet: {
        totals: [
          {
            $group: {
              _id: null,
              totalIncidents: { $sum: 1 },
              activeIncidents: {
                $sum: {
                  $cond: [
                    { $in: ['$status', Incident.ACTIVE_INCIDENT_STATUSES] },
                    1,
                    0
                  ]
                }
              },
              compliantCount: {
                $sum: {
                  $cond: [
                    {
                      $and: [
                        { $eq: ['$ackBreached', false] },
                        { $eq: ['$resolveBreached', false] }
                      ]
                    },
                    1,
                    0
                  ]
                }
              },
              avgAckMs: {
                $avg: {
                  $cond: [
                    { $ne: ['$acknowledgedAt', null] },
                    { $max: [0, { $subtract: ['$acknowledgedAt', '$createdAt'] }] },
                    null
                  ]
                }
              },
              avgResolveMs: {
                $avg: {
                  $cond: [
                    { $ne: ['$resolvedAt', null] },
                    { $max: [0, { $subtract: ['$resolvedAt', '$createdAt'] }] },
                    null
                  ]
                }
              }
            }
          }
        ],
        bySeverity: [
          {
            $group: {
              _id: '$severity',
              count: { $sum: 1 },
              ackBreaches: {
                $sum: { $cond: ['$ackBreached', 1, 0] }
              },
              resolveBreaches: {
                $sum: { $cond: ['$resolveBreached', 1, 0] }
              }
            }
          },
          { $sort: { _id: 1 } },
          {
            $project: {
              _id: 0,
              severity: '$_id',
              count: 1,
              ackBreaches: 1,
              resolveBreaches: 1
            }
          }
        ]
      }
    }
  ]);

  const totals = result?.totals?.[0];
  const totalIncidents = totals?.totalIncidents || 0;
  const activeIncidents = totals?.activeIncidents || 0;

  const round1 = (n) => Math.round(n * 10) / 10;
  const mttaMinutes = totals?.avgAckMs != null ? round1(totals.avgAckMs / 60000) : 0;
  const mttrMinutes = totals?.avgResolveMs != null ? round1(totals.avgResolveMs / 60000) : 0;
  const slaComplianceRate =
    totalIncidents > 0 ? round1(((totals.compliantCount || 0) / totalIncidents) * 100) : 100;

  return {
    totalIncidents,
    activeIncidents,
    mttaMinutes,
    mttrMinutes,
    slaComplianceRate,
    bySeverity: result?.bySeverity || []
  };
}

module.exports = { getAnalyticsSummary };
