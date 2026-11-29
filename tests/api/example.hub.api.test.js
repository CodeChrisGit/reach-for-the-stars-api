// HTTP tests with supertest: a real request goes through the whole app
// (middleware, validator, controller, service, repository) to the TEST database.
const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('GET /health answers 200 with the database up', async () => {
  const res = await request(app).get('/api/v1/health');
  expect(res.status).toBe(200);
  expect(res.body.database).toBe('up');
  expect(res.headers['cross-origin-resource-policy']).toBe('cross-origin');
  expect(app.get('trust proxy')).toBe(1);
});

test('an unknown address answers 404 in the error format', async () => {
  const res = await request(app).get('/api/v1/nowhere');
  expect(res.status).toBe(404);
  expect(res.body.error.code).toBe('NOT_FOUND');
  expect(res.body.error.message).toEqual(expect.any(String));
});

test('GET /results needs the Hub key', async () => {
  const unauthorized = await request(app).get('/api/v1/results');
  expect(unauthorized.status).toBe(401);
  expect(unauthorized.body.error.code).toBe('HUB_KEY_REQUIRED');
  const res = await request(app).get('/api/v1/results').set('X-Hub-Key', process.env.HUB_API_KEY);
  expect(res.status).toBe(200);
  expect(res.body.results[0].podium.length).toBeGreaterThanOrEqual(3);
});

describe('CORS', () => {
  const allowed = process.env.CORS_ORIGINS.split(',')[0].trim();
  test('a listed origin is allowed', async () => {
    const res = await request(app).options('/api/v1/health').set('Origin', allowed).set('Access-Control-Request-Method', 'GET');
    expect(res.headers['access-control-allow-origin']).toBe(allowed);
  });
  test('any other origin gets no permission', async () => {
    const res = await request(app).options('/api/v1/health').set('Origin', 'http://evil.test').set('Access-Control-Request-Method', 'GET');
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
