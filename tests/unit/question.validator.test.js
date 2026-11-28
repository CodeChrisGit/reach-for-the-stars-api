const { matchedData, validationResult } = require('express-validator');
const { createRules, updateRules } = require('../../src/validators/question.validator');

async function validate(rules, body) {
  const req = { body, params: { questionId: '4' }, query: {} };
  for (const rule of rules) await rule.run(req);
  return { req, result: validationResult(req) };
}

test('a question accepts exactly one correct choice and normalizes its flags', async () => {
  const { req, result } = await validate(createRules, {
    text: 'Which planet is known as the Red Planet?',
    choices: [
      { text: 'Mars', is_correct: true },
      { text: 'Venus', is_correct: false },
    ],
  });

  expect(result.isEmpty()).toBe(true);
  expect(matchedData(req, { locations: ['body'] }).choices.map((choice) => choice.is_correct)).toEqual([true, false]);
});

test('two correct choices fail validation', async () => {
  const { result } = await validate(createRules, {
    text: 'Invalid question',
    choices: [
      { text: 'First', is_correct: true },
      { text: 'Second', is_correct: true },
    ],
  });

  expect(result.array().some((error) => error.msg === 'choices must have exactly one correct choice')).toBe(true);
});

test('question updates can omit choices', async () => {
  const { result } = await validate(updateRules, { text: 'Updated question' });

  expect(result.isEmpty()).toBe(true);
});
