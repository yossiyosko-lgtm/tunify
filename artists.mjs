export const normalize = (text) =>
  text
    .normalize("NFKD")
    .replace(/[\p{M}\p{P}\s]/gu, "")
    .toLowerCase();
export const fromSong = (s) => ({
  id: s.artistId,
  name: s.artist,
  track: s.id,
});
export function sameArtist(a, b) {
  if (a.id && b.id) return a.id === b.id;
  return normalize(a.name) === normalize(b.name);
}
export function addArtist(artists, a) {
  const index = artists.findIndex((b) => sameArtist(a, b));
  if (index < 0) return [...artists, a];
  return artists.map((b, i) =>
    index === i && !b.id && a.id ? { ...b, ...a } : b,
  );
}
const cache = new Map();
async function apple(path, params) {
  const key = path + "?" + new URLSearchParams(params);
  if (!cache.has(key)) {
    const request = fetch("https://itunes.apple.com/" + key, {
      signal: AbortSignal.timeout(9000),
    })
      .then((r) => {
        if (!r.ok) throw Error(r.status);
        return r.json();
      })
      .then((data) => data.results)
      .catch((e) => {
        cache.delete(key);
        throw e;
      });
    cache.set(key, request);
  }
  return cache.get(key);
}
export async function searchArtists(term) {
  const search = (country) =>
    apple("search", { term, country, entity: "musicArtist", limit: 12 });
  let rows = await search("il").catch(() => []);
  if (!rows.length) rows = await search("us");
  return rows
    .filter((r) => r.artistId && r.artistName)
    .map((r) => ({
      id: r.artistId,
      name: r.artistName,
      style: r.primaryGenreName,
    }));
}
export async function resolveArtist(a) {
  if (a.id) return a;
  const [r] = await apple("lookup", { id: a.track });
  return r?.artistId ? { ...a, id: r.artistId } : a;
}
export async function artistSongs(artists, limit = 40) {
  const resolved = await Promise.all(
    artists.map((a) => resolveArtist(a).catch(() => a)),
  );
  const ids = [...new Set(resolved.map((a) => a.id).filter(Boolean))];
  const songs = [];
  for (let i = 0; i < ids.length; i += 10) {
    const batch = ids.slice(i, i + 10);
    const get = (ids, country) =>
      apple("lookup", {
        id: ids.join(","),
        country,
        entity: "song",
        limit,
      });
    let rows = await get(batch, "il").catch(() => []);
    const missing = batch.filter(
      (id) => !rows.some((r) => r.artistId === id && r.previewUrl),
    );
    if (missing.length)
      rows = rows.concat(await get(missing, "us").catch(() => []));
    const ranks = new Map();
    for (const r of rows) {
      if (
        !batch.includes(r.artistId) ||
        !r.previewUrl ||
        !r.releaseDate ||
        !r.trackName
      )
        continue;
      const rank = ranks.get(r.artistId) || 0;
      ranks.set(r.artistId, rank + 1);
      const selected = resolved.find((a) => a.id === r.artistId);
      songs.push({
        artistId: r.artistId,
        id: r.trackId,
        title: r.trackName,
        artist: selected.name,
        alias: r.artistName,
        art: r.artworkUrl100,
        url: r.previewUrl,
        link: r.trackViewUrl,
        year: Number(r.releaseDate.slice(0, 4)),
        genres: ["mine"],
        rank,
      });
    }
  }
  return songs;
}
let euro;
export function euroSongs() {
  return (euro ??= fetch("./eurovision.json")
    .then((r) => r.json())
    .catch((e) => {
      euro = null;
      throw e;
    }));
}
export async function searchSongs(term) {
  const rows = await apple("search", {
    term,
    entity: "song",
    country: "il",
    limit: 35,
  });
  return rows
    .filter((r) => r.trackName && r.artistName && r.trackId)
    .map((r) => ({
      art: r.artworkUrl100,
      artist: r.artistName,
      artistId: r.artistId,
      id: r.trackId,
      title: r.trackName,
    }));
}

// Only remove marked version descriptions. Keep meaningful subtitles.
const version =
  /\b(?:re-?mix(?:ed)?|rmx|mix|edit|version|remaster(?:ed)?|live|acoustic|unplugged|instrumental|eurovision|re-?recorded|feat|ft|featuring|extended|sped up|slowed|radio cut|rework|dub|karaoke)\b|רימיקס|רמיקס|מיקס|גרס[התא]|גירס[התא]|אקוסטי|הופעה|ביצוע חי|לייב|עריכת רדיו|חידוש|^\d{4}$/i;
function baseTitle(title) {
  let text = title.normalize("NFKC").trim();
  let previous;
  do {
    previous = text;
    text = text
      .replace(/\s*[(\[]([^()[\]]*)[)\]]/g, (full, label) =>
        version.test(label.trim()) ? "" : full,
      )
      .replace(/\s*[-–—|:]\s+([^-–—|:]+)$/u, (full, label) =>
        version.test(label.trim()) ? "" : full,
      )
      .replace(
        /\s+(?:(?:original|club|dance|extended|radio|dj)\s+(?:mix|edit)|remix|rmx|רימיקס|רמיקס|feat\.?\s+.+|ft\.\s+.+)$/i,
        "",
      )
      .trim();
  } while (text && previous !== text);
  return text || title;
}
const songTitle = (s) => normalize(baseTitle(s.title));
export function signatures(song) {
  const title = songTitle(song);
  const keys = song.id != null ? ["track:" + song.id] : [];
  if (title) {
    if (song.artistId) keys.push("artist:" + song.artistId + ":" + title);
    const names = new Set([song.artist, song.alias].filter(Boolean));
    for (const name of names) {
      const main = name.split(
        /\s+(?:feat\.?|ft\.?|featuring|with|מארח(?:ת)?|בשיתוף)\s+/i,
      )[0];
      keys.push("name:" + normalize(main) + ":" + title);
      if (baseTitle(song.title) !== song.title.trim() && names.size === 1) {
        const lead = main.split(/\s+[&x×]\s+|,\s+/i)[0];
        if (lead) keys.push("name:" + normalize(lead) + ":" + title);
      }
    }
  }
  return [...new Set(keys)];
}
export function isMatch(a, b) {
  const keys = new Set(signatures(a));
  return signatures(b).some((key) => keys.has(key));
}
export function findSongs(query, local, remote) {
  const q = normalize(query);
  if (!q) return [];
  const candidates = new Map();
  const words = query.split(/\s+/).map(normalize).filter(Boolean);
  for (const s of local) {
    const hay = normalize(s.title + " " + s.artist + " " + (s.alias || ""));
    if (words.every((w) => hay.includes(w))) candidates.set(s.id, s);
  }

  const priority = (s) =>
    normalize(s.title) === q
      ? 0
      : normalize(s.title).startsWith(q)
        ? 1
        : normalize(s.title).includes(q)
          ? 2
          : 3;
  const seen = new Set();
  // Sort only the synchronous batch. Apple can extend it but never displace a visible row.
  const initial = [...candidates.values()].sort(
    (a, b) =>
      priority(a) - priority(b) ||
      a.title.localeCompare(b.title, "he") ||
      a.artist.localeCompare(b.artist, "he"),
  );
  for (const row of remote) {
    if (candidates.has(row.id)) continue;
    candidates.set(row.id, row);
    initial.push(row);
  }
  return initial.filter((s) => {
    const key = (s.artistId || normalize(s.artist)) + "|" + songTitle(s);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
