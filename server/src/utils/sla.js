const { env } = require('../config/env');

/**
 * SLA targets (in minutes) per severity:
 * - SEV1: 15m acknowledge / 240m resolve
 * - SEV2: 30m acknowledge / 480m resolve
 * - SEV3: 120m acknowledge / 1440m resolve
 * - SEV4: 480m acknowledge / 4320m resolve
 */
const SLA_TARGETS_MINUTES = Object.freeze({
  SEV1: { ackMinutes: 15, resolveMinutes: 240 },
  SEV2: { ackMinutes: 30, resolveMinutes: 480 },
  SEV3: { ackMinutes: 120, resolveMinutes: 1440 },
  SEV4: { ackMinutes: 480, resolveMinutes: 4320 }
});

/**
 * Computes acknowledge and resolve SLA deadlines from a start timestamp,
 * scaled by `timeScale` (defaults to `env.SLA_TIME_SCALE`).
 *
 * @param {'SEV1'|'SEV2'|'SEV3'|'SEV4'} severity
 * @param {Date} [startTime=new Date()]
 * @param {number} [timeScale=env.SLA_TIME_SCALE]
 * @returns {{ ackDeadlineAt: Date, resolveDeadlineAt: Date }}
 */
function calculateSlaDeadlines(severity, startTime = new Date(), timeScale = env.SLA_TIME_SCALE) {
  const target = SLA_TARGETS_MINUTES[severity];
  if (!target) {
    throw new Error(`Unsupported severity: ${severity}`);
  }
  if (typeof timeScale !== 'number' || Number.isNaN(timeScale) || timeScale <= 0) {
    throw new Error(`Invalid SLA timeScale: ${timeScale}`);
  }

  const baseMs = startTime.getTime();
  const ackDeadlineAt = new Date(baseMs + target.ackMinutes * 60 * 1000 * timeScale);
  const resolveDeadlineAt = new Date(baseMs + target.resolveMinutes * 60 * 1000 * timeScale);

  return { ackDeadlineAt, resolveDeadlineAt };
}

module.exports = {
  SLA_TARGETS_MINUTES,
  calculateSlaDeadlines
};
