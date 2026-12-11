const mongoose = require('mongoose');
const Incident = require('../models/Incident');
const IncidentEvent = require('../models/IncidentEvent');
const Service = require('../models/Service');
const Team = require('../models/Team');
const User = require('../models/User');
const { getNextIncidentNumber } = require('../models/Counter');
const { calculateSlaDeadlines } = require('../utils/sla');
const serviceService = require('./service.service');
const AppError = require('../utils/AppError');

const ALLOWED_TRANSITIONS = Object.freeze({
  open: ['acknowledged'],
  acknowledged: ['investigating'],
  investigating: ['resolved'],
  resolved: ['closed', 'open'],
  closed: []
});

/**
 * Runs `fn(session)` inside a MongoDB transaction if no session is already provided.
 * @template T
 * @param {(session: import('mongoose').ClientSession) => Promise<T>} fn
 * @param {import('mongoose').ClientSession} [existingSession]
 * @returns {Promise<T>}
 */
async function runInTransaction(fn, existingSession = null) {
  if (existingSession) {
    return fn(existingSession);
  }

  const session = await mongoose.startSession();
  let result;
  try {
    await session.withTransaction(async () => {
      result = await fn(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

/**
 * Populates common references on an Incident document.
 * @param {import('mongoose').Query} query
 */
function populateIncidentFields(query) {
  return query
    .populate('serviceId', 'name slug status')
    .populate('ownerTeamId', 'name leadUserId')
    .populate('assigneeId', 'name role')
    .populate('createdById', 'name role')
    .populate('escalatedToUserId', 'name role');
}

/**
 * Lists incidents matching optional filters, sorted newest first.
 * @param {{ status?: string, severity?: string, serviceId?: string, source?: string }} [filters]
 * @returns {Promise<object[]>}
 */
async function listIncidents(filters = {}) {
  const query = {};
  if (filters.status) query.status = filters.status;
  if (filters.severity) query.severity = filters.severity;
  if (filters.serviceId) query.serviceId = filters.serviceId;
  if (filters.source) query.source = filters.source;

  const incidents = await populateIncidentFields(
    Incident.find(query).sort({ createdAt: -1 })
  );
  return incidents.map((inc) => inc.toJSON());
}

/**
 * Fetches an incident, its chronological timeline events, and its service blast radius.
 * @param {string} incidentId
 * @returns {Promise<{ incident: object, events: object[], blastRadius: object[] }>}
 */
async function getIncidentById(incidentId) {
  const incident = await populateIncidentFields(Incident.findById(incidentId));
  if (!incident) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
  }

  const serviceId = incident.serviceId?._id
    ? incident.serviceId._id.toString()
    : incident.serviceId.toString();

  const [events, blastRadius] = await Promise.all([
    IncidentEvent.find({ incidentId })
      .populate('actorId', 'name role')
      .sort({ createdAt: 1 }),
    serviceService.getBlastRadius(serviceId)
  ]);

  return {
    incident: incident.toJSON(),
    events: events.map((ev) => ev.toJSON()),
    blastRadius
  };
}

/**
 * Creates a new incident (manual or monitor-triggered) and writes the initial `created`
 * timeline event in the same transaction.
 *
 * @param {{
 *   title: string,
 *   description?: string,
 *   severity: 'SEV1'|'SEV2'|'SEV3'|'SEV4',
 *   serviceId: string,
 *   assigneeId?: string|null,
 *   source?: 'manual'|'monitor',
 *   createdById?: string|null
 * }} input
 * @param {import('mongoose').ClientSession} [existingSession]
 * @returns {Promise<object>}
 */
async function createIncident(input, existingSession = null) {
  const createdId = await runInTransaction(async (session) => {
    const service = await Service.findById(input.serviceId).session(session);
    if (!service) {
      throw new AppError(404, 'SERVICE_NOT_FOUND', 'Target service not found');
    }

    if (input.assigneeId) {
      const assignee = await User.findById(input.assigneeId).session(session);
      if (!assignee || !assignee.isActive || !['admin', 'engineer'].includes(assignee.role)) {
        throw new AppError(
          400,
          'INVALID_ASSIGNEE',
          'Assignee must be an active engineer or admin'
        );
      }
    }

    const now = new Date();
    const { ackDeadlineAt, resolveDeadlineAt } = calculateSlaDeadlines(input.severity, now);
    const incidentNumber = await getNextIncidentNumber(session);
    const source = input.source || 'manual';

    let created;
    try {
      const docs = await Incident.create(
        [
          {
            incidentNumber,
            title: input.title,
            description: input.description || '',
            severity: input.severity,
            status: 'open',
            source,
            serviceId: service._id,
            ownerTeamId: service.ownerTeamId,
            assigneeId: input.assigneeId || null,
            createdById: input.createdById || null,
            version: 1,
            ackDeadlineAt,
            resolveDeadlineAt
          }
        ],
        { session }
      );
      created = docs[0];
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError(
          409,
          'ACTIVE_MONITOR_INCIDENT_EXISTS',
          'An active monitor incident already exists for this service'
        );
      }
      throw err;
    }

    const originLabel = source === 'monitor' ? 'automated health monitor' : 'user';
    await IncidentEvent.create(
      [
        {
          incidentId: created._id,
          type: 'created',
          actorId: input.createdById || null,
          message: `Incident ${incidentNumber} opened by ${originLabel} (${input.severity})`,
          metadata: {
            severity: input.severity,
            source,
            serviceId: service._id.toString()
          }
        }
      ],
      { session }
    );

    return created._id;
  }, existingSession);

  const hydrated = await populateIncidentFields(Incident.findById(createdId));
  return hydrated.toJSON();
}

/**
 * Transitions an incident through the allowed workflow states with optimistic concurrency
 * (`version`), evaluates any missed SLA deadlines on acknowledge/resolve, handles reopen
 * resets + partial-unique-index conflicts cleanly, and appends timeline events atomically.
 *
 * @param {string} incidentId
 * @param {{ status: string, version: number, rootCause?: string, fixNotes?: string, comment?: string }} payload
 * @param {string} actorId
 * @returns {Promise<object>}
 */
async function transitionIncident(incidentId, payload, actorId) {
  const { status: targetStatus, version, rootCause, fixNotes, comment } = payload;

  await runInTransaction(async (session) => {
    const incident = await Incident.findById(incidentId).session(session);
    if (!incident) {
      throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
    }

    if (incident.version !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Incident was modified by another user. Please refresh and try again.'
      );
    }

    const allowedNext = ALLOWED_TRANSITIONS[incident.status] || [];
    if (!allowedNext.includes(targetStatus)) {
      throw new AppError(
        400,
        'INVALID_TRANSITION',
        `Cannot transition incident from "${incident.status}" to "${targetStatus}"`
      );
    }

    const now = new Date();
    const setFields = { status: targetStatus };
    const eventsToInsert = [];

    const team = await Team.findById(incident.ownerTeamId).session(session);
    const teamLeadId = team ? team.leadUserId : null;

    if (targetStatus === 'acknowledged') {
      setFields.acknowledgedAt = now;
      if (!incident.ackBreached && now > incident.ackDeadlineAt) {
        setFields.ackBreached = true;
        setFields.ackBreachedAt = now;
        if (!incident.escalatedToUserId && teamLeadId) {
          setFields.escalatedToUserId = teamLeadId;
          setFields.escalatedAt = now;
        }
        eventsToInsert.push({
          incidentId: incident._id,
          type: 'sla_breach',
          actorId: null,
          message: 'Acknowledge SLA breached — escalated to team lead',
          metadata: {
            breachType: 'ack',
            deadlineAt: incident.ackDeadlineAt,
            breachedAt: now,
            escalatedToUserId: (setFields.escalatedToUserId || incident.escalatedToUserId)?.toString() || null
          },
          createdAt: now
        });
      }
    }

    if (targetStatus === 'resolved') {
      const trimmedRootCause = (rootCause || '').trim();
      const trimmedFixNotes = (fixNotes || '').trim();
      if (!trimmedRootCause || !trimmedFixNotes) {
        throw new AppError(
          400,
          'RESOLUTION_NOTES_REQUIRED',
          'Resolving an incident requires both rootCause and fixNotes'
        );
      }
      setFields.resolvedAt = now;
      setFields.rootCause = trimmedRootCause;
      setFields.fixNotes = trimmedFixNotes;

      if (!incident.resolveBreached && now > incident.resolveDeadlineAt) {
        setFields.resolveBreached = true;
        setFields.resolveBreachedAt = now;
        if (!incident.escalatedToUserId && teamLeadId) {
          setFields.escalatedToUserId = teamLeadId;
          setFields.escalatedAt = now;
        }
        eventsToInsert.push({
          incidentId: incident._id,
          type: 'sla_breach',
          actorId: null,
          message: 'Resolve SLA breached — escalated to team lead',
          metadata: {
            breachType: 'resolve',
            deadlineAt: incident.resolveDeadlineAt,
            breachedAt: now,
            escalatedToUserId: (setFields.escalatedToUserId || incident.escalatedToUserId)?.toString() || null
          },
          createdAt: now
        });
      }
    }

    if (targetStatus === 'closed') {
      setFields.closedAt = now;
    }

    const isReopen = incident.status === 'resolved' && targetStatus === 'open';
    if (isReopen) {
      const { ackDeadlineAt, resolveDeadlineAt } = calculateSlaDeadlines(incident.severity, now);
      setFields.acknowledgedAt = null;
      setFields.resolvedAt = null;
      setFields.ackDeadlineAt = ackDeadlineAt;
      setFields.resolveDeadlineAt = resolveDeadlineAt;
      setFields.ackBreached = false;
      setFields.ackBreachedAt = null;
      setFields.resolveBreached = false;
      setFields.resolveBreachedAt = null;
      setFields.escalatedToUserId = null;
      setFields.escalatedAt = null;
    }

    let updated;
    try {
      updated = await Incident.findOneAndUpdate(
        { _id: incidentId, version },
        { $set: setFields, $inc: { version: 1 } },
        { new: true, runValidators: true, session }
      );
    } catch (err) {
      if (err.code === 11000) {
        throw new AppError(
          409,
          'ACTIVE_MONITOR_INCIDENT_EXISTS',
          'Cannot reopen this incident because another active monitor incident already exists for this service'
        );
      }
      throw err;
    }

    if (!updated) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Incident was modified by another user. Please refresh and try again.'
      );
    }

    const transitionMessage = isReopen
      ? `Incident reopened (${incident.status} -> open)${comment ? `: ${comment}` : ''}`
      : `Status changed from ${incident.status} to ${targetStatus}${comment ? `: ${comment}` : ''}`;

    eventsToInsert.unshift({
      incidentId: incident._id,
      type: isReopen ? 'reopened' : 'status_changed',
      actorId,
      message: transitionMessage,
      metadata: {
        fromStatus: incident.status,
        toStatus: targetStatus
      },
      createdAt: now
    });

    await IncidentEvent.insertMany(eventsToInsert, { session });
  });

  const hydrated = await populateIncidentFields(Incident.findById(incidentId));
  return hydrated.toJSON();
}

/**
 * Assigns or unassigns an incident owner with optimistic concurrency (`version`)
 * and appends an `assigned` event in the same transaction.
 *
 * @param {string} incidentId
 * @param {{ assigneeId: string|null, version: number }} payload
 * @param {string} actorId
 * @returns {Promise<object>}
 */
async function assignIncident(incidentId, { assigneeId, version }, actorId) {
  await runInTransaction(async (session) => {
    const incident = await Incident.findById(incidentId).session(session);
    if (!incident) {
      throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
    }

    if (incident.version !== version) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Incident was modified by another user. Please refresh and try again.'
      );
    }

    let assigneeName = 'Unassigned';
    if (assigneeId !== null) {
      const assignee = await User.findById(assigneeId).session(session);
      if (!assignee || !assignee.isActive || !['admin', 'engineer'].includes(assignee.role)) {
        throw new AppError(
          400,
          'INVALID_ASSIGNEE',
          'Assignee must be an active engineer or admin'
        );
      }
      assigneeName = assignee.name;
    }

    const updated = await Incident.findOneAndUpdate(
      { _id: incidentId, version },
      { $set: { assigneeId }, $inc: { version: 1 } },
      { new: true, runValidators: true, session }
    );

    if (!updated) {
      throw new AppError(
        409,
        'VERSION_CONFLICT',
        'Incident was modified by another user. Please refresh and try again.'
      );
    }

    const message = assigneeId
      ? `Assigned incident to ${assigneeName}`
      : 'Unassigned incident';

    await IncidentEvent.create(
      [
        {
          incidentId: incident._id,
          type: 'assigned',
          actorId,
          message,
          metadata: { assigneeId }
        }
      ],
      { session }
    );
  });

  const hydrated = await populateIncidentFields(Incident.findById(incidentId));
  return hydrated.toJSON();
}

/**
 * Appends a comment event to an incident's immutable timeline.
 * @param {string} incidentId
 * @param {{ message: string }} payload
 * @param {string} actorId
 * @returns {Promise<object>}
 */
async function addComment(incidentId, { message }, actorId) {
  const exists = await Incident.exists({ _id: incidentId });
  if (!exists) {
    throw new AppError(404, 'INCIDENT_NOT_FOUND', 'Incident not found');
  }

  const event = await IncidentEvent.create({
    incidentId,
    type: 'comment',
    actorId,
    message
  });

  await event.populate('actorId', 'name role');
  return event.toJSON();
}

module.exports = {
  ALLOWED_TRANSITIONS,
  listIncidents,
  getIncidentById,
  createIncident,
  transitionIncident,
  assignIncident,
  addComment,
  runInTransaction
};
