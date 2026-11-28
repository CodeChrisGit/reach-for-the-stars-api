jest.mock('../../src/security/password', () => ({
  hash: jest.fn(),
  matches: jest.fn(),
}));
jest.mock('../../src/security/token', () => ({
  issue: jest.fn(),
}));
jest.mock('../../src/repositories/user.repository', () => ({
  findForLogin: jest.fn(),
}));

const password = require('../../src/security/password');
const userRepository = require('../../src/repositories/user.repository');
const authService = require('../../src/services/auth.service');

beforeEach(() => {
  jest.clearAllMocks();
  password.matches.mockResolvedValue(false);
});

test('unknown school IDs and wrong passwords produce the same login error', async () => {
  const knownUser = { school_id: '2099-0001', password_hash: 'stored-hash' };
  userRepository.findForLogin
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(knownUser);

  const errors = await Promise.all([
    authService.login({ school_id: '2099-9999', password: 'BadPass123' }).catch((error) => error),
    authService.login({ school_id: knownUser.school_id, password: 'BadPass123' }).catch((error) => error),
  ]);

  expect(errors[0]).toMatchObject({
    status: 401,
    code: 'INVALID_CREDENTIALS',
    message: 'Invalid school ID or password',
  });
  expect(errors[1]).toMatchObject({
    status: errors[0].status,
    code: errors[0].code,
    message: errors[0].message,
  });
  expect(password.matches).toHaveBeenNthCalledWith(1, 'BadPass123', null);
  expect(password.matches).toHaveBeenNthCalledWith(2, 'BadPass123', knownUser.password_hash);
});
