const { matchedData } = require('express-validator');
const gameplayService = require('../services/gameplay.service');

async function getQuestion(req, res) {
  const { code } = matchedData(req, { locations: ['params'] });
  const question = await gameplayService.getQuestion(code, req.user.user_id);
  res.status(200).json(question);
}

async function submitAnswer(req, res) {
  const { code, question_id: questionId, choice_id: choiceId } = matchedData(req, {
    locations: ['params', 'body'],
  });
  const result = await gameplayService.submitAnswer(code, req.user.user_id, questionId, choiceId);
  res.status(200).json(result);
}

async function openChest(req, res) {
  const { code, chest_index: chestIndex } = matchedData(req, {
    locations: ['params', 'body'],
  });
  const result = await gameplayService.openChest(code, req.user.user_id, chestIndex);
  res.status(200).json(result);
}

async function leaderboard(req, res) {
  const { code, limit } = matchedData(req, {
    locations: ['params', 'query'],
  });
  const result = await gameplayService.leaderboard(code, limit || 10);
  res.status(200).json(result);
}

module.exports = { getQuestion, submitAnswer, openChest, leaderboard };
