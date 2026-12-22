import test from "node:test";
import assert from "node:assert/strict";
import { dayKey, signatures, unused, selectDaily } from "./daily.mjs";
const hit = { id: 1, title: "Waterloo", artist: "ABBA" };
const other = { ...hit, id: 3, title: "SOS" };
const options = {
  pool: [hit],
  prepared: hit,
  readSeen: () => signatures(hit),
  active: () => true,
  claim: async () => true,
  votes: {},
  difficulty: "easy",
};
test("Israel midnight in winter and summer", () => {
  for (const instant of ["2026-01-01T22:00:00Z", "2026-07-01T21:00:00Z"]) {
    const time = Date.parse(instant);
    assert.match(dayKey(new Date(time - 1)), /-01$/);
    assert.match(dayKey(new Date(time)), /-02$/);
  }
});
test("same artist and title with new track ID", () => {
  assert.deepEqual(
    unused(
      [{ ...hit, title: "Waterloo (Live)", id: 2 }, other],
      signatures(hit),
    ),
    [other],
  );
});
test("exhaustion never recycles preloaded tracks", async () => {
  assert.equal(
    await selectDaily({ ...options, refill: async () => [hit] }),
    null,
  );
  assert.equal(
    (await selectDaily({ ...options, refill: async () => [other] })).song,
    other,
  );
});
test("server rejects prepared track claimed in another tab", async () => {
  const result = await selectDaily({
    ...options,
    pool: [hit, other],
    readSeen: () => [],
    claim: async (song) => song === other,
  });
  assert.equal(result.song, other);
});
import { isMatch } from "./artists.mjs";
test("answers and daily exclusion agree in both directions", () => {
  for (const suffix of [
    " (DJ Remix)",
    " [Extended Club Mix]",
    " - Radio Edit",
    " (Live at Wembley)",
    " (גרסה אקוסטית)",
    " - רמיקס",
    " (feat. Sam) [Remastered 2025]",
    " (Slowed + Reverb)",
    " Remix",
  ]) {
    const remix = {
      ...hit,
      id: 9,
      title: hit.title + suffix,
      artist: "ABBA & DJ",
      artistId: 99,
    };
    for (const [a, b] of [
      [hit, remix],
      [remix, hit],
    ]) {
      assert.ok(isMatch(a, b), suffix);
      assert.deepEqual(unused([b], signatures(a)), []);
      assert.ok(signatures(a).length <= 4);
    }
  }
});
test("different artists and meaningful subtitles stay distinct", () => {
  for (const b of [
    { ...hit, id: 4, artist: "Other" },
    { ...hit, id: 5, title: "Waterloo (Part Two)" },
    { ...hit, id: 6, title: "Waterloo (Deliver Me)" },
  ]) {
    assert.equal(isMatch(hit, b), false);
    assert.deepEqual(unused([b], signatures(hit)), [b]);
  }
});
