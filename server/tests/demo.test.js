const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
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
  return `${AUTH_COOKIE_NAME}=${signAuthToken(user)}`;
}

describe('Demo Target & Reserved Analytics Endpoint', () => {
  afterEach(() => {
    demoService.setDemoBroken(false);
  });

  it('allows admin-only break/restore on demo target while public endpoint reflects 200/503', async () => {
    const adminCookie = await makeUser('admin');
    const engineerCookie = await makeUser('engineer');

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

  it('returns 501 NOT_IMPLEMENTED on reserved Code0 analytics endpoint', async () => {
    const engineerCookie = await makeUser('engineer');
    const res = await request(app)
      .get('/api/analytics/summary')
      .set('Cookie', engineerCookie);
    expect(res.status).toBe(501);
    expect(res.body.error.code).toBe('NOT_IMPLEMENTED');
  });
});
