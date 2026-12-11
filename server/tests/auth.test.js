const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const { signAuthToken } = require('../src/services/auth.service');
const { AUTH_COOKIE_NAME } = require('../src/middleware/auth');

const app = createApp();

async function createTestUser({ name, email, role = 'viewer', isActive = true }) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role,
    isActive
  });
  const token = signAuthToken(user);
  return { user, cookie: `${AUTH_COOKIE_NAME}=${token}` };
}

describe('Auth & Role Access Control', () => {
  describe('GET /api/health', () => {
    it('returns service and db health', async () => {
      const res = await request(app).get('/api/health');
      expect(res.status).toBe(200);
      expect(res.body).toEqual({ status: 'ok', db: 'connected' });
    });
  });

  describe('POST /api/auth/signup', () => {
    it('creates a viewer account and sets an httpOnly cookie even if role is supplied', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        name: 'Alice Viewer',
        email: 'alice@example.com',
        password: 'Password123!',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('viewer');
      expect(res.body.user.email).toBe('alice@example.com');
      expect(res.body.user.passwordHash).toBeUndefined();

      const cookies = res.headers['set-cookie'];
      expect(cookies).toBeDefined();
      expect(cookies[0]).toMatch(/opspilot_token=/);
      expect(cookies[0]).toMatch(/HttpOnly/i);
      expect(cookies[0]).toMatch(/SameSite=Lax/i);
    });

    it('rejects duplicate email with 409 and standard error shape', async () => {
      await request(app).post('/api/auth/signup').send({
        name: 'Alice',
        email: 'dup@example.com',
        password: 'Password123!'
      });

      const res = await request(app).post('/api/auth/signup').send({
        name: 'Alice Two',
        email: 'dup@example.com',
        password: 'Password123!'
      });

      expect(res.status).toBe(409);
      expect(res.body.error).toEqual({
        code: 'EMAIL_IN_USE',
        message: 'An account with this email already exists',
        details: null
      });
    });

    it('returns 400 validation error with details on invalid payload', async () => {
      const res = await request(app).post('/api/auth/signup').send({
        name: 'A',
        email: 'not-an-email',
        password: '123'
      });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(Array.isArray(res.body.error.details)).toBe(true);
      expect(res.body.error.details.length).toBeGreaterThanOrEqual(3);
    });
  });

  describe('POST /api/auth/login & GET /api/auth/me', () => {
    it('logs in a user, returns profile on /me, and logs out', async () => {
      const agent = request.agent(app);

      await agent.post('/api/auth/signup').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: 'Password123!'
      });

      await agent.post('/api/auth/logout');
      const unauthMe = await agent.get('/api/auth/me');
      expect(unauthMe.status).toBe(401);

      const loginRes = await agent.post('/api/auth/login').send({
        email: 'bob@example.com',
        password: 'Password123!'
      });
      expect(loginRes.status).toBe(200);
      expect(loginRes.body.user.email).toBe('bob@example.com');

      const meRes = await agent.get('/api/auth/me');
      expect(meRes.status).toBe(200);
      expect(meRes.body.user.email).toBe('bob@example.com');
    });

    it('rejects wrong password with 401 and disabled user with 403', async () => {
      await createTestUser({
        name: 'Disabled User',
        email: 'disabled@example.com',
        isActive: false
      });

      const disabledRes = await request(app).post('/api/auth/login').send({
        email: 'disabled@example.com',
        password: 'Password123!'
      });
      expect(disabledRes.status).toBe(403);
      expect(disabledRes.body.error.code).toBe('ACCOUNT_DISABLED');

      await createTestUser({
        name: 'Active User',
        email: 'active@example.com'
      });
      const badPassRes = await request(app).post('/api/auth/login').send({
        email: 'active@example.com',
        password: 'WrongPassword!'
      });
      expect(badPassRes.status).toBe(401);
      expect(badPassRes.body.error.code).toBe('INVALID_CREDENTIALS');
    });
  });

  describe('Role enforcement on /api/users', () => {
    it('allows only admin to list, create, and update users', async () => {
      const admin = await createTestUser({ name: 'Admin', email: 'admin@test.com', role: 'admin' });
      const engineer = await createTestUser({
        name: 'Engineer',
        email: 'eng@test.com',
        role: 'engineer'
      });
      const viewer = await createTestUser({
        name: 'Viewer',
        email: 'view@test.com',
        role: 'viewer'
      });

      // GET /api/users: viewer & engineer -> 403, admin -> 200
      const viewerList = await request(app).get('/api/users').set('Cookie', viewer.cookie);
      expect(viewerList.status).toBe(403);

      const engList = await request(app).get('/api/users').set('Cookie', engineer.cookie);
      expect(engList.status).toBe(403);

      const adminList = await request(app).get('/api/users').set('Cookie', admin.cookie);
      expect(adminList.status).toBe(200);
      expect(adminList.body.users).toHaveLength(3);

      // POST /api/users: engineer -> 403, admin -> 201
      const engCreate = await request(app)
        .post('/api/users')
        .set('Cookie', engineer.cookie)
        .send({ name: 'New', email: 'new@test.com', password: 'Password123!', role: 'engineer' });
      expect(engCreate.status).toBe(403);

      const adminCreate = await request(app)
        .post('/api/users')
        .set('Cookie', admin.cookie)
        .send({ name: 'New Eng', email: 'new@test.com', password: 'Password123!', role: 'engineer' });
      expect(adminCreate.status).toBe(201);
      expect(adminCreate.body.user.role).toBe('engineer');

      // PATCH /api/users/:id: viewer -> 403, admin -> 200
      const viewerPatch = await request(app)
        .patch(`/api/users/${viewer.user._id}`)
        .set('Cookie', viewer.cookie)
        .send({ role: 'admin' });
      expect(viewerPatch.status).toBe(403);

      const adminPatch = await request(app)
        .patch(`/api/users/${viewer.user._id}`)
        .set('Cookie', admin.cookie)
        .send({ role: 'engineer' });
      expect(adminPatch.status).toBe(200);
      expect(adminPatch.body.user.role).toBe('engineer');
    });

    it('allows admin and engineer on GET /api/users/assignees returning only id and name, and forbids viewer', async () => {
      const admin = await createTestUser({ name: 'Admin One', email: 'a@test.com', role: 'admin' });
      const engineer = await createTestUser({
        name: 'Eng One',
        email: 'e@test.com',
        role: 'engineer'
      });
      const viewer = await createTestUser({
        name: 'View One',
        email: 'v@test.com',
        role: 'viewer'
      });
      await createTestUser({
        name: 'Inactive Eng',
        email: 'ie@test.com',
        role: 'engineer',
        isActive: false
      });

      const viewerRes = await request(app)
        .get('/api/users/assignees')
        .set('Cookie', viewer.cookie);
      expect(viewerRes.status).toBe(403);

      const engRes = await request(app)
        .get('/api/users/assignees')
        .set('Cookie', engineer.cookie);
      expect(engRes.status).toBe(200);
      expect(engRes.body.assignees).toHaveLength(2);
      expect(engRes.body.assignees).toEqual(
        expect.arrayContaining([
          { id: admin.user._id.toString(), name: 'Admin One' },
          { id: engineer.user._id.toString(), name: 'Eng One' }
        ])
      );
      for (const item of engRes.body.assignees) {
        expect(Object.keys(item).sort()).toEqual(['id', 'name']);
      }

      const adminRes = await request(app)
        .get('/api/users/assignees')
        .set('Cookie', admin.cookie);
      expect(adminRes.status).toBe(200);
      expect(adminRes.body.assignees).toHaveLength(2);
    });
  });
});
