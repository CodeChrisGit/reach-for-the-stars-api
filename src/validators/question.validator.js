const { body, param } = require('express-validator');

const questionIdParam = param('questionId')
  .isInt({ min: 1 }).withMessage('questionId must be a positive whole number')
  .toInt();

function choicesRules(optional = false) {
  const choices = body('choices')
    .isArray({ min: 2, max: 6 }).withMessage('choices must contain 2 to 6 items')
    .bail()
    .custom((items) => {
      const correct = items.filter((choice) => choice && (choice.is_correct === true || choice.is_correct === 'true'));
      if (correct.length !== 1) throw new Error('choices must have exactly one correct choice');
      return true;
    });
  const choiceTexts = body('choices.*.text')
    .isString().withMessage('each choice text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 500 }).withMessage('each choice text must be 1 to 500 characters long');
  const correctFlags = body('choices.*.is_correct')
    .isBoolean().withMessage('each choice must include a boolean is_correct')
    .toBoolean();

  if (optional) {
    choices.optional();
    choiceTexts.optional();
    correctFlags.optional();
  }
  return [choices, choiceTexts, correctFlags];
}

const createRules = [
  body('text')
    .exists().withMessage('text is required')
    .bail()
    .isString().withMessage('text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 5000 }).withMessage('text must be 1 to 5000 characters long'),
  body('type')
    .optional()
    .isIn(['multiple_choice']).withMessage('type must be multiple_choice'),
  body('time_limit_sec')
    .optional()
    .isInt({ min: 1, max: 300 }).withMessage('time_limit_sec must be 1 to 300')
    .toInt(),
  ...choicesRules(),
];

const updateRules = [
  questionIdParam,
  body('text')
    .optional()
    .isString().withMessage('text must be text')
    .bail()
    .trim()
    .isLength({ min: 1, max: 5000 }).withMessage('text must be 1 to 5000 characters long'),
  body('time_limit_sec')
    .optional()
    .isInt({ min: 1, max: 300 }).withMessage('time_limit_sec must be 1 to 300')
    .toInt(),
  ...choicesRules(true),
  body().custom((value) => {
    if (!['text', 'time_limit_sec', 'choices'].some((key) => Object.prototype.hasOwnProperty.call(value || {}, key))) {
      throw new Error('send at least one of: text, time_limit_sec, choices');
    }
    return true;
  }),
];

module.exports = { questionIdParam, createRules, updateRules };
