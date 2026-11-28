// Small helpers shared by the HTTP tests.
const request = require('supertest');
const { randomInt } = require('crypto');
const app = require('../../src/app');
const { GameSession } = require('../../src/models');

const DEMO_PASSWORD = 'ReachfortheStars';

function uniqueSchoolId() {
  const digits = String(randomInt(10000000, 100000000));
  return `${digits.slice(0, 4)}-${digits.slice(4)}`;
}

function uniqueQuestionSetTitle() {
  return `API test ${Date.now()}-${randomInt(100000, 1000000)}`;
}

async function unusedJoinCode() {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const code = String(randomInt(100000, 1000000));
    if (!(await GameSession.count({ where: { join_code: code } }))) return code;
  }
  throw new Error('Could not generate an unused join code for the test.');
}

// Logs in a seeded account and returns its "Authorization" header value.
async function bearer(schoolId) {
  const res = await request(app).post('/api/v1/auth/login').send({ school_id: schoolId, password: DEMO_PASSWORD });
  if (res.status !== 200) throw new Error(`login of ${schoolId} answered ${res.status}`);
  return `Bearer ${res.body.token}`;
}

async function registerUser() {
  const school_id = uniqueSchoolId();
  const user = {
    school_id,
    full_name: 'API Test User',
    email: `${school_id.replace('-', '')}@example.test`,
    password: 'StrongPass123',
  };
  const res = await request(app).post('/api/v1/auth/register').send(user);
  if (res.status !== 201) throw new Error(`user registration answered ${res.status}`);
  return { ...res.body.user, password: user.password };
}

async function createQuestionSet(authorization, overrides = {}) {
  const res = await request(app)
    .post('/api/v1/question-sets')
    .set('Authorization', authorization)
    .send({ title: uniqueQuestionSetTitle(), ...overrides });
  if (res.status !== 201) throw new Error(`question set creation answered ${res.status}`);
  return res.body;
}

async function createQuestion(authorization, questionSetId, overrides = {}) {
  const res = await request(app)
    .post(`/api/v1/question-sets/${questionSetId}/questions`)
    .set('Authorization', authorization)
    .send({
      text: `Question ${uniqueQuestionSetTitle()}`,
      choices: [
        { text: 'Correct choice', is_correct: true },
        { text: 'Incorrect choice', is_correct: false },
      ],
      ...overrides,
    });
  if (res.status !== 201) throw new Error(`question creation answered ${res.status}`);
  return res.body;
}

module.exports = {
  app,
  request,
  bearer,
  createQuestion,
  createQuestionSet,
  registerUser,
  unusedJoinCode,
  uniqueQuestionSetTitle,
  uniqueSchoolId,
};
