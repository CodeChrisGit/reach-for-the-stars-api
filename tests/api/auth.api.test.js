const { app, request, registerUser, uniqueSchoolId } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('registers a player and ignores a requested ADMIN role', async () => {
  const school_id = uniqueSchoolId();
  const response = await request(app).post('/api/v1/auth/register').send({
    school_id,
    full_name: 'Registered Test Player',
    email: `${school_id.replace('-', '')}@example.test`,
    password: 'StrongPass123',
    role: 'ADMIN',
  });

  expect(response.status).toBe(201);
  expect(response.body.user).toMatchObject({ school_id, role: 'PLAYER' });
  expect(response.body.user).not.toHaveProperty('password_hash');
});

test('rejects invalid registration data with a structured 400 error', async () => {
  const response = await request(app).post('/api/v1/auth/register').send({
    school_id: 'invalid',
    full_name: '',
    email: 'not-an-email',
    password: 'weak',
  });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('unknown school IDs and wrong passwords return the same 401 error', async () => {
  const account = await registerUser();
  const unknown = await request(app).post('/api/v1/auth/login').send({
    school_id: uniqueSchoolId(),
    password: account.password,
  });
  const wrongPassword = await request(app).post('/api/v1/auth/login').send({
    school_id: account.school_id,
    password: 'WrongPassword123',
  });

  expect(unknown.status).toBe(401);
  expect(unknown.body.error.code).toBe('INVALID_CREDENTIALS');
  expect(wrongPassword.status).toBe(401);
  expect(wrongPassword.body.error).toEqual(unknown.body.error);
});

test('requires authentication for /auth/me and returns the signed-in user', async () => {
  const anonymous = await request(app).get('/api/v1/auth/me');
  expect(anonymous.status).toBe(401);
  expect(anonymous.body.error.code).toBe('NO_TOKEN');

  const account = await registerUser();
  const login = await request(app).post('/api/v1/auth/login').send({
    school_id: account.school_id,
    password: account.password,
  });
  const response = await request(app)
    .get('/api/v1/auth/me')
    .set('Authorization', `Bearer ${login.body.token}`);

  expect(response.status).toBe(200);
  expect(response.body.user.school_id).toBe(account.school_id);
});

test('duplicate school IDs return a structured 409 error', async () => {
  const account = await registerUser();
  const response = await request(app).post('/api/v1/auth/register').send({
    school_id: account.school_id,
    full_name: 'Duplicate School ID',
    email: `different-${account.school_id.replace('-', '')}@example.test`,
    password: 'StrongPass123',
  });

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('SCHOOL_ID_TAKEN');
});
