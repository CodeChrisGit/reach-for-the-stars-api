const { Op } = require('sequelize');
const { QuestionSet, Question, Choice, GameSession } = require('../models');
const { toOffset } = require('../utils/paginate');

const questionIncludes = [{
  model: Question,
  as: 'questions',
  include: [{ model: Choice, as: 'choices' }],
}];

function findAndCountAll({ user, page, limit, sort, order, q }) {
  const where = user.role === 'ADMIN' ? {} : { host_id: user.user_id };
  if (q) where.title = { [Op.iLike]: `%${q}%` };

  return QuestionSet.findAndCountAll({
    where,
    order: [[sort || 'id', (order || 'asc').toUpperCase()]],
    ...toOffset({ page, limit }),
  });
}

function findById(id, { includeQuestions = false, transaction, lock } = {}) {
  const options = { transaction, lock };
  if (includeQuestions) {
    options.include = questionIncludes;
    options.order = [
      [{ model: Question, as: 'questions' }, 'position', 'ASC'],
      [{ model: Question, as: 'questions' }, { model: Choice, as: 'choices' }, 'choice_index', 'ASC'],
    ];
  }
  return QuestionSet.findByPk(id, options);
}

function isUsedByGame(questionSetId, transaction) {
  return GameSession.findOne({
    where: { question_set_id: questionSetId },
    attributes: ['id'],
    transaction,
  });
}

function create(data) {
  return QuestionSet.create(data);
}

function update(questionSet, changes, transaction) {
  return questionSet.update(changes, { transaction });
}

function remove(questionSet, transaction) {
  return questionSet.destroy({ transaction });
}

module.exports = { findAndCountAll, findById, isUsedByGame, create, update, remove };