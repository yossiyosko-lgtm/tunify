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
export function draw(pool, seen, last) {
  let rest = pool.filter((s) => !seen.includes(s.id));
  if (!rest.length) {
    seen = [];
    rest = pool;
  }
  const varied = rest.filter((s) => s.artist !== last?.artist);
  const fresh = rest.filter((s) => s.id !== last?.id);
  const song = shuffle(varied.length ? varied : fresh.length ? fresh : rest)[0];
  return { song, seen: [...seen, song.id] };
}
export function score(outcome, ms, difficulty, wrong, streak, balance) {
  if (outcome === "timeout") return -Math.min(30, balance);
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
