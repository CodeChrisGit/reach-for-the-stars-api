const { sequelize } = require('../models');
const gameplayRepository = require('../repositories/gameplay.repository');
const { badRequest, conflict, forbidden, notFound } = require('../errors/app-error');
const pointsFor = require('../utils/points-for');
const { constraintOf } = require('../errors/db-errors');
const { randomInt } = require('crypto');

const REWARDS = ['DOUBLE_STAR', 'PROTECTION_CARD', 'EMPTY'];

function shuffledRewards() {
  const rewards = [...REWARDS];
  for (let index = rewards.length - 1; index > 0; index -= 1) {
    const swapIndex = randomInt(index + 1);
    [rewards[index], rewards[swapIndex]] = [rewards[swapIndex], rewards[index]];
  }
  return rewards;
}

function toPublicQuestion(question) {
  return {
    question_id: question.id,
    position: question.position,
    text: question.text,
    type: question.type,
    time_limit_sec: question.time_limit_sec,
    choices: question.choices
      .sort((a, b) => a.choice_index - b.choice_index)
      .map(({ id, text }) => ({ choice_id: id, text })),
  };
}

function elapsedMilliseconds(startedAt, now) {
  return Math.max(0, now.getTime() - new Date(startedAt).getTime());
}

function sessionExpired(session, now) {
  return session.ends_at && now.getTime() >= new Date(session.ends_at).getTime();
}

async function endSession(session, now, transaction) {
  await session.update({ status: 'ENDED', ended_at: now }, { transaction });
}

async function checkRunningSession(session, now, transaction) {
  if (session.status !== 'ACTIVE') return false;
  if (!sessionExpired(session, now)) return true;
  await endSession(session, now, transaction);
  return false;
}

async function requireSession(code, transaction) {
  const session = await gameplayRepository.findSessionForUpdate(code, transaction);
  if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
  return session;
}

async function requirePlayer(session, userId, transaction) {
  const player = await gameplayRepository.findPlayerForUpdate(session.id, userId, transaction);
  if (!player) throw forbidden('You do not have a seat in this game.');
  return player;
}

async function getPlayerQuestion(session, player, now, transaction) {
  const totalQuestions = await gameplayRepository.countQuestions(session.question_set_id, transaction);
  if (player.current_position < 1 || player.current_position > totalQuestions) {
    await player.update({
      current_question_id: null,
      question_started_at: null,
      finished_at: player.finished_at || now,
    }, { transaction });
    return null;
  }

  const question = await gameplayRepository.findQuestionByPosition(
    session.question_set_id,
    player.current_position,
    transaction
  );
  if (!question) {
    await player.update({
      current_question_id: null,
      question_started_at: null,
      finished_at: player.finished_at || now,
    }, { transaction });
    return null;
  }

  const startedAt = player.question_started_at || now;
  await player.update({
    current_question_id: question.id,
    question_started_at: startedAt,
    question_served_at: startedAt,
  }, { transaction });
  return question;
}

async function evaluateAnswer({ player, question, choiceId, elapsedMs, now, totalQuestions, transaction }) {
  const timedOut = choiceId === null || elapsedMs > question.time_limit_sec * 1000;
  const choice = choiceId === null
    ? null
    : await gameplayRepository.findChoice(question.id, choiceId, transaction);
  if (choiceId !== null && !choice) throw badRequest('CHOICE_NOT_IN_QUESTION', 'The selected choice does not belong to this question.');

  const isCorrect = !timedOut && choice.is_correct;
  const points = pointsFor(question, isCorrect, elapsedMs);
  const protectionUsed = !isCorrect && player.protection_ready;
  const doubleStarUsed = isCorrect && player.double_star_ready;
  const starsEarned = points * (doubleStarUsed ? 2 : 1);
  const starPenalty = !isCorrect && !protectionUsed && player.stars > 0 ? 1 : 0;
  const nextStreak = isCorrect
    ? player.current_streak + 1
    : protectionUsed ? player.current_streak : 0;
  const nextPosition = player.current_position + 1;
  const pendingChest = isCorrect && nextStreak % 5 === 0;
  const nextQuestionStartedAt = pendingChest || nextPosition > totalQuestions ? null : now;

  const answer = await gameplayRepository.createAnswer({
    player_id: player.id,
    question_id: question.id,
    choice_id: choiceId,
    is_correct: isCorrect,
    answer_time_ms: Math.min(elapsedMs, 2147483647),
    stars_earned: starsEarned,
    streak_after: nextStreak,
    double_star_used: doubleStarUsed,
    protection_used: protectionUsed,
    created_at: now,
  }, transaction);

  const playerChanges = {
    stars: Math.max(0, player.stars + starsEarned - starPenalty),
    current_streak: nextStreak,
    best_streak: Math.max(player.best_streak, nextStreak),
    correct_count: player.correct_count + (isCorrect ? 1 : 0),
    answer_count: player.answer_count + 1,
    total_answer_ms: Number(player.total_answer_ms) + (isCorrect ? elapsedMs : 0),
    double_star_ready: doubleStarUsed ? false : player.double_star_ready,
    protection_ready: protectionUsed ? false : player.protection_ready,
    current_position: nextPosition,
    current_question_id: null,
    question_started_at: nextQuestionStartedAt,
    question_served_at: nextQuestionStartedAt,
    pending_chest: pendingChest,
    finished_at: nextPosition > totalQuestions ? now : null,
  };

  await player.update(playerChanges, { transaction });
  if (pendingChest) {
    await gameplayRepository.createChestOffer(answer.id, player.id, shuffledRewards(), transaction);
  }

  return {
    answer,
    pendingChest,
    nextPosition,
    isCorrect,
    timedOut,
    starsEarned,
    starPenalty,
    stars: playerChanges.stars,
  };
}

async function getQuestion(code, userId) {
  const outcome = await sequelize.transaction(async (transaction) => {
    const session = await requireSession(code, transaction);
    const now = new Date();
    if (!(await checkRunningSession(session, now, transaction))) return { ended: true };

    const player = await requirePlayer(session, userId, transaction);
    if (player.pending_chest) throw conflict('CHEST_PENDING', 'Open your Mystery Chest before answering another question.');

    let question = await getPlayerQuestion(session, player, now, transaction);
    if (!question) return { complete: true };

    let timedOut = false;
    if (player.question_started_at
      && elapsedMilliseconds(player.question_started_at, now) > question.time_limit_sec * 1000) {
      timedOut = true;
      const totalQuestions = await gameplayRepository.countQuestions(session.question_set_id, transaction);
      await evaluateAnswer({
        player,
        question,
        choiceId: null,
        elapsedMs: elapsedMilliseconds(player.question_started_at, now),
        now,
        totalQuestions,
        transaction,
      });
      const refreshedPlayer = await gameplayRepository.findPlayerForUpdate(session.id, userId, transaction);
      question = await getPlayerQuestion(session, refreshedPlayer, now, transaction);
      if (!question) return { complete: true, timedOut: true };
    }

    return { question: toPublicQuestion(question), timedOut };
  });

  if (outcome.ended) throw conflict('SESSION_ENDED', 'The game is not running.');
  if (outcome.complete) throw conflict('NO_MORE_QUESTIONS', 'There are no more questions for this player.');
  return { ...outcome.question, timed_out: outcome.timedOut };
}

async function submitAnswer(code, userId, questionId, choiceId) {
  let outcome;
  try {
    outcome = await sequelize.transaction(async (transaction) => {
      const session = await requireSession(code, transaction);
      const now = new Date();
      if (!(await checkRunningSession(session, now, transaction))) return { ended: true };

      const player = await requirePlayer(session, userId, transaction);
      if (player.pending_chest) throw conflict('CHEST_PENDING', 'Open your Mystery Chest before answering another question.');

      const question = await gameplayRepository.findQuestionByPosition(
        session.question_set_id,
        player.current_position,
        transaction
      );
      if (!question || question.id !== questionId) {
        if (await gameplayRepository.findAnswer(player.id, questionId, transaction)) {
          throw conflict('ANSWER_ALREADY_SUBMITTED', 'An answer has already been submitted for this question.');
        }
        throw conflict('NOT_CURRENT_QUESTION', 'The submitted question is not the player’s current question.');
      }

      if (choiceId !== null) {
        const choice = await gameplayRepository.findChoice(question.id, choiceId, transaction);
        if (!choice) throw badRequest('CHOICE_NOT_IN_QUESTION', 'The selected choice does not belong to this question.');
      }

      if (await gameplayRepository.findAnswer(player.id, question.id, transaction)) {
        throw conflict('ANSWER_ALREADY_SUBMITTED', 'An answer has already been submitted for this question.');
      }

      const startedAt = player.question_started_at || now;
      const elapsedMs = elapsedMilliseconds(startedAt, now);
      if (choiceId === null && elapsedMs <= question.time_limit_sec * 1000) {
        throw badRequest('QUESTION_NOT_TIMED_OUT', 'A null choice is only valid after the question timer expires.');
      }
      const totalQuestions = await gameplayRepository.countQuestions(session.question_set_id, transaction);
      const result = await evaluateAnswer({
        player,
        question,
        choiceId,
        elapsedMs,
        now,
        totalQuestions,
        transaction,
      });

      let nextQuestion = null;
      if (!result.pendingChest && result.nextPosition <= totalQuestions) {
        const updatedPlayer = await gameplayRepository.findPlayerForUpdate(session.id, userId, transaction);
        nextQuestion = await getPlayerQuestion(session, updatedPlayer, now, transaction);
      }

      return {
        answer: {
          question_id: question.id,
          choice_id: choiceId,
          is_correct: result.isCorrect,
          timed_out: result.timedOut,
          elapsed_ms: elapsedMs,
          stars_earned: result.starsEarned,
          stars_lost: result.starPenalty,
          stars: result.stars,
          streak: result.answer.streak_after,
          pending_chest: result.pendingChest,
        },
        next_question: nextQuestion ? toPublicQuestion(nextQuestion) : null,
      };
    });
  } catch (error) {
    if (constraintOf(error) === 'uq_one_answer_per_question') {
      throw conflict('ANSWER_ALREADY_SUBMITTED', 'An answer has already been submitted for this question.');
    }
    throw error;
  }

  if (outcome.ended) throw conflict('SESSION_ENDED', 'The game is not running.');
  return outcome;
}

async function openChest(code, userId, chestIndex) {
  const outcome = await sequelize.transaction(async (transaction) => {
    const session = await requireSession(code, transaction);
    const now = new Date();
    if (!(await checkRunningSession(session, now, transaction))) return { ended: true };

    const player = await requirePlayer(session, userId, transaction);
    const offer = await gameplayRepository.findPendingChest(player.id, transaction);
    if (!player.pending_chest || !offer) {
      throw conflict('NO_PENDING_CHEST', 'This player has no Mystery Chest to open.');
    }

    const pickedSlot = chestIndex + 1;
    const selectedReward = await gameplayRepository.findChestReward(offer.id, pickedSlot, transaction);
    if (!selectedReward) throw badRequest('INVALID_CHEST_INDEX', 'Choose a chest index from 0 to 2.');

    await offer.update({ status: 'OPENED', picked_slot: pickedSlot, opened_at: now }, { transaction });
    const totalQuestions = await gameplayRepository.countQuestions(session.question_set_id, transaction);
    const hasNextQuestion = player.current_position <= totalQuestions;
    const playerChanges = {
      pending_chest: false,
      question_started_at: hasNextQuestion ? now : null,
      question_served_at: hasNextQuestion ? now : null,
    };

    if (selectedReward.reward_type === 'DOUBLE_STAR') {
      playerChanges.double_star_ready = true;
      playerChanges.protection_ready = false;
    } else if (selectedReward.reward_type === 'PROTECTION_CARD') {
      playerChanges.double_star_ready = false;
      playerChanges.protection_ready = true;
    }

    if (!hasNextQuestion) {
      playerChanges.finished_at = player.finished_at || now;
    }
    await player.update(playerChanges, { transaction });

    let nextQuestion = null;
    if (hasNextQuestion) {
      const updatedPlayer = await gameplayRepository.findPlayerForUpdate(session.id, userId, transaction);
      nextQuestion = await getPlayerQuestion(session, updatedPlayer, now, transaction);
    }

    return {
      reward: selectedReward.reward_type,
      buff: selectedReward.reward_type === 'EMPTY' ? null : selectedReward.reward_type,
      next_question: nextQuestion ? toPublicQuestion(nextQuestion) : null,
    };
  });

  if (outcome.ended) throw conflict('SESSION_ENDED', 'The game is not running.');
  return outcome;
}

function comparePlayers(a, b) {
  if (a.stars !== b.stars) return b.stars - a.stars;
  if (a.correct_count !== b.correct_count) return b.correct_count - a.correct_count;
  if (!a.correct_count || !b.correct_count) return a.correct_count ? -1 : b.correct_count ? 1 : 0;
  const left = Number(a.total_answer_ms) * b.correct_count;
  const right = Number(b.total_answer_ms) * a.correct_count;
  return left - right;
}

function tied(a, b) {
  return comparePlayers(a, b) === 0;
}

async function leaderboard(code, limit = 10) {
  const outcome = await sequelize.transaction(async (transaction) => {
    const session = await gameplayRepository.findSessionForUpdate(code, transaction);
    if (!session) throw notFound('SESSION_NOT_FOUND', `No game session has the code ${code}.`);
    const now = new Date();
    if (session.status === 'ACTIVE' && sessionExpired(session, now)) {
      await endSession(session, now, transaction);
    }
    return {
      session,
      totalQuestions: await gameplayRepository.countQuestions(session.question_set_id, transaction),
      players: await gameplayRepository.listPlayers(session.id, transaction),
    };
  });

  const sorted = outcome.players.map((player) => ({
    ...player.get({ plain: true }),
    stars: Number(player.stars),
    correct_count: Number(player.correct_count),
    answer_count: Number(player.answer_count),
    total_answer_ms: Number(player.total_answer_ms),
  })).sort(comparePlayers);
  let rank = 0;
  const players = sorted.map((player, index) => {
    if (index === 0 || !tied(player, sorted[index - 1])) rank = index + 1;
    const questionCount = Number(player.answer_count);
    return {
      rank,
      player_id: player.id,
      nickname: player.nickname,
      stars: player.stars,
      correct_answers: player.correct_count,
      answered_questions: player.answer_count,
      average_answer_time_ms: player.correct_count
        ? player.total_answer_ms / player.correct_count
        : null,
      current_streak: player.current_streak,
      completed: Boolean(player.finished_at)
        || (outcome.totalQuestions > 0 && questionCount >= outcome.totalQuestions),
    };
  });

  return {
    code: outcome.session.join_code,
    status: outcome.session.status === 'ACTIVE' ? 'RUNNING' : outcome.session.status === 'ENDED' ? 'CLOSED' : 'LOBBY',
    players: players.slice(0, limit),
  };
}

module.exports = { getQuestion, submitAnswer, openChest, leaderboard };
