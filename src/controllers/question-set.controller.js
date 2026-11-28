const { matchedData } = require('express-validator');
const questionSetService = require('../services/question-set.service');
const { envelope } = require('../utils/paginate');
const fs = require('fs');
const path = require('path');

function toJson(questionSet) {
  return {
    id: questionSet.id,
    title: questionSet.title,
    description: questionSet.description,
    subject: questionSet.subject,
    grade_level: questionSet.grade_level,
    picture: questionSet.picture,
    host_id: questionSet.host_id,
    created_at: questionSet.created_at,
  };
}

async function list(req, res) {
  const options = matchedData(req, { locations: ['query'] });
  const page = options.page || 1;
  const limit = options.limit || 10;
  const { rows, count } = await questionSetService.list({ ...options, page, limit, user: req.user });
  res.status(200).json(envelope(rows.map(toJson), count, { page, limit }));
}

async function get(req, res) {
  const { id, include } = matchedData(req, { locations: ['params', 'query'] });
  const questionSet = await questionSetService.get(id, req.user, { includeQuestions: include === 'questions' });
  const response = toJson(questionSet);
  if (include === 'questions') {
    response.questions = questionSet.questions.map((question) => ({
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
    }));
  }
  res.status(200).json(response);
}

async function create(req, res) {
  const data = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.create(data, req.user);
  res.status(201).json(toJson(questionSet));
}

async function update(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const changes = matchedData(req, { locations: ['body'] });
  const questionSet = await questionSetService.update(id, changes, req.user);
  res.status(200).json(toJson(questionSet));
}

async function remove(req, res) {
  const { id } = matchedData(req);
  await questionSetService.remove(id, req.user);
  res.status(204).end();
}

async function uploadCover(req, res) {
  const { id } = matchedData(req, { locations: ['params'] });
  const picture = `/uploads/covers/${path.basename(req.file.filename)}`;
  let questionSet;
  try {
    questionSet = await questionSetService.uploadPicture(id, picture, req.user);
  } catch (error) {
    await fs.promises.unlink(req.file.path);
    throw error;
  }
  res.status(200).json(toJson(questionSet));
}

module.exports = { list, get, create, update, remove, uploadCover };