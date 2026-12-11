const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');
const IncidentEvent = require('../src/models/IncidentEvent');
const incidentService = require('../src/services/incident.service');
const { signAuthToken } = require('../src/services/auth.service');
const { AUTH_COOKIE_NAME } = require('../src/middleware/auth');

const app = createApp();

async function seedIncidentContext() {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@inc.test',
    passwordHash,
    role: 'admin'
  });
  const engineer = await User.create({
    name: 'Lead Engineer',
    email: 'eng@inc.test',
    passwordHash,
    role: 'engineer'
  });
  const viewer = await User.create({
    name: 'Viewer',
    email: 'view@inc.test',
    passwordHash,
    role: 'viewer'
  });

  const team = await Team.create({
    name: 'Core API Team',
    leadUserId: engineer._id
  });

  const dbService = await Service.create({
    name: 'Primary Postgres',
    slug: 'primary-postgres',
    ownerTeamId: team._id,
    healthUrl: 'https://93.184.216.34/db'
  });

  const apiService = await Service.create({
    name: 'Orders API',
    slug: 'orders-api',
    ownerTeamId: team._id,
    healthUrl: 'https://93.184.216.34/orders',
    dependsOn: [dbService._id]
  });

  const webService = await Service.create({
    name: 'Checkout Web',
    slug: 'checkout-web',
    ownerTeamId: team._id,
    healthUrl: 'https://93.184.216.34/web',
    dependsOn: [apiService._id]
  });

  return {
    admin,
    engineer,
    viewer,
    team,
    dbService,
    apiService,
    webService,
    adminCookie: `${AUTH_COOKIE_NAME}=${signAuthToken(admin)}`,
    engineerCookie: `${AUTH_COOKIE_NAME}=${signAuthToken(engineer)}`,
    viewerCookie: `${AUTH_COOKIE_NAME}=${signAuthToken(viewer)}`
  };
}

describe('Incidents, Workflow, Concurrency & Timeline', () => {
  it('enforces engineer/admin permissions, sequential INC numbers, and blast radius on detail', async () => {
    const { engineerCookie, viewerCookie, engineer, dbService, apiService, webService } =
      await seedIncidentContext();

    // Viewer cannot create
    const viewerCreate = await request(app)
      .post('/api/incidents')
      .set('Cookie', viewerCookie)
      .send({
        title: 'DB connection spike',
        severity: 'SEV1',
        serviceId: dbService._id.toString()
      });
    expect(viewerCreate.status).toBe(403);

    // Engineer creates incident INC-0001
    const res1 = await request(app)
      .post('/api/incidents')
      .set('Cookie', engineerCookie)
      .send({
        title: 'Primary Postgres connection pool exhausted',
        description: 'Timeouts on checkout writes',
        severity: 'SEV1',
        serviceId: dbService._id.toString(),
        assigneeId: engineer._id.toString()
      });
    expect(res1.status).toBe(201);
    expect(res1.body.incident.incidentNumber).toBe('INC-0001');
    expect(res1.body.incident.version).toBe(1);
    expect(res1.body.incident.status).toBe('open');

    // Second incident gets INC-0002
    const res2 = await request(app)
      .post('/api/incidents')
      .set('Cookie', engineerCookie)
      .send({
        title: 'Latency increase',
        severity: 'SEV3',
        serviceId: apiService._id.toString()
      });
    expect(res2.status).toBe(201);
    expect(res2.body.incident.incidentNumber).toBe('INC-0002');

    // Detail includes timeline + direct/indirect blast radius
    const detail = await request(app)
      .get(`/api/incidents/${res1.body.incident.id}`)
      .set('Cookie', viewerCookie);
    expect(detail.status).toBe(200);
    expect(detail.body.events).toHaveLength(1);
    expect(detail.body.events[0].type).toBe('created');
    expect(detail.body.blastRadius).toEqual([
      expect.objectContaining({ id: apiService._id.toString(), depth: 1 }),
      expect.objectContaining({ id: webService._id.toString(), depth: 2 })
    ]);

    const similar = await request(app)
      .get(`/api/incidents/${res1.body.incident.id}/similar`)
      .set('Cookie', viewerCookie);
    expect(similar.status).toBe(200);
    expect(similar.body.similarIncidents).toEqual([]);
  });

  it('enforces allowed workflow transitions and requires rootCause + fixNotes to resolve', async () => {
    const { engineerCookie, dbService } = await seedIncidentContext();

    const created = await request(app)
      .post('/api/incidents')
      .set('Cookie', engineerCookie)
      .send({
        title: 'Disk saturation',
        severity: 'SEV2',
        serviceId: dbService._id.toString()
      });
    const id = created.body.incident.id;

    // Invalid jump open -> resolved
    const badJump = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'resolved', version: 1, rootCause: 'a', fixNotes: 'b' });
    expect(badJump.status).toBe(400);
    expect(badJump.body.error.code).toBe('INVALID_TRANSITION');

    // open -> acknowledged (version 1 -> 2)
    const ack = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'acknowledged', version: 1 });
    expect(ack.status).toBe(200);
    expect(ack.body.incident.status).toBe('acknowledged');
    expect(ack.body.incident.version).toBe(2);

    // Invalid backwards transition acknowledged -> open
    const badBack = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'open', version: 2 });
    expect(badBack.status).toBe(400);

    // acknowledged -> investigating (version 2 -> 3)
    const inv = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'investigating', version: 2 });
    expect(inv.status).toBe(200);
    expect(inv.body.incident.version).toBe(3);

    // Resolving without rootCause / fixNotes fails
    const missingNotes = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'resolved', version: 3, rootCause: 'WAL bloat' });
    expect(missingNotes.status).toBe(400);
    expect(missingNotes.body.error.code).toBe('RESOLUTION_NOTES_REQUIRED');

    // investigating -> resolved (version 3 -> 4)
    const resolved = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({
        status: 'resolved',
        version: 3,
        rootCause: 'Unindexed vacuum backlog filled WAL disk',
        fixNotes: 'Cleared old WAL segments and tuned autovacuum'
      });
    expect(resolved.status).toBe(200);
    expect(resolved.body.incident.status).toBe('resolved');
    expect(resolved.body.incident.version).toBe(4);

    // resolved -> closed (version 4 -> 5)
    const closed = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'closed', version: 4 });
    expect(closed.status).toBe(200);
    expect(closed.body.incident.status).toBe('closed');
    expect(closed.body.incident.closedAt).not.toBeNull();

    // closed -> open is rejected
    const reopenClosed = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'open', version: 5 });
    expect(reopenClosed.status).toBe(400);
  });

  it('returns 409 VERSION_CONFLICT when updating or assigning with a stale version', async () => {
    const { engineerCookie, engineer, dbService } = await seedIncidentContext();

    const created = await request(app)
      .post('/api/incidents')
      .set('Cookie', engineerCookie)
      .send({
        title: 'API 502 spike',
        severity: 'SEV1',
        serviceId: dbService._id.toString()
      });
    const id = created.body.incident.id;

    // First engineer acknowledges with version 1 -> version becomes 2
    const first = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'acknowledged', version: 1 });
    expect(first.status).toBe(200);

    // Second engineer tries to assign or transition with stale version 1 -> 409
    const staleAssign = await request(app)
      .patch(`/api/incidents/${id}/assign`)
      .set('Cookie', engineerCookie)
      .send({ assigneeId: engineer._id.toString(), version: 1 });
    expect(staleAssign.status).toBe(409);
    expect(staleAssign.body.error.code).toBe('VERSION_CONFLICT');

    const staleTransition = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'investigating', version: 1 });
    expect(staleTransition.status).toBe(409);
    expect(staleTransition.body.error.code).toBe('VERSION_CONFLICT');
  });

  it('flags missed SLA breaches on acknowledge and resolve in the same transaction without duplicating', async () => {
    const { engineerCookie, engineer, dbService } = await seedIncidentContext();

    const created = await request(app)
      .post('/api/incidents')
      .set('Cookie', engineerCookie)
      .send({
        title: 'Slow ack & resolve test',
        severity: 'SEV1',
        serviceId: dbService._id.toString()
      });
    const id = created.body.incident.id;

    // Backdate both deadlines so both are already overdue
    const past = new Date(Date.now() - 60 * 60 * 1000);
    await Incident.updateOne(
      { _id: id },
      { $set: { ackDeadlineAt: past, resolveDeadlineAt: past } }
    );

    // Acknowledge should flag ackBreached once and write an sla_breach event
    const ackRes = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'acknowledged', version: 1 });
    expect(ackRes.status).toBe(200);
    expect(ackRes.body.incident.ackBreached).toBe(true);
    expect(ackRes.body.incident.ackBreachedAt).not.toBeNull();
    expect(ackRes.body.incident.escalatedToUserId.id).toBe(engineer._id.toString());

    // Investigating -> Resolve should flag resolveBreached once
    await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'investigating', version: 2 });

    const resolveRes = await request(app)
      .patch(`/api/incidents/${id}/transition`)
      .set('Cookie', engineerCookie)
      .send({
        status: 'resolved',
        version: 3,
        rootCause: 'Memory leak',
        fixNotes: 'Restarted worker pool'
      });
    expect(resolveRes.status).toBe(200);
    expect(resolveRes.body.incident.resolveBreached).toBe(true);
    expect(resolveRes.body.incident.resolveBreachedAt).not.toBeNull();

    const events = await IncidentEvent.find({ incidentId: id }).sort({ createdAt: 1 });
    const breachEvents = events.filter((e) => e.type === 'sla_breach');
    expect(breachEvents).toHaveLength(2);
    expect(breachEvents.map((e) => e.metadata.breachType)).toEqual(['ack', 'resolve']);
  });

  it('reopens resolved incidents cleanly (resets timestamps/breaches, sets new deadlines, preserves old timeline) and returns 409 if an active monitor incident exists', async () => {
    const { engineerCookie, engineer, dbService } = await seedIncidentContext();

    // Create a monitor incident and move it through to resolved with breaches
    const monitorInc1 = await incidentService.createIncident({
      title: 'Monitor detected Primary Postgres down',
      severity: 'SEV1',
      serviceId: dbService._id.toString(),
      source: 'monitor'
    });

    const past = new Date(Date.now() - 60 * 60 * 1000);
    await Incident.updateOne(
      { _id: monitorInc1.id },
      { $set: { ackDeadlineAt: past, resolveDeadlineAt: past } }
    );

    await incidentService.transitionIncident(
      monitorInc1.id,
      { status: 'acknowledged', version: 1 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      monitorInc1.id,
      { status: 'investigating', version: 2 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      monitorInc1.id,
      {
        status: 'resolved',
        version: 3,
        rootCause: 'Transient network flap',
        fixNotes: 'Rerouted traffic'
      },
      engineer._id.toString()
    );

    // Reopen when no newer active monitor incident exists -> succeeds & resets deadlines/flags
    const reopened = await request(app)
      .patch(`/api/incidents/${monitorInc1.id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'open', version: 4, comment: 'Issue recurred' });
    expect(reopened.status).toBe(200);
    expect(reopened.body.incident.status).toBe('open');
    expect(reopened.body.incident.acknowledgedAt).toBeNull();
    expect(reopened.body.incident.resolvedAt).toBeNull();
    expect(reopened.body.incident.ackBreached).toBe(false);
    expect(reopened.body.incident.ackBreachedAt).toBeNull();
    expect(reopened.body.incident.resolveBreached).toBe(false);
    expect(reopened.body.incident.resolveBreachedAt).toBeNull();
    expect(reopened.body.incident.escalatedToUserId).toBeNull();
    expect(new Date(reopened.body.incident.ackDeadlineAt).getTime()).toBeGreaterThan(Date.now());

    // Old breach events stay in the timeline alongside the new reopened event
    const eventsAfterReopen = await IncidentEvent.find({ incidentId: monitorInc1.id }).sort({
      createdAt: 1
    });
    expect(eventsAfterReopen.some((e) => e.type === 'sla_breach')).toBe(true);
    expect(eventsAfterReopen.some((e) => e.type === 'reopened')).toBe(true);

    // Resolve monitorInc1 again so a newer active monitor incident can be opened
    await incidentService.transitionIncident(
      monitorInc1.id,
      { status: 'acknowledged', version: 5 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      monitorInc1.id,
      { status: 'investigating', version: 6 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      monitorInc1.id,
      { status: 'resolved', version: 7, rootCause: 'Recovered', fixNotes: 'Verified' },
      engineer._id.toString()
    );

    // Now a newer active monitor incident opens for the same service
    const monitorInc2 = await incidentService.createIncident({
      title: 'Monitor detected Primary Postgres down again',
      severity: 'SEV1',
      serviceId: dbService._id.toString(),
      source: 'monitor'
    });
    expect(monitorInc2.status).toBe('open');

    // Trying to reopen monitorInc1 must return 409 ACTIVE_MONITOR_INCIDENT_EXISTS, not 500
    const conflictReopen = await request(app)
      .patch(`/api/incidents/${monitorInc1.id}/transition`)
      .set('Cookie', engineerCookie)
      .send({ status: 'open', version: 8 });
    expect(conflictReopen.status).toBe(409);
    expect(conflictReopen.body.error.code).toBe('ACTIVE_MONITOR_INCIDENT_EXISTS');
  });

  it('enforces application-level append-only protection on IncidentEvent', async () => {
    const { dbService, engineer } = await seedIncidentContext();
    const inc = await incidentService.createIncident({
      title: 'Immutable timeline check',
      severity: 'SEV4',
      serviceId: dbService._id.toString(),
      createdById: engineer._id.toString()
    });

    const event = await IncidentEvent.findOne({ incidentId: inc.id });
    expect(event).not.toBeNull();

    // Re-saving an existing event must fail
    event.message = 'Tampered message';
    await expect(event.save()).rejects.toMatchObject({ statusCode: 405 });

    // Query updates, replacements, and deletes must fail
    await expect(
      IncidentEvent.updateOne({ _id: event._id }, { $set: { message: 'Hacked' } })
    ).rejects.toMatchObject({ statusCode: 405 });
    await expect(
      IncidentEvent.findOneAndUpdate({ _id: event._id }, { $set: { message: 'Hacked' } })
    ).rejects.toMatchObject({ statusCode: 405 });
    await expect(
      IncidentEvent.replaceOne(
        { _id: event._id },
        { incidentId: inc.id, type: 'comment', message: 'Replaced' }
      )
    ).rejects.toMatchObject({ statusCode: 405 });
    await expect(
      IncidentEvent.findOneAndReplace(
        { _id: event._id },
        { incidentId: inc.id, type: 'comment', message: 'Replaced' }
      )
    ).rejects.toMatchObject({ statusCode: 405 });
    await expect(IncidentEvent.deleteOne({ _id: event._id })).rejects.toMatchObject({
      statusCode: 405
    });
    await expect(IncidentEvent.findOneAndDelete({ _id: event._id })).rejects.toMatchObject({
      statusCode: 405
    });
    await expect(event.deleteOne()).rejects.toMatchObject({ statusCode: 405 });
  });

  it('returns matching resolved/closed incidents on GET /api/incidents/:id/similar and excludes open/self', async () => {
    const { engineerCookie, engineer, dbService, apiService } = await seedIncidentContext();
    await Incident.init();

    const pastResolved = await incidentService.createIncident({
      title: 'Primary Postgres connection pool saturation',
      description: 'Exhausted pool connections during peak traffic',
      severity: 'SEV1',
      serviceId: dbService._id.toString(),
      createdById: engineer._id.toString()
    });
    await incidentService.transitionIncident(
      pastResolved.id,
      { status: 'acknowledged', version: 1 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      pastResolved.id,
      { status: 'investigating', version: 2 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      pastResolved.id,
      {
        status: 'resolved',
        version: 3,
        rootCause: 'Connection pool leak in worker',
        fixNotes: 'Patched pool release'
      },
      engineer._id.toString()
    );

    // Unrelated resolved incident
    const unrelatedResolved = await incidentService.createIncident({
      title: 'TLS certificate warning on CDN edge',
      severity: 'SEV4',
      serviceId: apiService._id.toString(),
      createdById: engineer._id.toString()
    });
    await incidentService.transitionIncident(
      unrelatedResolved.id,
      { status: 'acknowledged', version: 1 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      unrelatedResolved.id,
      { status: 'investigating', version: 2 },
      engineer._id.toString()
    );
    await incidentService.transitionIncident(
      unrelatedResolved.id,
      { status: 'resolved', version: 3, rootCause: 'Cert renewed', fixNotes: 'Reloaded edge' },
      engineer._id.toString()
    );

    // Current active incident with matching Postgres connection pool topic
    const active = await incidentService.createIncident({
      title: 'Primary Postgres connection pool exhausted again',
      severity: 'SEV1',
      serviceId: dbService._id.toString(),
      createdById: engineer._id.toString()
    });

    const res = await request(app)
      .get(`/api/incidents/${active.id}/similar`)
      .set('Cookie', engineerCookie);
    expect(res.status).toBe(200);
    expect(res.body.similarIncidents.map((i) => i.id)).toEqual([pastResolved.id]);
  });

  it('supports search, status, severity, service filters and pagination on GET /api/incidents', async () => {
    const { viewerCookie, engineer, dbService, apiService } = await seedIncidentContext();

    await incidentService.createIncident({
      title: 'Postgres timeout alpha',
      severity: 'SEV1',
      serviceId: dbService._id.toString(),
      createdById: engineer._id.toString()
    });
    await incidentService.createIncident({
      title: 'Orders API latency spike',
      severity: 'SEV2',
      serviceId: apiService._id.toString(),
      createdById: engineer._id.toString()
    });
    await incidentService.createIncident({
      title: 'Postgres disk alert beta',
      severity: 'SEV3',
      serviceId: dbService._id.toString(),
      createdById: engineer._id.toString()
    });

    const searchRes = await request(app)
      .get('/api/incidents?search=Postgres')
      .set('Cookie', viewerCookie);
    expect(searchRes.status).toBe(200);
    expect(searchRes.body.incidents).toHaveLength(2);
    expect(searchRes.body.pagination.total).toBe(2);

    const sevRes = await request(app)
      .get('/api/incidents?severity=SEV2')
      .set('Cookie', viewerCookie);
    expect(sevRes.status).toBe(200);
    expect(sevRes.body.incidents).toHaveLength(1);
    expect(sevRes.body.incidents[0].title).toBe('Orders API latency spike');

    const page1 = await request(app)
      .get('/api/incidents?page=1&limit=2')
      .set('Cookie', viewerCookie);
    expect(page1.status).toBe(200);
    expect(page1.body.incidents).toHaveLength(2);
    expect(page1.body.pagination).toEqual({
      total: 3,
      page: 1,
      limit: 2,
      totalPages: 2
    });

    const page2 = await request(app)
      .get('/api/incidents?page=2&limit=2')
      .set('Cookie', viewerCookie);
    expect(page2.status).toBe(200);
    expect(page2.body.incidents).toHaveLength(1);
  });
});
