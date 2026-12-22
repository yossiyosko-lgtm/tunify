import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, score } from "./engine.mjs";
test("no repeat across cycles or adjacent artists when possible", () => {
  const pool = Array.from({ length: 50 }, (_, id) => ({ id, artist: id % 5 }));
  let seen = [],
    last;
  for (let i = 0; i < 500; i++) {
    const r = draw(pool, seen, last);
    assert.notEqual(last?.id, r.song.id);
    assert.equal(new Set(r.seen).size, (i % 50) + 1);
    if (i % 50 < 40) assert.notEqual(last?.artist, r.song.artist);
    seen = r.seen;
    last = r.song;
  }
});
test("score and penalties", () => {
  assert.equal(score("correct", 1000, "medium", 0, 0, 0), 703);
  assert.equal(score("correct", 1000, "medium", 1, 4, 0), 680);
  assert.equal(score("timeout", 30000, "medium", 0, 0, 7), -7);
  assert.equal(score("skip", 2000, "medium", 0, 0, 50), 0);
  for (let i = 0; i < 30000; i += 100)
    assert.ok(
      score("correct", i, "easy", 0, 0, 0) >=
        score("correct", i + 100, "easy", 0, 0, 0),
    );
});
