const {
  app,
  request,
  bearer,
  createQuestion,
  createQuestionSet,
  unusedJoinCode,
} = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('host creates a game using a newly created question set', async () => {
  const host = await bearer('2099-0001');
  const set = await createQuestionSet(host);
  const response = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: set.id });

  expect(response.status).toBe(201);
  expect(response.body).toMatchObject({
    code: expect.stringMatching(/^[1-9]\d{5}$/),
    status: 'LOBBY',
    question_set_id: set.id,
  });
});

test('game creation returns expected 400, 401, 403, and 404 errors', async () => {
  const invalid = await request(app).post('/api/v1/sessions').send({});
  expect(invalid.status).toBe(401);
  expect(invalid.body.error.code).toBe('AUTH_REQUIRED');

  const host = await bearer('2099-0001');
  const invalidBody = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: 'not-an-id' });
  expect(invalidBody.status).toBe(400);
  expect(invalidBody.body.error.code).toBe('VALIDATION_FAILED');

  const player = await bearer('2099-1001');
  const set = await createQuestionSet(host);
  const forbidden = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', player)
    .send({ question_set_id: set.id });
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const missing = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: 2147483647 });
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('session lookup and start report not-found and no-question errors', async () => {
  const host = await bearer('2099-0001');
  const unknownCode = await unusedJoinCode();
  const missing = await request(app).get(`/api/v1/sessions/${unknownCode}`);
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('SESSION_NOT_FOUND');

  const set = await createQuestionSet(host);
  const created = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: set.id });
  const start = await request(app)
    .patch(`/api/v1/sessions/${created.body.code}`)
    .set('Authorization', host)
    .send({ status: 'RUNNING' });

  expect(start.status).toBe(409);
  expect(start.body.error.code).toBe('NO_QUESTIONS');
});

test('players join once and can play; non-seated players are refused', async () => {
  const host = await bearer('2099-0001');
  const player = await bearer('2099-1001');
  const outsider = await bearer('2099-1002');
  const set = await createQuestionSet(host);
  const question = await createQuestion(host, set.id);
  const created = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: set.id });
  const code = created.body.code;

  const joined = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', player)
    .send({ nickname: `Player-${Date.now()}` });
  expect(joined.status).toBe(201);
  expect(joined.body.rejoined).toBe(false);

  const rejoined = await request(app)
    .post(`/api/v1/sessions/${code}/players`)
    .set('Authorization', player)
    .send({ nickname: `Player-${Date.now()}` });
  expect(rejoined.status).toBe(200);
  expect(rejoined.body.rejoined).toBe(true);

  const started = await request(app)
    .patch(`/api/v1/sessions/${code}`)
    .set('Authorization', host)
    .send({ status: 'RUNNING' });
  expect(started.status).toBe(200);

  const notSeated = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', outsider);
  expect(notSeated.status).toBe(403);
  expect(notSeated.body.error.code).toBe('FORBIDDEN');

  const currentQuestion = await request(app)
    .get(`/api/v1/sessions/${code}/question`)
    .set('Authorization', player);
  expect(currentQuestion.status).toBe(200);
  expect(currentQuestion.body.question_id).toBe(question.id);

  const correctChoice = question.choices.find((choice) => choice.is_correct);
  const answer = await request(app)
    .post(`/api/v1/sessions/${code}/answers`)
    .set('Authorization', player)
    .send({ question_id: question.id, choice_id: correctChoice.id });
  expect(answer.status).toBe(200);
  expect(answer.body.answer.is_correct).toBe(true);
});
