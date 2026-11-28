const { Player } = require('../models');

function findSeat(sessionId, userId, transaction) {
  return Player.findOne({ where: { session_id: sessionId, user_id: userId }, transaction });
}

function countBySession(sessionId, transaction) {
  return Player.count({ where: { session_id: sessionId }, transaction });
}

function listBySession(sessionId) {
  return Player.findAll({
    attributes: ['nickname', 'stars'],
    where: { session_id: sessionId },
    order: [['stars', 'DESC'], ['nickname', 'ASC']],
  });
}

function create(data, transaction) {
  return Player.create(data, { transaction });
}

module.exports = { findSeat, countBySession, listBySession, create };