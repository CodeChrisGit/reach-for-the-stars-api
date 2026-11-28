const { body, param, query } = require('express-validator');

const codeParam = param('code')
  .matches(/^[1-9][0-9]{5}$/).withMessage('the join code must be six digits');

function positiveIdentifier(value) {
  const validType = typeof value === 'number'
    || (typeof value === 'string' && /^[1-9][0-9]*$/.test(value));
  return validType && Number.isSafeInteger(Number(value)) && Number(value) > 0;
}

const createRules = [
  body('question_set_id')
    .exists().withMessage('question_set_id is required')
    .bail()
    .isInt({ min: 1 }).withMessage('question_set_id must be a positive whole number')
    .toInt(),
];

const statusRules = [
  codeParam,
  body('status').optional().isIn(['RUNNING', 'CLOSED']).withMessage('status must be RUNNING or CLOSED'),
  body('current_position').optional().isInt({ min: 1 }).withMessage('current_position must be a positive whole number').toInt(),
  body('status').custom((_, { req }) => {
    const keys = Object.keys(req.body || {});
    if (!keys.length || keys.some((key) => !['status', 'current_position'].includes(key))) return false;
    if (req.body.status === undefined && req.body.current_position === undefined) return false;
    return true;
  }).withMessage('provide status and/or current_position, with no other fields'),
];

const answerRules = [
  codeParam,
  body('question_id').custom((value, { req }) => {
    const keys = Object.keys(req.body || {});
    return keys.length === 2
      && keys.every((key) => ['question_id', 'choice_id'].includes(key))
      && positiveIdentifier(value);
  }).withMessage('question_id and choice_id are the only accepted fields, and question_id must be positive')
    .toInt(),
  body('choice_id').custom((value, { req }) => (
    Object.prototype.hasOwnProperty.call(req.body || {}, 'choice_id')
      && (value === null || positiveIdentifier(value))
  )).withMessage('choice_id must be a positive whole number or null')
    .customSanitizer((value) => value === null ? null : Number(value)),
];

const chestRules = [
  codeParam,
  body('chest_index').custom((value, { req }) => (
    Object.keys(req.body || {}).length === 1
      && Object.prototype.hasOwnProperty.call(req.body, 'chest_index')
      && (typeof value === 'number' || (typeof value === 'string' && /^\d+$/.test(value)))
      && Number.isInteger(Number(value))
      && Number(value) >= 0
      && Number(value) <= 2
  )).withMessage('chest_index must be 0, 1, or 2')
    .toInt(),
];

const leaderboardRules = [
  codeParam,
  query('limit').optional().isInt({ min: 1, max: 100 }).withMessage('limit must be from 1 to 100').toInt(),
];

const joinRules = [
  codeParam,
  body('nickname')
    .exists().withMessage('nickname is required')
    .bail()
    .isString().withMessage('nickname must be text')
    .bail()
    .trim()
    .isLength({ min: 2, max: 24 }).withMessage('nickname must be 2 to 24 characters long'),
];

module.exports = {
  codeParam,
  createRules,
  statusRules,
  answerRules,
  chestRules,
  leaderboardRules,
  joinRules,
};