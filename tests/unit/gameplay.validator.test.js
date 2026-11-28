const { validationResult, matchedData } = require('express-validator');
const {
  answerRules,
  chestRules,
  statusRules,
} = require('../../src/validators/session.validator');

async function validate(rules, body) {
  const req = { body, params: { code: '123456' }, query: {} };
  for (const rule of rules) await rule.run(req);
  return { req, result: validationResult(req) };
}

test('answer requests accept only the question and choice identifiers, including a null timeout choice', async () => {
  const valid = await validate(answerRules, { question_id: 4, choice_id: null });
  expect(valid.result.isEmpty()).toBe(true);
  expect(matchedData(valid.req, { locations: ['body'] })).toEqual({ question_id: 4, choice_id: null });

  const withClientTiming = await validate(answerRules, {
    question_id: 4,
    choice_id: 9,
    elapsed_ms: 1,
  });
  expect(withClientTiming.result.isEmpty()).toBe(false);
});

test('chest requests accept indexes zero through two and no other fields', async () => {
  expect((await validate(chestRules, { chest_index: 0 })).result.isEmpty()).toBe(true);
  expect((await validate(chestRules, { chest_index: 3 })).result.isEmpty()).toBe(false);
  expect((await validate(chestRules, { chest_index: 1, reward: 'EMPTY' })).result.isEmpty()).toBe(false);
});

test('session patch accepts only a next-position field or a status field', async () => {
  expect((await validate(statusRules, { current_position: 2 })).result.isEmpty()).toBe(true);
  expect((await validate(statusRules, { current_position: 2, score: 100 })).result.isEmpty()).toBe(false);
  expect((await validate(statusRules, {})).result.isEmpty()).toBe(false);
});
