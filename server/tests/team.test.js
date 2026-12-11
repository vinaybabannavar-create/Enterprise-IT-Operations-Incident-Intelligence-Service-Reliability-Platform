const request = require('supertest');
const bcrypt = require('bcryptjs');
const createApp = require('../src/app');
const User = require('../src/models/User');
const Service = require('../src/models/Service');
const { signAuthToken } = require('../src/services/auth.service');
const { AUTH_COOKIE_NAME } = require('../src/middleware/auth');

const app = createApp();

async function createAuthedUser(role = 'viewer', email = `${role}@test.com`) {
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const user = await User.create({
    name: `${role} user`,
    email,
    passwordHash,
    role
  });
  const token = signAuthToken(user);
  return { user, cookie: `${AUTH_COOKIE_NAME}=${token}` };
}

describe('Teams API', () => {
  it('allows admin to create, list, update, and delete teams while blocking non-admins from mutations', async () => {
    const admin = await createAuthedUser('admin', 'admin@teams.test');
    const engineer = await createAuthedUser('engineer', 'eng@teams.test');
    const viewer = await createAuthedUser('viewer', 'view@teams.test');

    // Non-admin cannot create
    const engCreate = await request(app)
      .post('/api/teams')
      .set('Cookie', engineer.cookie)
      .send({ name: 'Platform', leadUserId: engineer.user._id.toString() });
    expect(engCreate.status).toBe(403);

    // Admin creates team
    const createRes = await request(app)
      .post('/api/teams')
      .set('Cookie', admin.cookie)
      .send({
        name: 'Platform Engineering',
        description: 'Core infra and identity',
        leadUserId: engineer.user._id.toString()
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.team.name).toBe('Platform Engineering');
    expect(createRes.body.team.leadUserId.name).toBe('engineer user');
    expect(createRes.body.team.leadUserId.email).toBeUndefined();

    const teamId = createRes.body.team.id;

    // Viewer can read teams
    const listRes = await request(app).get('/api/teams').set('Cookie', viewer.cookie);
    expect(listRes.status).toBe(200);
    expect(listRes.body.teams).toHaveLength(1);

    // Admin updates team
    const patchRes = await request(app)
      .patch(`/api/teams/${teamId}`)
      .set('Cookie', admin.cookie)
      .send({ description: 'Updated infra scope' });
    expect(patchRes.status).toBe(200);
    expect(patchRes.body.team.description).toBe('Updated infra scope');

    // Cannot delete team while a service still belongs to it
    await Service.create({
      name: 'Auth Service',
      slug: 'auth-service',
      ownerTeamId: teamId,
      healthUrl: 'https://93.184.216.34/health'
    });

    const blockedDelete = await request(app)
      .delete(`/api/teams/${teamId}`)
      .set('Cookie', admin.cookie);
    expect(blockedDelete.status).toBe(409);
    expect(blockedDelete.body.error.code).toBe('TEAM_IN_USE');

    // Once service is gone, admin can delete team
    await Service.deleteMany({ ownerTeamId: teamId });
    const deleteRes = await request(app)
      .delete(`/api/teams/${teamId}`)
      .set('Cookie', admin.cookie);
    expect(deleteRes.status).toBe(204);
  });
});
