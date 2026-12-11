const bcrypt = require('bcryptjs');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Service = require('../src/models/Service');
const HealthCheck = require('../src/models/HealthCheck');
const Incident = require('../src/models/Incident');
const IncidentEvent = require('../src/models/IncidentEvent');
const monitorService = require('../src/services/monitor.service');
const incidentService = require('../src/services/incident.service');
const monitorJob = require('../src/jobs/monitor.job');

async function seedMonitoredService() {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const lead = await User.create({
    name: 'Lead',
    email: 'lead@mon.test',
    passwordHash,
    role: 'engineer'
  });
  const team = await Team.create({
    name: 'Payments Team',
    leadUserId: lead._id
  });
  const service = await Service.create({
    name: 'Payments Gateway',
    slug: 'payments-gateway',
    ownerTeamId: team._id,
    healthUrl: 'https://93.184.216.34/health',
    monitoringEnabled: true
  });
  return { lead, team, service };
}

const failingFetch = async () => ({ status: 503 });
const passingFetch = async () => ({ status: 200 });
const redirectFetch = async () => ({ status: 302 });

describe('Health Monitoring Rules', () => {
  it('enforces the 3-failure rule, avoids duplicate incidents, recovers after 2 successes without auto-resolving, and opens a new incident if still failing after manual resolve', async () => {
    const { lead, service } = await seedMonitoredService();
    const opts = { fetchImpl: failingFetch, allowPrivate: false };

    // Failure 1 -> degraded, no incident
    let fresh = await Service.findById(service._id);
    let r1 = await monitorService.checkService(fresh, opts);
    expect(r1.status).toBe('degraded');
    expect(r1.incidentOpened).toBe(false);
    expect(await Incident.countDocuments()).toBe(0);

    // Failure 2 -> degraded, no incident
    fresh = await Service.findById(service._id);
    let r2 = await monitorService.checkService(fresh, opts);
    expect(r2.status).toBe('degraded');
    expect(r2.incidentOpened).toBe(false);
    expect(await Incident.countDocuments()).toBe(0);

    // Failure 3 -> down + 1 monitor incident opened
    fresh = await Service.findById(service._id);
    let r3 = await monitorService.checkService(fresh, opts);
    expect(r3.status).toBe('down');
    expect(r3.incidentOpened).toBe(true);
    expect(await Incident.countDocuments()).toBe(1);

    // Failure 4 -> stays down, NO duplicate incident
    fresh = await Service.findById(service._id);
    let r4 = await monitorService.checkService(fresh, opts);
    expect(r4.status).toBe('down');
    expect(r4.incidentOpened).toBe(false);
    expect(await Incident.countDocuments()).toBe(1);

    // Manually resolve the active incident while the service is still broken
    const firstInc = await Incident.findOne({ serviceId: service._id });
    await incidentService.transitionIncident(
      firstInc._id.toString(),
      { status: 'acknowledged', version: 1 },
      lead._id.toString()
    );
    await incidentService.transitionIncident(
      firstInc._id.toString(),
      { status: 'investigating', version: 2 },
      lead._id.toString()
    );
    await incidentService.transitionIncident(
      firstInc._id.toString(),
      { status: 'resolved', version: 3, rootCause: 'Upstream 503', fixNotes: 'Restarted pod' },
      lead._id.toString()
    );

    // Failure 5 while still >= 3 failures & no active monitor incident -> opens a NEW incident
    fresh = await Service.findById(service._id);
    let r5 = await monitorService.checkService(fresh, opts);
    expect(r5.status).toBe('down');
    expect(r5.incidentOpened).toBe(true);
    expect(await Incident.countDocuments()).toBe(2);

    // Recovery step 1: 1st success does NOT mark healthy yet
    const passOpts = { fetchImpl: passingFetch, allowPrivate: false };
    fresh = await Service.findById(service._id);
    let pass1 = await monitorService.checkService(fresh, passOpts);
    expect(pass1.status).toBe('down');
    expect(pass1.recoveredNoteAdded).toBe(false);

    // Recovery step 2: 2nd consecutive success marks service healthy + adds timeline note,
    // while leaving the active monitor incident open for human resolution
    fresh = await Service.findById(service._id);
    let pass2 = await monitorService.checkService(fresh, passOpts);
    expect(pass2.status).toBe('healthy');
    expect(pass2.recoveredNoteAdded).toBe(true);

    const activeInc = await Incident.findOne({
      serviceId: service._id,
      status: { $in: Incident.ACTIVE_INCIDENT_STATUSES }
    });
    expect(activeInc).not.toBeNull();
    expect(activeInc.status).toBe('open');

    const recoveryEvents = await IncidentEvent.find({
      incidentId: activeInc._id,
      type: 'monitor_recovered'
    });
    expect(recoveryEvents).toHaveLength(1);
    expect(await HealthCheck.countDocuments({ serviceId: service._id })).toBe(7);
  });

  it('treats 3xx redirects as failures without following them', async () => {
    const { service } = await seedMonitoredService();
    const res = await monitorService.checkService(service, {
      fetchImpl: redirectFetch,
      allowPrivate: false
    });
    expect(res.ok).toBe(false);

    const check = await HealthCheck.findOne({ serviceId: service._id });
    expect(check.ok).toBe(false);
    expect(check.statusCode).toBe(302);
    expect(check.error).toMatch(/redirect/i);
  });

  it('prevents overlapping monitor cycles via the job mutex', async () => {
    await seedMonitoredService();

    let releaseFetch;
    const slowFetch = () =>
      new Promise((resolve) => {
        releaseFetch = () => resolve({ status: 200 });
      });

    const firstCycle = monitorJob.runMonitorCycle({ fetchImpl: slowFetch, allowPrivate: false });
    // Yield microtask so firstCycle enters probeHealthUrl
    await new Promise((r) => setTimeout(r, 20));
    expect(monitorJob.isMonitorRunning()).toBe(true);

    const overlappingCycle = await monitorJob.runMonitorCycle({
      fetchImpl: passingFetch,
      allowPrivate: false
    });
    expect(overlappingCycle).toEqual({ skipped: true });

    releaseFetch();
    const firstResult = await firstCycle;
    expect(firstResult.skipped).toBe(false);
    expect(firstResult.checked).toBe(1);
    expect(monitorJob.isMonitorRunning()).toBe(false);
  });
});
