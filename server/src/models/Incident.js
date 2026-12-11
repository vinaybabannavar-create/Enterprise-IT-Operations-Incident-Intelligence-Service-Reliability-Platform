const mongoose = require('mongoose');

const INCIDENT_SEVERITIES = ['SEV1', 'SEV2', 'SEV3', 'SEV4'];
const INCIDENT_STATUSES = ['open', 'acknowledged', 'investigating', 'resolved', 'closed'];
const ACTIVE_INCIDENT_STATUSES = ['open', 'acknowledged', 'investigating'];
const INCIDENT_SOURCES = ['manual', 'monitor'];

const incidentSchema = new mongoose.Schema(
  {
    incidentNumber: {
      type: String,
      required: true,
      unique: true
    },
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 160
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000
    },
    severity: {
      type: String,
      enum: INCIDENT_SEVERITIES,
      required: true
    },
    status: {
      type: String,
      enum: INCIDENT_STATUSES,
      default: 'open',
      required: true
    },
    source: {
      type: String,
      enum: INCIDENT_SOURCES,
      required: true
    },
    serviceId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Service',
      required: true
    },
    ownerTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true
    },
    assigneeId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    createdById: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    version: {
      type: Number,
      required: true,
      default: 1,
      min: 1
    },
    rootCause: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000
    },
    fixNotes: {
      type: String,
      default: '',
      trim: true,
      maxlength: 2000
    },
    acknowledgedAt: {
      type: Date,
      default: null
    },
    resolvedAt: {
      type: Date,
      default: null
    },
    closedAt: {
      type: Date,
      default: null
    },
    ackDeadlineAt: {
      type: Date,
      required: true
    },
    resolveDeadlineAt: {
      type: Date,
      required: true
    },
    ackBreached: {
      type: Boolean,
      default: false
    },
    ackBreachedAt: {
      type: Date,
      default: null
    },
    resolveBreached: {
      type: Boolean,
      default: false
    },
    resolveBreachedAt: {
      type: Date,
      default: null
    },
    escalatedToUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null
    },
    escalatedAt: {
      type: Date,
      default: null
    }
  },
  {
    timestamps: true
  }
);

// Prevent more than one active monitor-opened incident per service
incidentSchema.index(
  { serviceId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      source: 'monitor',
      status: { $in: ACTIVE_INCIDENT_STATUSES }
    }
  }
);

incidentSchema.index({ status: 1, severity: 1, createdAt: -1 });
incidentSchema.index({ ackBreached: 1, status: 1, ackDeadlineAt: 1 });
incidentSchema.index({ resolveBreached: 1, status: 1, resolveDeadlineAt: 1 });

// TODO(code0): Add MongoDB text index on { title: 'text', description: 'text', rootCause: 'text' }
// to power GET /api/incidents/:id/similar past incidents search.

incidentSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const Incident = mongoose.model('Incident', incidentSchema);

module.exports = Incident;
module.exports.INCIDENT_SEVERITIES = INCIDENT_SEVERITIES;
module.exports.INCIDENT_STATUSES = INCIDENT_STATUSES;
module.exports.ACTIVE_INCIDENT_STATUSES = ACTIVE_INCIDENT_STATUSES;
module.exports.INCIDENT_SOURCES = INCIDENT_SOURCES;
