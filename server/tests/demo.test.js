const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');
const demoService = require('../src/services/demo.service');
const { signAuthToken } = require('../src/services/auth.service');
const { AUTH_COOKIE_NAME } = require('../src/middleware/auth');

const app = createApp();

async function makeUser(role) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    name: `${role} user`,
    email: `${role}@demo.test`,
    passwordHash,
    role
  });
  return { user, cookie: `${AUTH_COOKIE_NAME}=${signAuthToken(user)}` };
}

describe('Demo Target & Analytics Aggregation', () => {
  afterEach(() => {
    demoService.setDemoBroken(false);
  });

  it('allows admin-only break/restore on demo target while public endpoint reflects 200/503', async () => {
    const { cookie: adminCookie } = await makeUser('admin');
    const { cookie: engineerCookie } = await makeUser('engineer');

    // Healthy by default
    const initial = await request(app).get('/api/demo/target');
    expect(initial.status).toBe(200);
    expect(initial.body.broken).toBe(false);

    // Non-admin cannot break
    const engBreak = await request(app).post('/api/demo/break').set('Cookie', engineerCookie);
    expect(engBreak.status).toBe(403);

    // Admin breaks demo target -> 503 on /api/demo/target
    const adminBreak = await request(app).post('/api/demo/break').set('Cookie', adminCookie);
    expect(adminBreak.status).toBe(200);
    expect(adminBreak.body.broken).toBe(true);

    const brokenTarget = await request(app).get('/api/demo/target');
    expect(brokenTarget.status).toBe(503);
    expect(brokenTarget.body.broken).toBe(true);

    // Admin restores demo target -> 200 on /api/demo/target
    const adminRestore = await request(app).post('/api/demo/restore').set('Cookie', adminCookie);
    expect(adminRestore.status).toBe(200);
    expect(adminRestore.body.broken).toBe(false);

    const restoredTarget = await request(app).get('/api/demo/target');
    expect(restoredTarget.status).toBe(200);
  });

  it('computes MTTA, MTTR, SLA compliance rate, and severity breakdown on GET /api/analytics/summary', async () => {
    const { user: engineer, cookie: engineerCookie } = await makeUser('engineer');
    const team = await Team.create({ name: 'SRE', leadUserId: engineer._id });
    const service = await Service.create({
      name: 'Analytics API',
      slug: 'analytics-api',
      ownerTeamId: team._id,
      healthUrl: 'https://93.184.216.34/health'
    });

    const t0 = new Date('2026-01-10T10:00:00.000Z');
    const min = (m) => new Date(t0.getTime() + m * 60 * 1000);

    // Incident 1: compliant, ack in 10m, resolve in 60m
    await Incident.create({
      incidentNumber: 'INC-0001',
      title: 'Resolved cleanly',
      severity: 'SEV1',
      status: 'resolved',
      source: 'manual',
      serviceId: service._id,
      ownerTeamId: team._id,
      createdAt: t0,
      acknowledgedAt: min(10),
      resolvedAt: min(60),
      ackDeadlineAt: min(15),
      resolveDeadlineAt: min(240),
      ackBreached: false,
      resolveBreached: false
    });

    // Incident 2: active + ackBreached, ack in 20m -> avg ack = (10 + 20) / 2 = 15m
    await Incident.create({
      incidentNumber: 'INC-0002',
      title: 'Breached ack',
      severity: 'SEV2',
      status: 'investigating',
      source: 'manual',
      serviceId: service._id,
      ownerTeamId: team._id,
      createdAt: t0,
      acknowledgedAt: min(20),
      ackDeadlineAt: min(15),
      resolveDeadlineAt: min(480),
      ackBreached: true,
      resolveBreached: false
    });

    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', engineerCookie);

    expect(res.status).toBe(200);
    expect(res.body.summary).toEqual({
      totalIncidents: 2,
      activeIncidents: 1,
      mttaMinutes: 15,
      mttrMinutes: 60,
      slaComplianceRate: 50,
      bySeverity: [
        { severity: 'SEV1', count: 1, ackBreaches: 0, resolveBreaches: 0 },
        { severity: 'SEV2', count: 1, ackBreaches: 1, resolveBreaches: 0 }
      ]
    });
  });
});
