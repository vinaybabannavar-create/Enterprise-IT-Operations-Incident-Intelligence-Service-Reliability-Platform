const mongoose = require('mongoose');

const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

const healthCheckSchema = new mongoose.Schema({
  serviceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Service',
    required: true
  },
  ok: {
    type: Boolean,
    required: true
  },
  statusCode: {
    type: Number,
    default: null
  },
  latencyMs: {
    type: Number,
    required: true,
    min: 0
  },
  error: {
    type: String,
    default: null
  },
  checkedAt: {
    type: Date,
    required: true,
    default: Date.now
  }
});

// 7-day TTL index so historical health pings expire automatically
healthCheckSchema.index({ checkedAt: 1 }, { expireAfterSeconds: SEVEN_DAYS_SECONDS });
healthCheckSchema.index({ serviceId: 1, checkedAt: -1 });

healthCheckSchema.set('toJSON', {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    return ret;
  }
});

const HealthCheck = mongoose.model('HealthCheck', healthCheckSchema);

module.exports = HealthCheck;
module.exports.SEVEN_DAYS_SECONDS = SEVEN_DAYS_SECONDS;
