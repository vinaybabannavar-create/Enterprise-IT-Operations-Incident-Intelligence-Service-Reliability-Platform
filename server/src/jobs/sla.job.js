const { env } = require('../config/env');
const slaService = require('../services/sla.service');

let intervalId = null;
let isRunning = false;

/**
 * Runs a single SLA breach evaluation sweep with a non-overlapping guard.
 * @param {Date} [now]
 * @returns {Promise<{ skipped: boolean, ackBreachesFlagged?: number, resolveBreachesFlagged?: number }>}
 */
async function runSlaCycle(now = new Date()) {
  if (isRunning) {
    return { skipped: true };
  }

  isRunning = true;
  try {
    const summary = await slaService.checkSlaBreaches(now);
    return { skipped: false, ...summary };
  } finally {
    isRunning = false;
  }
}

/**
 * Starts the recurring SLA breach job on `env.SLA_JOB_INTERVAL_MS`.
 */
function startSlaJob() {
  if (intervalId) return;
  intervalId = setInterval(() => {
    runSlaCycle().catch((err) => {
      console.error('[SlaJob] Cycle failed:', err);
    });
  }, env.SLA_JOB_INTERVAL_MS);

  if (typeof intervalId.unref === 'function') {
    intervalId.unref();
  }
}

/**
 * Stops the recurring SLA breach job.
 */
function stopSlaJob() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = {
  runSlaCycle,
  startSlaJob,
  stopSlaJob
};
