const playerRepository = require('../repositories/player.repository');
const sessionRepository = require('../repositories/session.repository');
const sessionService = require('./session.service');
const { sequelize } = require('../models');
const gameInfo = require('../config/game-info');
const { conflict, notFound } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

async function list(code) {
  const session = await sessionService.findOrFail(code);
  return playerRepository.listBySession(session.id);
}

async function join(code, nickname, user) {
  try {
    return await sequelize.transaction(async (transaction) => {
      const session = await sessionRepository.findByCodeForUpdate(code, transaction);
      if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);

      const seat = await playerRepository.findSeat(session.id, user.user_id, transaction);
      if (seat) return { session, player: seat, created: false };

      if (session.status === 'ENDED') throw conflict('SESSION_ENDED', 'This game has ended.');
      if (session.status !== 'WAITING') {
        throw conflict('SESSION_NOT_JOINABLE', 'This game has already started.');
      }

      const seatsTaken = await playerRepository.countBySession(session.id, transaction);
      if (seatsTaken >= gameInfo.max_players) {
        throw conflict('SESSION_FULL', 'This game is full.');
      }

      const player = await playerRepository.create({
        session_id: session.id,
        user_id: user.user_id,
        nickname,
      }, transaction);
      return { session, player, created: true };
    });
  } catch (error) {
    if (constraintOf(error) === 'uq_one_seat') {
      const session = await sessionService.findOrFail(code);
      const existing = await playerRepository.findSeat(session.id, user.user_id);
      return { session, player: existing, created: false };
    }
    throw error;
  }
}

module.exports = { list, join };