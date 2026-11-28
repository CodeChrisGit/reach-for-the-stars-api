jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/gameplay.repository', () => ({
  findSessionForUpdate: jest.fn(),
  findPlayerForUpdate: jest.fn(),
  findQuestionByPosition: jest.fn(),
  countQuestions: jest.fn(),
  findChoice: jest.fn(),
  findAnswer: jest.fn(),
  createAnswer: jest.fn(),
  createChestOffer: jest.fn(),
}));

const { sequelize } = require('../../src/models');
const repository = require('../../src/repositories/gameplay.repository');
const gameplayService = require('../../src/services/gameplay.service');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };

function makeQuestion(position) {
  return {
    id: position + 100,
    position,
    text: `Question ${position}`,
    type: 'multiple_choice',
    time_limit_sec: 30,
    choices: [
      { id: position + 200, choice_index: 0, text: 'Correct', is_correct: true },
      { id: position + 300, choice_index: 1, text: 'Wrong', is_correct: false },
    ],
  };
}

function setup({ position = 1, totalQuestions = 2, streak = 0, protection = false, doubleStar = false } = {}) {
  const session = {
    id: 8,
    join_code: '123456',
    question_set_id: 3,
    status: 'ACTIVE',
    ends_at: new Date(Date.now() + 60000),
    update: jest.fn(async function update(changes) { Object.assign(this, changes); }),
  };
  const player = {
    id: 9,
    session_id: session.id,
    stars: 1,
    current_streak: streak,
    best_streak: streak,
    correct_count: streak,
    answer_count: position - 1,
    total_answer_ms: 0,
    current_position: position,
    current_question_id: position + 100,
    question_started_at: new Date(Date.now() - 100),
    question_served_at: new Date(Date.now() - 100),
    pending_chest: false,
    protection_ready: protection,
    double_star_ready: doubleStar,
    finished_at: null,
    update: jest.fn(async function update(changes) { Object.assign(this, changes); }),
  };
  const questions = Array.from({ length: totalQuestions }, (_, index) => makeQuestion(index + 1));
  const savedAnswers = [];
  sequelize.transaction.mockImplementation((work) => work(transaction));
  repository.findSessionForUpdate.mockResolvedValue(session);
  repository.findPlayerForUpdate.mockResolvedValue(player);
  repository.countQuestions.mockResolvedValue(totalQuestions);
  repository.findQuestionByPosition.mockImplementation(async (_setId, questionPosition) => questions[questionPosition - 1] || null);
  repository.findChoice.mockImplementation(async (_questionId, choiceId) => (
    questions.flatMap((question) => question.choices).find((choice) => choice.id === choiceId) || null
  ));
  repository.findAnswer.mockImplementation(async (playerId, questionId) => (
    savedAnswers.find((answer) => answer.player_id === playerId && answer.question_id === questionId) || null
  ));
  repository.createAnswer.mockImplementation(async (data) => {
    const answer = { ...data, id: 23, streak_after: data.streak_after };
    savedAnswers.push(answer);
    return answer;
  });
  repository.createChestOffer.mockResolvedValue({ id: 31 });
  return { session, player, questions };
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('serves choices without sending correctness flags', async () => {
  setup();

  const question = await gameplayService.getQuestion('123456', 77);

  expect(question.question_id).toBe(101);
  expect(question.choices).toEqual([
    { choice_id: 201, text: 'Correct' },
    { choice_id: 301, text: 'Wrong' },
  ]);
  expect(question.choices.some((choice) => Object.hasOwn(choice, 'is_correct'))).toBe(false);
});

test('refuses to record an answer from a user without a seat', async () => {
  setup();
  repository.findPlayerForUpdate.mockResolvedValue(null);

  await expect(gameplayService.submitAnswer('123456', 77, 101, 201))
    .rejects.toMatchObject({ status: 403, code: 'FORBIDDEN' });
  expect(repository.createAnswer).not.toHaveBeenCalled();
});

test('consumes Double Star and reports the committed score once', async () => {
  const { player } = setup({ doubleStar: true });

  const result = await gameplayService.submitAnswer('123456', 77, 101, 201);

  expect(result.answer).toMatchObject({ is_correct: true, stars_earned: 2, stars: 3 });
  expect(player.stars).toBe(3);
  expect(player.double_star_ready).toBe(false);
  expect(repository.createAnswer).toHaveBeenCalledWith(
    expect.objectContaining({ player_id: 9, question_id: 101, choice_id: 201, is_correct: true }),
    transaction
  );
});

test('a fifth consecutive correct answer creates a hidden chest and pauses the next timer', async () => {
  const { player } = setup({ position: 5, totalQuestions: 5, streak: 4 });

  const result = await gameplayService.submitAnswer('123456', 77, 105, 205);

  expect(result.answer.pending_chest).toBe(true);
  expect(result.next_question).toBeNull();
  expect(player.current_streak).toBe(5);
  expect(player.pending_chest).toBe(true);
  expect(player.question_started_at).toBeNull();
  const rewards = repository.createChestOffer.mock.calls[0][2];
  expect(rewards).toHaveLength(3);
  expect([...rewards].sort()).toEqual(['DOUBLE_STAR', 'EMPTY', 'PROTECTION_CARD']);
});

test('a Protection Card prevents a wrong-answer penalty and preserves the streak', async () => {
  const { player } = setup({ protection: true, streak: 3 });

  const result = await gameplayService.submitAnswer('123456', 77, 101, 301);

  expect(result.answer).toMatchObject({ is_correct: false, stars_lost: 0, stars: 1, streak: 3 });
  expect(player.protection_ready).toBe(false);
  expect(player.current_streak).toBe(3);
});

test('a reconnect after the question deadline records a server-side timeout and advances', async () => {
  const { player } = setup({ position: 1, totalQuestions: 2, streak: 2 });
  player.question_started_at = new Date(Date.now() - 31000);

  const question = await gameplayService.getQuestion('123456', 77);

  expect(question.question_id).toBe(102);
  expect(question.timed_out).toBe(true);
  expect(player.current_position).toBe(2);
  expect(player.current_streak).toBe(0);
  expect(repository.createAnswer).toHaveBeenCalledWith(
    expect.objectContaining({ choice_id: null, is_correct: false }),
    transaction
  );
});

test('a null choice cannot be submitted before the server timer expires', async () => {
  setup();

  await expect(gameplayService.submitAnswer('123456', 77, 101, null))
    .rejects.toMatchObject({ status: 400, code: 'QUESTION_NOT_TIMED_OUT' });
  expect(repository.createAnswer).not.toHaveBeenCalled();
});

test('a repeated submission for an already answered question returns an explicit conflict', async () => {
  setup();
  await gameplayService.submitAnswer('123456', 77, 101, 201);

  await expect(gameplayService.submitAnswer('123456', 77, 101, 201))
    .rejects.toMatchObject({ status: 409, code: 'ANSWER_ALREADY_SUBMITTED' });
});

test('an answer after the main round deadline closes the session and conflicts', async () => {
  const { session } = setup();
  session.ends_at = new Date(Date.now() - 1);

  await expect(gameplayService.submitAnswer('123456', 77, 101, 201))
    .rejects.toMatchObject({ status: 409, code: 'SESSION_ENDED' });
  expect(session.status).toBe('ENDED');
  expect(repository.createAnswer).not.toHaveBeenCalled();
});
