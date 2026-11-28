const { Op } = require('sequelize');
const { Question, Choice } = require('../models');
const { toOffset } = require('../utils/paginate');

const withChoices = [{ model: Choice, as: 'choices' }];

function nextPosition(questionSetId, transaction) {
  return Question.max('position', {
    where: { question_set_id: questionSetId },
    transaction,
  });
}

function findById(questionSetId, questionId, transaction) {
  return Question.findOne({
    where: { id: questionId, question_set_id: questionSetId },
    include: withChoices,
    order: [[{ model: Choice, as: 'choices' }, 'choice_index', 'ASC']],
    transaction,
  });
}

function findAndCountAll({ questionSetId, page, limit, sort, order, q }) {
  const where = { question_set_id: questionSetId };
  if (q) where.text = { [Op.iLike]: `%${q}%` };

  return Question.findAndCountAll({
    where,
    include: withChoices,
    order: [
      [sort || 'position', (order || 'asc').toUpperCase()],
      [{ model: Choice, as: 'choices' }, 'choice_index', 'ASC'],
    ],
    distinct: true,
    ...toOffset({ page, limit }),
  });
}

async function create(data, choices, transaction) {
  const question = await Question.create(data, { transaction });
  await Choice.bulkCreate(
    choices.map((choice, choice_index) => ({ ...choice, question_id: question.id, choice_index })),
    { transaction }
  );
  return findById(question.question_set_id, question.id, transaction);
}

async function update(question, changes, choices, transaction) {
  await question.update(changes, { transaction });
  if (choices) {
    await Choice.destroy({ where: { question_id: question.id }, transaction });
    await Choice.bulkCreate(
      choices.map((choice, choice_index) => ({ ...choice, question_id: question.id, choice_index })),
      { transaction }
    );
  }
  return findById(question.question_set_id, question.id, transaction);
}

function remove(question, transaction) {
  return question.destroy({ transaction });
}

module.exports = { nextPosition, findById, findAndCountAll, create, update, remove };
