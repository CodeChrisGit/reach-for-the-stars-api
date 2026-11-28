function pointsFor(question, isCorrect, elapsedMs) {
  if (!isCorrect || elapsedMs > question.time_limit_sec * 1000) return 0;
  return 1;
}

module.exports = pointsFor;
