const { Router } = require('express');
const questionController = require('../controllers/question.controller');
const questionSetRules = require('../validators/question-set.validator');
const rules = require('../validators/question.validator');
const { pageRules, sortRules, searchRules } = require('../validators/list.validator');
const validate = require('../middlewares/validate');

const router = Router({ mergeParams: true });

router.get(
  '/',
  questionSetRules.idParam,
  ...pageRules,
  ...sortRules(['id', 'position']),
  ...searchRules,
  validate,
  questionController.list
);
router.post('/', questionSetRules.idParam, rules.createRules, validate, questionController.create);
router.patch('/:questionId', questionSetRules.idParam, rules.updateRules, validate, questionController.update);
router.delete('/:questionId', questionSetRules.idParam, rules.questionIdParam, validate, questionController.remove);

module.exports = router;
