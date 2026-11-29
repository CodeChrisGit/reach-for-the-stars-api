const { app, request } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('requires the Hub key and reports structured authorization errors', async () => {
  const missing = await request(app).get('/api/v1/results');
  expect(missing.status).toBe(401);
  expect(missing.body.error.code).toBe('HUB_KEY_REQUIRED');

  const invalid = await request(app)
    .get('/api/v1/results')
    .set('X-Hub-Key', 'not-the-hub-key');
  expect(invalid.status).toBe(401);
  expect(invalid.body.error.code).toBe('HUB_KEY_REQUIRED');
});

test('returns finished games for the valid Hub key', async () => {
  const response = await request(app)
    .get('/api/v1/results')
    .set('X-Hub-Key', process.env.HUB_API_KEY);

  expect(response.status).toBe(200);
  expect(response.body.results.length).toBeGreaterThan(0);
});

test('rejects an invalid since filter with a structured 400 error', async () => {
  const response = await request(app)
    .get('/api/v1/results?since=not-a-date')
    .set('X-Hub-Key', process.env.HUB_API_KEY);

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('INVALID_SINCE');
});
