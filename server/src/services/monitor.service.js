const { env } = require('../config/env');
const Service = require('../models/Service');
const HealthCheck = require('../models/HealthCheck');
const Incident = require('../models/Incident');
const IncidentEvent = require('../models/IncidentEvent');
const incidentService = require('./incident.service');
const { validateHealthUrl } = require('../utils/ssrf');

const FAILURE_THRESHOLD = 3;
const RECOVERY_THRESHOLD = 2;

/**
 * Executes a single HTTP health check without following redirects, with a strict timeout
 * and SSRF validation before making the outbound request.
 *
 * @param {string} healthUrl
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch, allowPrivate?: boolean, dnsLookup?: Function }} [options]
 * @returns {Promise<{ ok: boolean, statusCode: number|null, latencyMs: number, error: string|null }>}
 */
async function probeHealthUrl(healthUrl, options = {}) {
  const timeoutMs = options.timeoutMs || env.MONITOR_TIMEOUT_MS;
  const fetchImpl = options.fetchImpl || fetch;
  const startedAt = Date.now();

  try {
    await validateHealthUrl(healthUrl, {
      allowPrivate: options.allowPrivate,
      dnsLookup: options.dnsLookup
    });
  } catch (err) {
    return {
      ok: false,
      statusCode: null,
      latencyMs: Date.now() - startedAt,
      error: err.message || 'SSRF validation failed'
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetchImpl(healthUrl, {
      method: 'GET',
      redirect: 'manual',
      signal: controller.signal,
      headers: {
        'User-Agent': 'OpsPilot-Monitor/1.0'
      }
    });

    const latencyMs = Date.now() - startedAt;

    if (response.status >= 300 && response.status < 400) {
      return {
        ok: false,
        statusCode: response.status,
        latencyMs,
        error: `Unexpected redirect (${response.status}) blocked for SSRF protection`
      };
    }

    if (response.status >= 200 && response.status < 300) {
      return {
        ok: true,
        statusCode: response.status,
        latencyMs,
        error: null
      };
    }

    return {
      ok: false,
      statusCode: response.status,
      latencyMs,
      error: `HTTP ${response.status}`
    };
  } catch (err) {
    const latencyMs = Date.now() - startedAt;
    const isAbort = err && err.name === 'AbortError';
    return {
      ok: false,
      statusCode: null,
      latencyMs,
      error: isAbort ? `Request timed out after ${timeoutMs}ms` : err.message || 'Network error'
    };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checks a single service's health, persists a HealthCheck record, updates consecutive
 * failure/success counters, opens a monitor incident at 3 consecutive failures (when no
 * active monitor incident exists), and marks healthy + adds a timeline note at 2 consecutive
 * successes without auto-resolving the incident.
 *
 * @param {import('mongoose').Document} service
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch, allowPrivate?: boolean, dnsLookup?: Function }} [options]
 * @returns {Promise<{ serviceId: string, ok: boolean, status: string, incidentOpened: boolean, recoveredNoteAdded: boolean }>}
 */
async function checkService(service, options = {}) {
  const result = await probeHealthUrl(service.healthUrl, options);
  const now = new Date();

  await HealthCheck.create({
    serviceId: service._id,
    ok: result.ok,
    statusCode: result.statusCode,
    latencyMs: result.latencyMs,
    error: result.error,
    checkedAt: now
  });

  let incidentOpened = false;
  let recoveredNoteAdded = false;

  if (!result.ok) {
    const nextFailures = (service.consecutiveFailures || 0) + 1;
    let nextStatus = service.status;

    if (nextFailures >= FAILURE_THRESHOLD) {
      nextStatus = 'down';
    } else if (service.status !== 'down') {
      nextStatus = 'degraded';
    }

    await Service.updateOne(
      { _id: service._id },
      {
        $set: {
          status: nextStatus,
          consecutiveFailures: nextFailures,
          consecutiveSuccesses: 0,
          lastCheckedAt: now,
          lastLatencyMs: result.latencyMs,
          lastError: result.error
        }
      }
    );

    if (nextFailures >= FAILURE_THRESHOLD) {
      const existingActive = await Incident.findOne({
        serviceId: service._id,
        source: 'monitor',
        status: { $in: Incident.ACTIVE_INCIDENT_STATUSES }
      });

      if (!existingActive) {
        try {
          await incidentService.createIncident({
            title: `${service.name} health check failing`,
            description: `Automated monitor recorded ${nextFailures} consecutive failed health checks. Last error: ${result.error || 'Unknown error'}`,
            severity: 'SEV1',
            serviceId: service._id.toString(),
            source: 'monitor'
          });
          incidentOpened = true;
        } catch (err) {
          // Partial unique index guarantees at most one active monitor incident per service
          if (err.code !== 'ACTIVE_MONITOR_INCIDENT_EXISTS') {
            throw err;
          }
        }
      }
    }

    return {
      serviceId: service._id.toString(),
      ok: false,
      status: nextStatus,
      incidentOpened,
      recoveredNoteAdded
    };
  }

  // Health check succeeded
  const nextSuccesses = (service.consecutiveSuccesses || 0) + 1;
  let nextStatus = service.status;

  if (nextSuccesses >= RECOVERY_THRESHOLD) {
    nextStatus = 'healthy';
  }

  await Service.updateOne(
    { _id: service._id },
    {
      $set: {
        status: nextStatus,
        consecutiveFailures: 0,
        consecutiveSuccesses: nextSuccesses,
        lastCheckedAt: now,
        lastLatencyMs: result.latencyMs,
        lastError: null
      }
    }
  );

  // When transitioning back to healthy on 2 consecutive successes, record a timeline note
  // on any active monitor incident (a human must still resolve the incident).
  if (service.status !== 'healthy' && nextStatus === 'healthy') {
    const activeIncident = await Incident.findOne({
      serviceId: service._id,
      source: 'monitor',
      status: { $in: Incident.ACTIVE_INCIDENT_STATUSES }
    });

    if (activeIncident) {
      await IncidentEvent.create({
        incidentId: activeIncident._id,
        type: 'monitor_recovered',
        actorId: null,
        message:
          'Service passed 2 consecutive health checks and is now healthy. Awaiting human resolution.',
        metadata: {
          serviceId: service._id.toString(),
          consecutiveSuccesses: nextSuccesses
        }
      });
      recoveredNoteAdded = true;
    }
  }

  return {
    serviceId: service._id.toString(),
    ok: true,
    status: nextStatus,
    incidentOpened,
    recoveredNoteAdded
  };
}

/**
 * Runs health checks across all services with `monitoringEnabled: true`.
 * @param {{ timeoutMs?: number, fetchImpl?: typeof fetch, allowPrivate?: boolean, dnsLookup?: Function }} [options]
 * @returns {Promise<{ checked: number, results: object[] }>}
 */
async function checkAllEnabledServices(options = {}) {
  const services = await Service.find({ monitoringEnabled: true });
  const results = [];

  for (const service of services) {
    try {
      const res = await checkService(service, options);
      results.push(res);
    } catch (err) {
      if (process.env.NODE_ENV !== 'test') {
        console.error(`[Monitor] Error checking service ${service.name}:`, err);
      }
    }
  }

  return { checked: results.length, results };
}

module.exports = {
  FAILURE_THRESHOLD,
  RECOVERY_THRESHOLD,
  probeHealthUrl,
  checkService,
  checkAllEnabledServices
};
