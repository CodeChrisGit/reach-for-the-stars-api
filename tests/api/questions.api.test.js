const { app, request, bearer, createQuestion, createQuestionSet } = require('../setup/helpers');
const { sequelize } = require('../../src/models');

afterAll(() => sequelize.close());

test('host creates a question with exactly one correct choice', async () => {
  const host = await bearer('2099-0001');
  const set = await createQuestionSet(host);
  const question = await createQuestion(host, set.id);

  expect(question.question_set_id).toBe(set.id);
  expect(question.position).toBe(1);
  expect(question.choices.filter((choice) => choice.is_correct)).toHaveLength(1);
});

test('rejects two correct choices with a structured 400 error', async () => {
  const host = await bearer('2099-0001');
  const set = await createQuestionSet(host);
  const response = await request(app)
    .post(`/api/v1/question-sets/${set.id}/questions`)
    .set('Authorization', host)
    .send({
      text: 'Which choices are correct?',
      choices: [
        { text: 'First', is_correct: true },
        { text: 'Second', is_correct: true },
      ],
    });

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('VALIDATION_FAILED');
});

test('question routes enforce authentication, ownership, and set existence', async () => {
  const host = await bearer('2099-0001');
  const otherHost = await bearer('2099-0002');
  const set = await createQuestionSet(host);

  const anonymous = await request(app)
    .post(`/api/v1/question-sets/${set.id}/questions`)
    .send({ text: 'No token', choices: [{ text: 'A', is_correct: true }, { text: 'B', is_correct: false }] });
  expect(anonymous.status).toBe(401);
  expect(anonymous.body.error.code).toBe('AUTH_REQUIRED');

  const forbidden = await request(app)
    .post(`/api/v1/question-sets/${set.id}/questions`)
    .set('Authorization', otherHost)
    .send({ text: 'Not your set', choices: [{ text: 'A', is_correct: true }, { text: 'B', is_correct: false }] });
  expect(forbidden.status).toBe(403);
  expect(forbidden.body.error.code).toBe('FORBIDDEN');

  const missing = await request(app)
    .post('/api/v1/question-sets/2147483647/questions')
    .set('Authorization', host)
    .send({ text: 'Missing set', choices: [{ text: 'A', is_correct: true }, { text: 'B', is_correct: false }] });
  expect(missing.status).toBe(404);
  expect(missing.body.error.code).toBe('QUESTION_SET_NOT_FOUND');
});

test('questions in a set used by a game cannot be edited', async () => {
  const host = await bearer('2099-0001');
  const set = await createQuestionSet(host);
  const question = await createQuestion(host, set.id);
  const session = await request(app)
    .post('/api/v1/sessions')
    .set('Authorization', host)
    .send({ question_set_id: set.id });
  expect(session.status).toBe(201);

  const response = await request(app)
    .patch(`/api/v1/question-sets/${set.id}/questions/${question.id}`)
    .set('Authorization', host)
    .send({ text: 'Changed after game creation' });

  expect(response.status).toBe(409);
  expect(response.body.error.code).toBe('QUESTION_SET_FROZEN');
});
