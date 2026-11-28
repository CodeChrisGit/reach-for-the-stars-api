const pointsFor = require('../../src/utils/points-for');

const question = { time_limit_sec: 20 };

test('awards one base point for a correct answer within the question limit', () => {
  expect(pointsFor(question, true, 20000)).toBe(1);
});

test('awards no base points for a wrong or timed-out answer', () => {
  expect(pointsFor(question, false, 1000)).toBe(0);
  expect(pointsFor(question, true, 20001)).toBe(0);
});
