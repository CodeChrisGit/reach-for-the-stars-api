const { Router } = require('express');
const controller = require('../controllers/question-set.controller');
const rules = require('../validators/question-set.validator');
const validate = require('../middlewares/validate');
const requireUser = require('../middlewares/require-user');
const uploadCover = require('../middlewares/upload-cover');
const questionRoutes = require('./question.routes');
const { pageRules, sortRules, searchRules } = require('../validators/list.validator');

const router = Router();

router.use(requireUser('HOST', 'ADMIN'));

router.get(
  '/',
  ...pageRules,
  ...sortRules(['id', 'title', 'subject', 'grade_level', 'created_at']),
  ...searchRules,
  validate,
  controller.list
);
router.post('/', rules.createRules, validate, controller.create);
router.use('/:id/questions', questionRoutes);
router.put('/:id/cover', rules.idParam, validate, uploadCover, controller.uploadCover);
router.get('/:id', rules.idParam, ...rules.includeRules, validate, controller.get);
router.patch('/:id', rules.updateRules, validate, controller.update);
router.delete('/:id', rules.idParam, validate, controller.remove);

module.exports = router;