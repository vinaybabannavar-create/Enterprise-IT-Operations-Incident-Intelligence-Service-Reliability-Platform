const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Team = require('../src/models/Team');
const HealthCheck = require('../src/models/HealthCheck');
const { signAuthToken } = require('../src/services/auth.service');
const { AUTH_COOKIE_NAME } = require('../src/middleware/auth');
const { validateHealthUrl } = require('../src/utils/ssrf');

const app = createApp();

async function setupAdminAndTeam() {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const admin = await User.create({
    name: 'Admin',
    email: 'admin@svc.test',
    passwordHash,
    role: 'admin'
  });
  const engineer = await User.create({
    name: 'Engineer',
    email: 'eng@svc.test',
    passwordHash,
    role: 'engineer'
  });
  const team = await Team.create({
    name: 'Core Reliability',
    leadUserId: engineer._id
  });
  return {
    adminCookie: `${AUTH_COOKIE_NAME}=${signAuthToken(admin)}`,
    engineerCookie: `${AUTH_COOKIE_NAME}=${signAuthToken(engineer)}`,
    team
  };
}

describe('SSRF Protection', () => {
  const blockedUrls = [
    'http://127.0.0.1:4000/api/demo/target',
    'http://localhost:4000/health',
    'http://10.0.0.5/health',
    'http://172.16.0.10/health',
    'http://192.168.1.1/health',
    'http://169.254.169.254/latest/meta-data/',
    'http://[::1]:4000/health',
    'http://[::ffff:127.0.0.1]/health',
    'http://[fe80::1]/health',
    'http://[fc00::1]/health',
    'ftp://93.184.216.34/health',
    'file:///etc/passwd',
    'https://user:pass@93.184.216.34/health'
  ];

  it.each(blockedUrls)('blocks unsafe URL %s when allowPrivate is false', async (url) => {
    await expect(validateHealthUrl(url, { allowPrivate: false })).rejects.toMatchObject({
      statusCode: 400
    });
  });

  it('blocks hostnames whose DNS resolves to a private or loopback IP', async () => {
    const fakeDns = async () => [{ address: '10.10.1.50', family: 4 }];
    await expect(
      validateHealthUrl('https://internal.corp.local/health', {
        allowPrivate: false,
        dnsLookup: fakeDns
      })
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'SSRF_BLOCKED'
    });
  });

  it('allows public IP and public DNS-resolved URLs', async () => {
    const fakePublicDns = async () => [{ address: '93.184.216.34', family: 4 }];
    const res1 = await validateHealthUrl('https://93.184.216.34/health', { allowPrivate: false });
    expect(res1.resolvedAddresses).toEqual(['93.184.216.34']);

    const res2 = await validateHealthUrl('https://api.example.com/health', {
      allowPrivate: false,
      dnsLookup: fakePublicDns
    });
    expect(res2.resolvedAddresses).toEqual(['93.184.216.34']);
  });

  it('allows private targets only when allowPrivate is true for local development', async () => {
    const res = await validateHealthUrl('http://localhost:4000/api/demo/target', {
      allowPrivate: true
    });
    expect(res.parsedUrl.hostname).toBe('localhost');
  });

  it('rejects private URLs at POST /api/services with 400 SSRF_BLOCKED', async () => {
    const { adminCookie, team } = await setupAdminAndTeam();

    const res = await request(app)
      .post('/api/services')
      .set('Cookie', adminCookie)
      .send({
        name: 'Metadata Probe',
        ownerTeamId: team._id.toString(),
        healthUrl: 'http://169.254.169.254/latest/meta-data/'
      });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('SSRF_BLOCKED');
  });
});

describe('Services, Dependency Cycles & Blast Radius', () => {
  it('enforces admin-only service mutations and rejects self-references and dependency cycles', async () => {
    const { adminCookie, engineerCookie, team } = await setupAdminAndTeam();

    // Engineer cannot create a service
    const engCreate = await request(app)
      .post('/api/services')
      .set('Cookie', engineerCookie)
      .send({
        name: 'Forbidden Service',
        ownerTeamId: team._id.toString(),
        healthUrl: 'https://93.184.216.34/health'
      });
    expect(engCreate.status).toBe(403);

    // Create A, B (depends on A), C (depends on B)
    const svcA = await request(app)
      .post('/api/services')
      .set('Cookie', adminCookie)
      .send({
        name: 'Service A',
        ownerTeamId: team._id.toString(),
        healthUrl: 'https://93.184.216.34/a'
      });
    expect(svcA.status).toBe(201);
    const idA = svcA.body.service.id;

    const svcB = await request(app)
      .post('/api/services')
      .set('Cookie', adminCookie)
      .send({
        name: 'Service B',
        ownerTeamId: team._id.toString(),
        healthUrl: 'https://93.184.216.34/b',
        dependsOn: [idA]
      });
    expect(svcB.status).toBe(201);
    const idB = svcB.body.service.id;

    const svcC = await request(app)
      .post('/api/services')
      .set('Cookie', adminCookie)
      .send({
        name: 'Service C',
        ownerTeamId: team._id.toString(),
        healthUrl: 'https://93.184.216.34/c',
        dependsOn: [idB]
      });
    expect(svcC.status).toBe(201);
    const idC = svcC.body.service.id;

    // Self-reference A -> A must fail
    const selfRef = await request(app)
      .patch(`/api/services/${idA}`)
      .set('Cookie', adminCookie)
      .send({ dependsOn: [idA] });
    expect(selfRef.status).toBe(400);
    expect(selfRef.body.error.code).toBe('SELF_DEPENDENCY');

    // 2-node cycle A -> B (when B -> A) must fail
    const twoNodeCycle = await request(app)
      .patch(`/api/services/${idA}`)
      .set('Cookie', adminCookie)
      .send({ dependsOn: [idB] });
    expect(twoNodeCycle.status).toBe(400);
    expect(twoNodeCycle.body.error.code).toBe('DEPENDENCY_CYCLE');

    // 3-node cycle A -> C (when C -> B -> A) must fail
    const threeNodeCycle = await request(app)
      .patch(`/api/services/${idA}`)
      .set('Cookie', adminCookie)
      .send({ dependsOn: [idC] });
    expect(threeNodeCycle.status).toBe(400);
    expect(threeNodeCycle.body.error.code).toBe('DEPENDENCY_CYCLE');
  });

  it('computes direct and indirect blast radius without duplicates in a diamond graph', async () => {
    const { adminCookie, engineerCookie, team } = await setupAdminAndTeam();

    const createSvc = async (name, dependsOn = []) => {
      const res = await request(app)
        .post('/api/services')
        .set('Cookie', adminCookie)
        .send({
          name,
          ownerTeamId: team._id.toString(),
          healthUrl: `https://93.184.216.34/${name.toLowerCase()}`,
          dependsOn
        });
      expect(res.status).toBe(201);
      return res.body.service;
    };

    const authDb = await createSvc('AuthDB');
    const authApi = await createSvc('AuthAPI', [authDb.id]);
    const billingApi = await createSvc('BillingAPI', [authDb.id]);
    const checkoutApi = await createSvc('CheckoutAPI', [authApi.id, billingApi.id]);
    const webPortal = await createSvc('WebPortal', [checkoutApi.id]);

    // Record a recent health check on AuthDB
    await HealthCheck.create({
      serviceId: authDb.id,
      ok: true,
      statusCode: 200,
      latencyMs: 42
    });

    const detail = await request(app)
      .get(`/api/services/${authDb.id}`)
      .set('Cookie', engineerCookie);

    expect(detail.status).toBe(200);
    expect(detail.body.recentChecks).toHaveLength(1);
    expect(detail.body.blastRadius).toEqual([
      expect.objectContaining({ id: authApi.id, name: 'AuthAPI', depth: 1 }),
      expect.objectContaining({ id: billingApi.id, name: 'BillingAPI', depth: 1 }),
      expect.objectContaining({ id: checkoutApi.id, name: 'CheckoutAPI', depth: 2 }),
      expect.objectContaining({ id: webPortal.id, name: 'WebPortal', depth: 3 })
    ]);
  });

  it('defines a 7-day TTL index on HealthCheck.checkedAt', async () => {
    await HealthCheck.init();
    const indexes = await HealthCheck.collection.indexes();
    const ttlIndex = indexes.find(
      (idx) => idx.key && idx.key.checkedAt === 1 && idx.expireAfterSeconds === 604800
    );
    expect(ttlIndex).toBeDefined();
  });
});
