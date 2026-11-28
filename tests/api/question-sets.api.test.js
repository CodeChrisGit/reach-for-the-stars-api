const { app, request, bearer, createQuestionSet } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('host creates and reads a new question set', async () => {
  const host = await bearer('2099-0001');
  const created = await createQuestionSet(host, { subject: 'Test science' });
  const response = await request(app)
    .get(`/api/v1/question-sets/${created.id}`)
    .set('Authorization', host);

  expect(response.status).toBe(200);
  expect(response.body).toMatchObject({
    id: created.id,
    title: created.title,
    subject: 'Test science',
  });
});

test('requires host authorization and validates question set input', async () => {
  const anonymous = await request(app).get('/api/v1/question-sets');
  expect(anonymous.status).toBe(401);
  expect(anonymous.body.error.code).toBe('AUTH_REQUIRED');

  const player = await bearer('2099-1001');
  const forbidden = await request(app).get('/api/v1/question-sets').set('Authorization', player);
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const host = await bearer('2099-0001');
  const invalid = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', host)
    .send({ title: 'x' });
  expect(invalid.status).toBe(400);
  expect(invalid.body.error.code).toBe('VALIDATION_FAILED');
});

test('question set access is limited to its owner or an admin', async () => {
  const owner = await bearer('2099-0001');
  const otherHost = await bearer('2099-0002');
  const set = await createQuestionSet(owner);
  const response = await request(app)
    .get(`/api/v1/question-sets/${set.id}`)
    .set('Authorization', otherHost);

  expect(response.status).toBe(403);
  expect(response.body.error.code).toBe('FORBIDDEN');
});

test('returns a structured 404 for an unknown question set', async () => {
  const host = await bearer('2099-0001');
  const response = await request(app)
    .get('/api/v1/question-sets/2147483647')
    .set('Authorization', host);

  expect(response.status).toBe(404);
  expect(response.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('question sets used by a game cannot be edited', async () => {
  const host = await bearer('2099-0001');
  const set = await createQuestionSet(host);
  const session = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: set.id });
  expect(session.status).toBe(201);

  const response = await request(app)
    .patch(`/api/v1/question-sets/${set.id}`)
    .set('Authorization', host)
    .send({ title: 'Changed after use' });

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('QUESTION_SET_FROZEN');
});
