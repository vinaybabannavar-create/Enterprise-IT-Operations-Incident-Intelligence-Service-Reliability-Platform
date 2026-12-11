const mongoose = require('mongoose');

const SERVICE_STATUSES = ['healthy', 'degraded', 'down', 'unknown'];

const serviceSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 2,
      maxlength: 100
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },
    description: {
      type: String,
      default: '',
      trim: true,
      maxlength: 500
    },
    ownerTeamId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Team',
      required: true
    },
    healthUrl: {
      type: String,
      required: true,
      trim: true
    },
    status: {
      type: String,
      enum: SERVICE_STATUSES,
      default: 'unknown',
      required: true
    },
    dependsOn: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Service'
      }
    ],
    consecutiveFailures: {
      type: Number,
      default: 0,
      min: 0
    },
    consecutiveSuccesses: {
      type: Number,
      default: 0,
      min: 0
    },
    lastCheckedAt: {
      type: Date,
      default: null
    },
    lastLatencyMs: {
      type: Number,
      default: null
    },
    lastError: {
      type: String,
      default: null
    },
    monitoringEnabled: {
      type: Boolean,
      default: true
    }
  },
  {
    timestamps: true
  }
);

serviceSchema.index({ ownerTeamId: 1 });
serviceSchema.index({ dependsOn: 1 });
serviceSchema.index({ status: 1 });

serviceSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;
module.exports.SERVICE_STATUSES = SERVICE_STATUSES;
