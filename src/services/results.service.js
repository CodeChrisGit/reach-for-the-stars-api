// Hub Contract rule 7: builds the results of finished games in the shared format.
const resultsRepository = require('../repositories/results.repository');
const sessionRepository = require('../repositories/session.repository');

// Ranks completed players by stars, correct answers, and average correct-answer time.
function correctCount(player) {
  return Number(player.correct_count || 0);
}

function answerTime(player) {
  return Number(player.total_answer_ms || 0);
}

function rankPlayers(players) {
  const sorted = [...players].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (correctCount(b) !== correctCount(a)) return correctCount(b) - correctCount(a);
    if (!correctCount(a) || !correctCount(b)) return 0;
    return answerTime(a) * correctCount(b) - answerTime(b) * correctCount(a);
  });
  let rank = 0;
  let previous = null;
  let seen = 0;
  return sorted.map((player) => {
    if (player.completed) {
      seen += 1;
      const tied = previous
        && player.score === previous.score
        && correctCount(player) === correctCount(previous)
        && (correctCount(player) === 0
          || answerTime(player) * correctCount(previous)
            === answerTime(previous) * correctCount(player));
      if (!tied) rank = seen;
      previous = player;
    }
    return { ...player, rank: player.completed ? rank : null };
  });
}

async function listFinishedGames(since) {
  await sessionRepository.endExpiredSessions(new Date());
  const rows = await resultsRepository.findFinishedGamePlayers(since);

  // One entry per finished game, in the order the games ended.
  const games = new Map();
  for (const row of rows) {
    if (!games.has(row.session_code)) {
      games.set(row.session_code, {
        session_code: String(row.session_code),
        started_at: row.started_at ? new Date(row.started_at).toISOString() : null,
        ended_at: new Date(row.ended_at).toISOString(),
        players: [],
      });
    }
    games.get(row.session_code).players.push({
      school_id: String(row.school_id),
      nickname: String(row.nickname),
      score: Number(row.score),
      correct_count: Number(row.correct_count),
      total_answer_ms: Number(row.total_answer_ms),
      completed: Boolean(row.completed),
    });
  }

  return [...games.values()]
    .sort((a, b) => a.ended_at.localeCompare(b.ended_at))
    .map((game) => {
      const rankedPlayers = rankPlayers(game.players);
      const players = rankedPlayers.map(({ rank, school_id, nickname, score, completed }) => ({
        rank,
        school_id,
        nickname,
        score,
        completed,
      }));
      const podium = players
        .filter((p) => p.rank !== null && p.rank <= 3)
        .map(({ rank, school_id: schoolId, nickname, score }) => ({ rank, school_id: schoolId, nickname, score }));
      return { ...game, players, podium };
    });
}

module.exports = { listFinishedGames, rankPlayers };
