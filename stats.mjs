const ranks = [
  [0, "מאזין מתחיל", "🎧"],
  [800, "חובב מוזיקה", "🎵"],
  [2500, "קולט להיטים", "🎯"],
  [6000, "אוזן מוזיקלית", "🎼"],
  [12000, "שזאם אנושי", "🦸"],
  [22000, "אלוף הטריוויה", "👑"],
].map(([min, label, emoji]) => ({ min, label, emoji }));
export function rank(score) {
  const i = ranks.findLastIndex((r) => score >= r.min);
  const current = ranks[i],
    next = ranks[i + 1];
  return {
    ...current,
    next,
    progress: next ? (score - current.min) / (next.min - current.min) : 1,
  };
}
export function countRound(stats, outcome, ms, streak) {
  const correct = outcome === "correct";
  return {
    rounds: stats.rounds + 1,
    hits: stats.hits + Number(correct),
    best: Math.max(streak, stats.best),
    totalMs: stats.totalMs + (correct ? ms : 0),
    fastest: correct ? Math.min(stats.fastest ?? Infinity, ms) : stats.fastest,
  };
}
export function recover(history, streak) {
  let stats = { rounds: 0, hits: 0, best: streak, totalMs: 0, fastest: null },
    run = 0;
  for (const r of [...history].reverse()) {
    run = r.outcome === "correct" ? run + 1 : 0;
    stats = countRound(stats, r.outcome, r.ms, run);
  }
  return stats;
}
