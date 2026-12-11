const Incident = require('../models/Incident');
const IncidentEvent = require('../models/IncidentEvent');
const Team = require('../models/Team');
const { runInTransaction } = require('./incident.service');

/**
 * Flags a single acknowledge SLA breach inside a transaction using an atomic guard
 * (`ackBreached: false`) so each breach is recorded at most once.
 *
 * @param {string} incidentId
 * @param {Date} now
 * @returns {Promise<boolean>} True if this call flagged the breach
 */
async function flagAckBreachOnce(incidentId, now) {
  return runInTransaction(async (session) => {
    const incident = await Incident.findById(incidentId).session(session);
    if (!incident || incident.status !== 'open' || incident.ackBreached) {
      return false;
    }

    const team = await Team.findById(incident.ownerTeamId).session(session);
    const teamLeadId = team ? team.leadUserId : null;

    const setFields = {
      ackBreached: true,
      ackBreachedAt: now
    };

    if (!incident.escalatedToUserId && teamLeadId) {
      setFields.escalatedToUserId = teamLeadId;
      setFields.escalatedAt = now;
    }

    const updated = await Incident.findOneAndUpdate(
      { _id: incident._id, status: 'open', ackBreached: false },
      { $set: setFields },
      { new: true, session }
    );

    if (!updated) {
      return false;
    }

    await IncidentEvent.create(
      [
        {
          incidentId: incident._id,
          type: 'sla_breach',
          actorId: null,
          message: 'Acknowledge SLA breached — escalated to team lead',
          metadata: {
            breachType: 'ack',
            deadlineAt: incident.ackDeadlineAt,
            breachedAt: now,
            escalatedToUserId: updated.escalatedToUserId?.toString() || null
          },
          createdAt: now
        }
      ],
      { session }
    );

    return true;
  });
}

/**
 * Flags a single resolve SLA breach inside a transaction using an atomic guard
 * (`resolveBreached: false`) so each breach is recorded at most once.
 *
 * @param {string} incidentId
 * @param {Date} now
 * @returns {Promise<boolean>} True if this call flagged the breach
 */
async function flagResolveBreachOnce(incidentId, now) {
  return runInTransaction(async (session) => {
    const incident = await Incident.findById(incidentId).session(session);
    if (
      !incident ||
      !Incident.ACTIVE_INCIDENT_STATUSES.includes(incident.status) ||
      incident.resolveBreached
    ) {
      return false;
    }

    const team = await Team.findById(incident.ownerTeamId).session(session);
    const teamLeadId = team ? team.leadUserId : null;

    const setFields = {
      resolveBreached: true,
      resolveBreachedAt: now
    };

    if (!incident.escalatedToUserId && teamLeadId) {
      setFields.escalatedToUserId = teamLeadId;
      setFields.escalatedAt = now;
    }

    const updated = await Incident.findOneAndUpdate(
      {
        _id: incident._id,
        status: { $in: Incident.ACTIVE_INCIDENT_STATUSES },
        resolveBreached: false
      },
      { $set: setFields },
      { new: true, session }
    );

    if (!updated) {
      return false;
    }

    await IncidentEvent.create(
      [
        {
          incidentId: incident._id,
          type: 'sla_breach',
          actorId: null,
          message: 'Resolve SLA breached — escalated to team lead',
          metadata: {
            breachType: 'resolve',
            deadlineAt: incident.resolveDeadlineAt,
            breachedAt: now,
            escalatedToUserId: updated.escalatedToUserId?.toString() || null
          },
          createdAt: now
        }
      ],
      { session }
    );

    return true;
  });
}

/**
 * Scans active incidents for overdue acknowledge or resolve SLA deadlines,
 * flags each breach once, escalates to the owning team lead in-app, and writes
 * `sla_breach` timeline events.
 *
 * @param {Date} [now=new Date()]
 * @returns {Promise<{ ackBreachesFlagged: number, resolveBreachesFlagged: number }>}
 */
async function checkSlaBreaches(now = new Date()) {
  const overdueAck = await Incident.find({
    status: 'open',
    ackBreached: false,
    ackDeadlineAt: { $lt: now }
  }).select('_id');

  let ackBreachesFlagged = 0;
  for (const inc of overdueAck) {
    const flagged = await flagAckBreachOnce(inc._id.toString(), now);
    if (flagged) ackBreachesFlagged += 1;
  }

  const overdueResolve = await Incident.find({
    status: { $in: Incident.ACTIVE_INCIDENT_STATUSES },
    resolveBreached: false,
    resolveDeadlineAt: { $lt: now }
  }).select('_id');

  let resolveBreachesFlagged = 0;
  for (const inc of overdueResolve) {
    const flagged = await flagResolveBreachOnce(inc._id.toString(), now);
    if (flagged) resolveBreachesFlagged += 1;
  }

  return { ackBreachesFlagged, resolveBreachesFlagged };
}

module.exports = {
  checkSlaBreaches,
  flagAckBreachOnce,
  flagResolveBreachOnce
};
