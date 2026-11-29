const { app, request, bearer, registerUser } = require('../setup/helpers');
const { sequelize, User } = require('../../src/models');

afterAll(() => sequelize.close());

test('requires an admin to list users', async () => {
  const anonymous = await request(app).get('/api/v1/users');
  expect(anonymous.status).toBe(401);
  expect(anonymous.body.error.code).toBe('AUTH_REQUIRED');

  const host = await bearer('2099-0001');
  const forbidden = await request(app)
    .get('/api/v1/users')
    .set('Authorization', host);
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');
});

test('admin lists users without exposing password hashes', async () => {
  const admin = await bearer('2099-0099');
  const response = await request(app).get('/api/v1/users').set('Authorization', admin);

  expect(response.status).toBe(200);
  expect(response.body.users.length).toBeGreaterThan(0);
  expect(response.body.users.every((user) => !Object.hasOwn(user, 'password_hash'))).toBe(true);
});

test('admin changes a newly registered player role', async () => {
  const admin = await bearer('2099-0099');
  const player = await registerUser();
  const response = await request(app)
    .patch(`/api/v1/users/${player.user_id}/role`)
    .set('Authorization', admin)
    .send({ role: 'HOST' });

  expect(response.status).toBe(200);
  expect(response.body.user).toMatchObject({ user_id: player.user_id, role: 'HOST' });
});

test('rejects invalid roles and unknown users with their error codes', async () => {
  const admin = await bearer('2099-0099');
  const invalid = await request(app)
    .patch('/api/v1/users/2147483647/role')
    .set('Authorization', admin)
    .send({ role: 'OWNER' });
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');

  const missing = await request(app)
    .patch('/api/v1/users/2147483647/role')
    .set('Authorization', admin)
    .send({ role: 'PLAYER' });
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('USER_NOT_FOUND');
});

test('admin cannot change their own role', async () => {
  const admin = await bearer('2099-0099');
  const account = await User.findOne({ where: { school_id: '2099-0099' } });
  const response = await request(app)
    .patch(`/api/v1/users/${account.user_id}/role`)
    .set('Authorization', admin)
    .send({ role: 'PLAYER' });

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('CANNOT_CHANGE_OWN_ROLE');
});
