const { sequelize } = require('../models');
const questionSetService = require('./question-set.service');
const questionRepository = require('../repositories/question.repository');
const { notFound } = require('../errors/app-error');

async function create(questionSetId, data, user) {
  return sequelize.transaction(async (transaction) => {
    await questionSetService.getMutable(questionSetId, user, transaction);
    const lastPosition = await questionRepository.nextPosition(questionSetId, transaction);
    return questionRepository.create({
      question_set_id: questionSetId,
      position: (lastPosition || 0) + 1,
      text: data.text,
      type: data.type || 'multiple_choice',
      time_limit_sec: data.time_limit_sec || 30,
    }, data.choices, transaction);
  });
}

async function get(questionSetId, questionId, user) {
  await questionSetService.get(questionSetId, user);
  const question = await questionRepository.findById(questionSetId, questionId);
  if (!question) throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this question set.`);
  return question;
}

async function update(questionSetId, questionId, changes, user) {
  return sequelize.transaction(async (transaction) => {
    await questionSetService.getMutable(questionSetId, user, transaction);
    const question = await questionRepository.findById(questionSetId, questionId, transaction);
    if (!question) throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this question set.`);
    const { choices, ...fields } = changes;
    return questionRepository.update(question, fields, choices, transaction);
  });
}

async function remove(questionSetId, questionId, user) {
  return sequelize.transaction(async (transaction) => {
    await questionSetService.getMutable(questionSetId, user, transaction);
    const question = await questionRepository.findById(questionSetId, questionId, transaction);
    if (!question) throw notFound('QUESTION_NOT_FOUND', `No question has the id ${questionId} in this question set.`);
    await questionRepository.remove(question, transaction);
  });
}

module.exports = { create, get, update, remove };
