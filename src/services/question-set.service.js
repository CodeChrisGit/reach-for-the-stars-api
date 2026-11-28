const questionSetRepository = require('../repositories/question-set.repository');
const { sequelize } = require('../models');
const { notFound, forbidden, conflict } = require('../errors/app-error');

function isOwner(questionSet, user) {
  return questionSet.host_id === user.user_id || user.role === 'ADMIN';
}

function list(options) {
  return questionSetRepository.findAndCountAll(options);
}

async function get(id, user, { includeQuestions = false } = {}) {
  const questionSet = await questionSetRepository.findById(id, { includeQuestions });
  if (!questionSet) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  if (!isOwner(questionSet, user)) {
    throw forbidden('This question set belongs to another host.');
  }
  return questionSet;
}

function create(data, user) {
  return questionSetRepository.create({ ...data, host_id: user.user_id });
}

async function update(id, changes, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await getMutable(id, user, transaction);
    return questionSetRepository.update(questionSet, changes, transaction);
  });
}

async function remove(id, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await getMutable(id, user, transaction);
    await questionSetRepository.remove(questionSet, transaction);
  });
}

async function uploadPicture(id, picture, user) {
  return sequelize.transaction(async (transaction) => {
    const questionSet = await getMutable(id, user, transaction);
    return questionSetRepository.update(questionSet, { picture }, transaction);
  });
}

async function getMutable(id, user, transaction) {
  const questionSet = await questionSetRepository.findById(id, {
    transaction,
    lock: transaction.LOCK.UPDATE,
  });
  if (!questionSet) throw notFound('QUESTION_SET_NOT_FOUND', `No question set has the id ${id}.`);
  if (!isOwner(questionSet, user)) throw forbidden('This question set belongs to another host.');
  if (await questionSetRepository.isUsedByGame(id, transaction)) {
    throw conflict('QUESTION_SET_FROZEN', 'This question set has been used by a game and can no longer be changed.');
  }
  return questionSet;
}

module.exports = { list, get, getMutable, create, update, remove, uploadPicture };