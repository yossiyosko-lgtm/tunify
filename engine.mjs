export function shuffle(items) {
  const a = [...items];
  for (let i = a.length - 1; i > 0; i--) {
    const n = i + 1,
      limit = 2 ** 32 - (2 ** 32 % n);
    let x;
    do {
      x = crypto.getRandomValues(new Uint32Array(1))[0];
    } while (x >= limit);
    const j = x % n;
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function draw(pool, seen, last, difficulty = "medium", votes = {}) {
  const used = new Set(seen);
  let rest = pool.filter((s) => !used.has(s.id));
  if (!rest.length) {
    seen = [];
    rest = pool;
  }
  const varied = rest.filter((s) => s.artist !== last?.artist);
  const fresh = rest.filter((s) => s.id !== last?.id);
  const candidates = varied.length ? varied : fresh.length ? fresh : rest;
  const weights = candidates.map((s) => weight(s, difficulty, votes));
  let target =
    (crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32) *
    weights.reduce((a, b) => a + b, 0);
  const song =
    candidates.find((s, i) => (target -= weights[i]) < 0) ?? candidates.at(-1);
  return { song, seen: [...seen, song.id] };
}
export function score(outcome, ms, difficulty, wrong, streak, balance) {
  if (outcome === "skip" || outcome === "timeout")
    return -Math.min(outcome === "skip" ? 10 : 30, balance) || 0;
  if (outcome === "artist") return 2;
  if (outcome !== "correct" || ms >= 30000) return 0;
  const speed = Math.max(0, 1 - Math.max(0, ms - 1500) / 27000) ** 1.25;
  return Math.max(
    0,
    Math.round(700 * speed * { easy: 0.8, medium: 1, hard: 1.35 }[difficulty]) +
      Math.min(5, 3 + streak) -
      wrong * 25,
  );
}

// Four prior observations prevent a single vote from deciding the difficulty.
export function familiarity(song, votes) {
  const [yes, n] = votes[song.id] || [0, 0];
  const prior = song.rank < 12 ? 0.7 : song.rank >= 20 ? 0.3 : 0.5;
  return (yes + 4 * prior) / (n + 4);
}
export function weight(song, difficulty, votes) {
  const p = familiarity(song, votes);
  if (difficulty === "medium") return 0.25 + 4 * p * (1 - p);
  return 0.035 + (difficulty === "easy" ? p : 1 - p) ** 3;
}
