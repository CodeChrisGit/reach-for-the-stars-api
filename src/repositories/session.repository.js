const { GameSession } = require('../models');

function findByCode(code) {
  return GameSession.findOne({ where: { join_code: code } });
}

function create(data, transaction) {
  return GameSession.create(data, { transaction });
}

function update(session, changes) {
  return session.update(changes);
}

module.exports = { findByCode, create, update };