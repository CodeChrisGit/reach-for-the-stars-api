const { matchedData } = require('express-validator');
const questionService = require('../services/question.service');
const questionSetService = require('../services/question-set.service');
const questionRepository = require('../repositories/question.repository');
const { envelope } = require('../utils/paginate');

function toJson(question) {
  return {
    id: question.id,
    question_set_id: question.question_set_id,
    position: question.position,
    text: question.text,
    type: question.type,
    time_limit_sec: question.time_limit_sec,
    choices: question.choices.map((choice) => ({
      id: choice.id,
      choice_index: choice.choice_index,
      text: choice.text,
      is_correct: choice.is_correct,
    })),
  };
}

async function list(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const options = matchedData(req, { locations: ['query'] });
  const page = options.page || 1;
  const limit = options.limit || 10;
  const questionSet = await questionSetService.get(id, req.user);
  const { rows, count } = await questionRepository.findAndCountAll({
    ...options,
    questionSetId: questionSet.id,
    page,
    limit,
  });
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}

async function create(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const data = matchedData(req, { locations: ['body'] });
  const question = await questionService.create(id, data, req.user);
  res.status(201).json(toJson(question));
}

async function update(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const question = await questionService.update(id, questionId, changes, req.user);
  res.status(200).json(toJson(question));
}

async function remove(req, res) {
  const { id, questionId } = matchedData(req, { locations: ['params'] });
  await questionService.remove(id, questionId, req.user);
  res.status(204).end();
}

module.exports = { list, create, update, remove };
