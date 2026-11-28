const { rankPlayers } = require('../../src/services/results.service');

test('uses score, correct answers, then average answer time with competition ranks', () => {
  const ranked = rankPlayers([
    { nickname: 'Slow', score: 4, correct_count: 3, total_answer_ms: 9000, completed: true },
    { nickname: 'Fast', score: 4, correct_count: 3, total_answer_ms: 6000, completed: true },
    { nickname: 'Same', score: 4, correct_count: 3, total_answer_ms: 6000, completed: true },
    { nickname: 'More correct', score: 4, correct_count: 4, total_answer_ms: 12000, completed: true },
    { nickname: 'Incomplete', score: 99, correct_count: 99, total_answer_ms: 1, completed: false },
  ]);

  expect(ranked.filter((player) => player.completed).map(({ nickname, rank }) => [nickname, rank])).toEqual([
    ['More correct', 1],
    ['Fast', 2],
    ['Same', 2],
    ['Slow', 4],
  ]);
  expect(ranked.find((player) => player.nickname === 'Incomplete').rank).toBeNull();
});
