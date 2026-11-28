jest.mock('../../src/models', () => ({
  sequelize: { transaction: jest.fn() },
}));
jest.mock('../../src/services/question-set.service', () => ({
  getMutable: jest.fn(),
}));
jest.mock('../../src/repositories/question.repository', () => ({
  nextPosition: jest.fn(),
  create: jest.fn(),
}));

const { sequelize } = require('../../src/models');
const questionSetService = require('../../src/services/question-set.service');
const questionRepository = require('../../src/repositories/question.repository');
const questionService = require('../../src/services/question.service');

beforeEach(() => {
  jest.clearAllMocks();
  sequelize.transaction.mockImplementation((work) => work({ id: 'transaction' }));
  questionRepository.nextPosition.mockResolvedValue(2);
  questionRepository.create.mockResolvedValue({ id: 8 });
});

test('question creation locks the parent and creates its question and choices in one transaction', async () => {
  const user = { user_id: 3, role: 'HOST' };
  const choices = [
    { text: 'Mars', is_correct: true },
    { text: 'Venus', is_correct: false },
  ];

  await questionService.create(12, { text: 'Question?', choices }, user);

  expect(questionSetService.getMutable).toHaveBeenCalledWith(12, user, { id: 'transaction' });
  expect(questionRepository.nextPosition).toHaveBeenCalledWith(12, { id: 'transaction' });
  expect(questionRepository.create).toHaveBeenCalledWith({
    question_set_id: 12,
    position: 3,
    text: 'Question?',
    type: 'multiple_choice',
    time_limit_sec: 30,
  }, choices, { id: 'transaction' });
});
