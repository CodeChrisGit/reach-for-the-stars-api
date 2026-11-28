const pointsFor = require('../../src/utils/points-for');

const question = { time_limit_sec: 20 };

test.each([0, 10000, 20000])('awards one point for a correct answer at %i ms', (elapsedMs) => {
  expect(pointsFor(question, true, elapsedMs)).toBe(1);
});

test('awards no points for an incorrect answer or an answer 1 ms late', () => {
  expect(pointsFor(question, false, 0)).toBe(0);
  expect(pointsFor(question, true, 20001)).toBe(0);
});
