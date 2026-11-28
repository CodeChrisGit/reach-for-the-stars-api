jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/repositories/session.repository', () => ({
  findByCodeForUpdate: jest.fn(),
  update: jest.fn(),
  countQuestions: jest.fn(),
  startPlayers: jest.fn(),
}));
jest.mock('../../src/repositories/player.repository', () => ({}));
jest.mock('../../src/repositories/question-set.repository', () => ({}));

const { sequelize } = require('../../src/models');
const repository = require('../../src/repositories/session.repository');
const sessionService = require('../../src/services/session.service');

const transaction = { LOCK: { UPDATE: 'UPDATE' } };

function setup() {
  const session = {
    id: 8,
    host_id: 7,
    status: 'WAITING',
    duration_sec: 300,
    current_position: 0,
    update: jest.fn(async function update(changes) { Object.assign(this, changes); }),
  };
  sequelize.transaction.mockImplementation((work) => work(transaction));
  repository.findByCodeForUpdate.mockResolvedValue(session);
  repository.countQuestions.mockResolvedValue(5);
  repository.update.mockImplementation(async (record, changes) => {
    await record.update(changes);
    return record;
  });
  repository.startPlayers.mockResolvedValue([2]);
  return session;
}

beforeEach(() => {
  jest.clearAllMocks();
});

test('starting sets the session timer and each seated player to the first question', async () => {
  const session = setup();

  await sessionService.changeStatus('123456', { status: 'RUNNING' }, { user_id: 7, role: 'HOST' });

  expect(session.status).toBe('ACTIVE');
  expect(session.current_position).toBe(1);
  expect(session.question_started_at).toBeInstanceOf(Date);
  expect(session.ends_at.getTime() - session.started_at.getTime()).toBe(300000);
  expect(repository.startPlayers).toHaveBeenCalledWith(session.id, session.started_at, transaction);
});

test('session position patch only permits the next position and distinguishes the end', async () => {
  const session = setup();
  session.status = 'ACTIVE';
  session.current_position = 1;
  const host = { user_id: 7, role: 'HOST' };

  await expect(sessionService.changeStatus('123456', { current_position: 3 }, host))
    .rejects.toMatchObject({ status: 409, code: 'NOT_NEXT_QUESTION' });
  await expect(sessionService.changeStatus('123456', { current_position: 6 }, host))
    .rejects.toMatchObject({ status: 409, code: 'NO_MORE_QUESTIONS' });
});
