const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

const EVENT_TYPES = [
  'created',
  'status_changed',
  'assigned',
  'comment',
  'monitor_recovered',
  'sla_breach',
  'reopened'
];

const incidentEventSchema = new mongoose.Schema({
  incidentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Incident',
    required: true
  },
  type: {
    type: String,
    enum: EVENT_TYPES,
    required: true
  },
  actorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    default: null
  },
  message: {
    type: String,
    required: true,
    trim: true,
    maxlength: 1000
  },
  metadata: {
    type: mongoose.Schema.Types.Mixed,
    default: {}
  },
  createdAt: {
    type: Date,
    required: true,
    default: Date.now,
    immutable: true
  }
});

incidentEventSchema.index({ incidentId: 1, createdAt: 1 });

function rejectMutation() {
  throw new AppError(
    405,
    'IMMUTABLE_TIMELINE',
    'Incident timeline events are append-only and cannot be modified or deleted'
  );
}

// Application-level append-only protection: block updates, replacements, deletes, and re-saves.
incidentEventSchema.pre('save', function blockExistingSave(next) {
  if (!this.isNew) {
    return next(
      new AppError(
        405,
        'IMMUTABLE_TIMELINE',
        'Incident timeline events are append-only and cannot be modified'
      )
    );
  }
  return next();
});

const blockedQueryOps = [
  'updateOne',
  'updateMany',
  'findOneAndUpdate',
  'replaceOne',
  'findOneAndReplace',
  'deleteOne',
  'deleteMany',
  'findOneAndDelete'
];

for (const op of blockedQueryOps) {
  incidentEventSchema.pre(op, function blockQueryMutation() {
    rejectMutation();
  });
}

incidentEventSchema.pre('deleteOne', { document: true, query: false }, function blockDocDelete() {
  rejectMutation();
});

incidentEventSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const IncidentEvent = mongoose.model('IncidentEvent', incidentEventSchema);

module.exports = IncidentEvent;
module.exports.EVENT_TYPES = EVENT_TYPES;
