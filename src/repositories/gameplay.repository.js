const {
  Answer,
  ChestOffer,
  ChestSlot,
  Choice,
  GameSession,
  Player,
  Question,
} = require('../models');

function findSessionForUpdate(code, transaction) {
  return GameSession.findOne({
    where: { join_code: code },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function findPlayerForUpdate(sessionId, userId, transaction) {
  return Player.findOne({
    where: { session_id: sessionId, user_id: userId },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function findQuestionByPosition(questionSetId, position, transaction) {
  return Question.findOne({
    where: { question_set_id: questionSetId },
    include: [{ model: Choice, as: 'choices' }],
    limit: 1,
    offset: Math.max(0, position - 1),
    order: [
      ['position', 'ASC'],
      [{ model: Choice, as: 'choices' }, 'choice_index', 'ASC'],
    ],
    transaction,
  });
}

function countQuestions(questionSetId, transaction) {
  return Question.count({ where: { question_set_id: questionSetId }, transaction });
}

function findChoice(questionId, choiceId, transaction) {
  return Choice.findOne({
    where: { id: choiceId, question_id: questionId },
    transaction,
  });
}

function findAnswer(playerId, questionId, transaction) {
  return Answer.findOne({
    where: { player_id: playerId, question_id: questionId },
    transaction,
  });
}

function createAnswer(data, transaction) {
  return Answer.create(data, { transaction });
}

async function createChestOffer(answerId, playerId, rewards, transaction) {
  const offer = await ChestOffer.create({ answer_id: answerId, player_id: playerId }, { transaction });
  await ChestSlot.bulkCreate(
    rewards.map((reward, index) => ({
      chest_offer_id: offer.id,
      slot_number: index + 1,
      reward_type: reward,
    })),
    { transaction }
  );
  return offer;
}

function findPendingChest(playerId, transaction) {
  return ChestOffer.findOne({
    where: { player_id: playerId, status: 'PENDING' },
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
}

function findChestReward(offerId, slotNumber, transaction) {
  return ChestSlot.findOne({
    where: { chest_offer_id: offerId, slot_number: slotNumber },
    transaction,
  });
}

function listPlayers(sessionId, transaction) {
  return Player.findAll({
    where: { session_id: sessionId },
    attributes: [
      'id',
      'nickname',
      'stars',
      'current_streak',
      'correct_count',
      'answer_count',
      'total_answer_ms',
      'current_position',
      'finished_at',
    ],
    transaction,
  });
}

module.exports = {
  findSessionForUpdate,
  findPlayerForUpdate,
  findQuestionByPosition,
  countQuestions,
  findChoice,
  findAnswer,
  createAnswer,
  createChestOffer,
  findPendingChest,
  findChestReward,
  listPlayers,
};
