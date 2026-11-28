const sessionRepository = require('../repositories/session.repository');
const questionSetRepository = require('../repositories/question-set.repository');
const { sequelize } = require('../models');
const { notFound, forbidden, conflict, badRequest } = require('../errors/app-error');
const { constraintOf } = require('../errors/db-errors');

async function findOrFail(code) {
  const session = await sessionRepository.findByCode(code);
  if (!session) {
    throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
  }
  return session;
}

function randomCode() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function create(questionSetId, user) {
  for (let attempt = 1; attempt <= 5; attempt += 1) {
    try {
      return await sequelize.transaction(async (transaction) => {
        const questionSet = await questionSetRepository.findById(questionSetId, {
          transaction,
          lock: transaction.LOCK.UPDATE,
        });
        if (!questionSet) {
          throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${questionSetId}.`);
        }

        const mayUse = questionSet.host_id === user.user_id || questionSet.is_public || user.role === 'ADMIN';
        if (!mayUse) throw forbidden('This question set belongs to another host.');

        return sessionRepository.create({
          question_set_id: questionSet.id,
          host_id: user.user_id,
          join_code: randomCode(),
          status: 'WAITING',
          duration_sec: 300,
        }, transaction);
      });
    } catch (error) {
      if (constraintOf(error) !== 'game_sessions_join_code_key') throw error;
    }
  }
  throw new Error('Could not find a free join code after 5 attempts.');
}

const NEXT_STATUS = {
  WAITING: ['ACTIVE', 'ENDED'],
  ACTIVE: ['ENDED'],
  ENDED: [],
};

const API_STATUS = {
  WAITING: 'LOBBY',
  ACTIVE: 'RUNNING',
  ENDED: 'CLOSED',
};

async function changeStatus(code, changes, user) {
  return sequelize.transaction(async (transaction) => {
    const session = await sessionRepository.findByCodeForUpdate(code, transaction);
    if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
    if (session.host_id !== user.user_id && user.role !== 'ADMIN') {
      throw forbidden('This game belongs to another host.');
    }

    if (changes.status && changes.current_position !== undefined) {
      throw badRequest('INVALID_SESSION_PATCH', 'Change status and current_position in separate requests.');
    }

    if (changes.status) {
      const nextStatus = changes.status === 'RUNNING' ? 'ACTIVE' : 'ENDED';
      if (!NEXT_STATUS[session.status].includes(nextStatus)) {
        throw conflict('INVALID_STATUS_CHANGE', `A ${API_STATUS[session.status] || session.status} game cannot become ${changes.status}.`);
      }

      const now = new Date();
      if (nextStatus === 'ACTIVE') {
        const totalQuestions = await sessionRepository.countQuestions(session.question_set_id, transaction);
        if (!totalQuestions) throw conflict('NO_QUESTIONS', 'Add at least one question before starting the game.');
        const endsAt = new Date(now.getTime() + session.duration_sec * 1000);
        await sessionRepository.update(session, {
          status: nextStatus,
          started_at: now,
          ends_at: endsAt,
          current_position: 1,
          question_started_at: now,
        }, transaction);
        await sessionRepository.startPlayers(session.id, now, transaction);
        return session;
      }

      await sessionRepository.update(session, {
        status: nextStatus,
        ended_at: now,
      }, transaction);
      return session;
    }

    if (changes.current_position !== undefined) {
      if (session.status !== 'ACTIVE') {
        throw conflict('INVALID_STATUS_CHANGE', 'Questions can only be advanced while the game is running.');
      }
      const totalQuestions = await sessionRepository.countQuestions(session.question_set_id, transaction);
      if (changes.current_position > totalQuestions) {
        throw conflict('NO_MORE_QUESTIONS', 'There are no more questions in this game.');
      }
      if (changes.current_position !== session.current_position + 1) {
        throw conflict('NOT_NEXT_QUESTION', 'Only the next question can be selected.');
      }
      await sessionRepository.update(session, {
        current_position: changes.current_position,
        question_started_at: new Date(),
      }, transaction);
    }
    return session;
  });
}

function toApiStatus(status) {
  return API_STATUS[status] || status;
}

module.exports = { findOrFail, create, changeStatus, toApiStatus };