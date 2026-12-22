const ranks = [
  [0, "מאזין מתחיל", "🎧"],
  [800, "חובב מוזיקה", "🎵"],
  [2500, "קולט להיטים", "🎯"],
  [6000, "אוזן מוזיקלית", "🎼"],
  [12000, "שזאם אנושי", "🦸"],
  [22000, "אלוף הטריוויה", "👑"],
  [25000, "צייד להיטים", "🎯"],
  [28000, "מומחה לפזמונים", "🎶"],
  [31000, "מלך הפלייליסט", "👑"],
  [34000, "אשף הקצב", "🥁"],
  [37000, "אמן הגרוב", "🎸"],
  [40000, "כוכב הרדיו", "📻"],
  [43000, "מוביל המצעד", "📈"],
  [46000, "אלוף הרחבה", "🪩"],
  [49000, "תקליט זהב", "🥇"],
  [52000, "תקליט פלטינה", "💿"],
  [55000, "תקליט יהלום", "💎"],
  [58000, "וירטואוז", "🎻"],
  [61000, "מאסטר הסאונד", "🎚️"],
  [64000, "מנצח התזמורת", "🎼"],
  [67000, "כוכב הבמה", "🎤"],
  [70000, "כוכב האצטדיון", "🏟️"],
  [73000, "כוכב עולמי", "🌍"],
  [76000, "אגדת פופ", "🌟"],
  [79000, "אגדת רוק", "🤘"],
  [82000, "אגדת קצב", "⚡"],
  [85000, "אגדת מוזיקה", "🔥"],
  [88000, "אייקון מוזיקלי", "🏆"],
  [91000, "אוזן זהב", "✨"],
  [94000, "אוזן אבסולוטית", "🎹"],
  [97000, "מאסטר הלהיטים", "🎧"],
  [100000, "היכל התהילה", "👑"],
].map(([min, label, emoji]) => ({ min, label, emoji }));
function tier(index) {
  if (index < ranks.length) return ranks[index];
  const step = index - ranks.length + 1;
  return {
    min: 100000 + 3000 * step,
    label: "היכל התהילה " + (step + 1),
    emoji: "👑",
  };
}
export function rank(score) {
  const i =
    score >= 100000
      ? ranks.length - 1 + Math.floor((score - 100000) / 3000)
      : Math.max(
          0,
          ranks.findLastIndex((r) => score >= r.min),
        );
  const current = tier(i),
    next = tier(i + 1);
  return {
    ...current,
    level: i + 1,
    next,
    progress: (score - current.min) / (next.min - current.min),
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
