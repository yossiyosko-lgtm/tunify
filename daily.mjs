import { normalize } from "./artists.mjs";
import { draw } from "./engine.mjs";
const israel = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Asia/Jerusalem",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
export const dayKey = (date = new Date()) => israel.format(date);
export function signatures(song) {
  const title =
    normalize(
      song.title.replace(
        /\s*(?:\(|\[|[-–—] )(?:[^)\]]*?)(?:live|remix|edit|version|acoustic|remaster|feat\.|eurovision|rerecorded|הופעה|גרס[אה]|רמיקס|אקוסטי|\d{4}).*$/i,
        "",
      ),
    ) || normalize(song.title);
  const keys = ["track:" + song.id];
  if (title) {
    if (song.artistId) keys.push("artist:" + song.artistId + ":" + title);
    for (const name of [song.artist, song.alias])
      if (name) keys.push("name:" + normalize(name) + ":" + title);
  }
  return [...new Set(keys)];
}
export function unused(pool, seen) {
  const used = new Set(seen);
  return pool.filter((song) => !signatures(song).some((k) => used.has(k)));
}
export async function selectDaily({
  pool,
  prepared,
  last,
  difficulty,
  votes,
  readSeen,
  claim,
  refill,
  active,
}) {
  const rejected = new Set();
  let expanded = false;
  while (active()) {
    const available = unused(pool, readSeen()).filter(
      (s) => !rejected.has(s.id),
    );
    if (!available.length) {
      if (expanded || !refill) return null;
      expanded = true;
      const more = await refill(pool);
      if (!more.length) return null;
      pool = pool.concat(more);
      continue;
    }
    const song =
      available.find((s) => s.id === prepared?.id) ??
      draw(available, [], last, difficulty, votes).song;
    if (await claim(song)) return { song, pool, size: available.length };
    rejected.add(song.id);
    prepared = null;
  }
}
