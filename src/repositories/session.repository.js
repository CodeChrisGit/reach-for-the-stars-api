const { GameSession } = require('../models');
const { Op } = require('sequelize');
const { Player, Question } = require('../models');

function findByCode(code) {
  return GameSession.findOne({ where: { join_code: code } });
}

function findByCodeForUpdate(code, transaction) {
  return GameSession.findOne({
    where: { join_code: code },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function create(data, transaction) {
  return GameSession.create(data, { transaction });
}

function update(session, changes, transaction) {
  return session.update(changes, { transaction });
}

function countQuestions(questionSetId, transaction) {
  return Question.count({ where: { question_set_id: questionSetId }, transaction });
}

function startPlayers(sessionId, startedAt, transaction) {
  return Player.update({
    current_position: 1,
    current_question_id: null,
    question_started_at: startedAt,
    question_served_at: startedAt,
    pending_chest: false,
    finished_at: null,
  }, {
    where: { session_id: sessionId },
    transaction,
  });
}

function endExpiredSessions(now) {
  return GameSession.update({
    status: 'ENDED',
    ended_at: now,
  }, {
    where: {
      status: 'ACTIVE',
      ends_at: { [Op.lte]: now },
    },
  });
}

module.exports = {
  findByCode,
  findByCodeForUpdate,
  create,
  update,
  countQuestions,
  startPlayers,
  endExpiredSessions,
};