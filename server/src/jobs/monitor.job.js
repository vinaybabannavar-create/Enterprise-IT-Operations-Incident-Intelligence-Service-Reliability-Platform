const { env } = require('../config/env');
const monitorService = require('../services/monitor.service');

let intervalId = null;
let isRunning = false;

/**
 * Runs a single monitor sweep with a non-overlapping mutex lock.
 * @param {object} [options]
 * @returns {Promise<{ skipped: boolean, checked?: number, results?: object[] }>}
 */
async function runMonitorCycle(options = {}) {
  if (isRunning) {
    return { skipped: true };
  }

  isRunning = true;
  try {
    const summary = await monitorService.checkAllEnabledServices(options);
    return { skipped: false, ...summary };
  } finally {
    isRunning = false;
  }
}

/**
 * Starts the recurring monitor job on `env.MONITOR_INTERVAL_MS`.
 */
function startMonitorJob() {
  if (intervalId) return;
  intervalId = setInterval(() => {
    runMonitorCycle().catch((err) => {
      console.error('[MonitorJob] Cycle failed:', err);
    });
  }, env.MONITOR_INTERVAL_MS);

  // Do not prevent graceful process shutdown
  if (typeof intervalId.unref === 'function') {
    intervalId.unref();
  }
}

/**
 * Stops the recurring monitor job.
 */
function stopMonitorJob() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

function isMonitorRunning() {
  return isRunning;
}

module.exports = {
  runMonitorCycle,
  startMonitorJob,
  stopMonitorJob,
  isMonitorRunning
};
