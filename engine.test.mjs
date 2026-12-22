import { test } from "node:test";
import assert from "node:assert/strict";
import { draw, score } from "./engine.mjs";
test("draw stops on exhaustion and avoids adjacent artists when possible", () => {
  const pool = Array.from({ length: 50 }, (_, id) => ({ id, artist: id % 5 }));
  let seen = [],
    last;
  for (let i = 0; i < 50; i++) {
    const r = draw(pool, seen, last);
    assert.notEqual(last?.id, r.song.id);
    assert.equal(new Set(r.seen).size, (i % 50) + 1);
    if (i % 50 < 40) assert.notEqual(last?.artist, r.song.artist);
    seen = r.seen;
    last = r.song;
  }
  assert.equal(draw(pool, seen, last), null);
});
test("score and penalties", () => {
  assert.equal(score("correct", 1000, "medium", 0, 0, 0), 703);
  assert.equal(score("correct", 1000, "medium", 1, 4, 0), 680);
  assert.equal(score("timeout", 30000, "medium", 0, 0, 7), -7);
  assert.equal(score("skip", 2000, "medium", 0, 0, 50), -10);
  for (let i = 0; i < 30000; i += 100)
    assert.ok(
      score("correct", i, "easy", 0, 0, 0) >=
        score("correct", i + 100, "easy", 0, 0, 0),
    );
});
import { weight, familiarity } from "./engine.mjs";
test("crowd recognition overrides search rank in both directions", () => {
  const familiar = { id: 1, rank: 90 },
    rare = { id: 2, rank: 0 };
  const votes = { 1: [90, 100], 2: [10, 100] };
  assert.ok(weight(familiar, "easy", votes) > 10 * weight(rare, "easy", votes));
  assert.ok(weight(rare, "hard", votes) > 10 * weight(familiar, "hard", votes));
  assert.ok(familiarity(familiar, { 1: [1, 1] }) < 0.5);
  assert.ok(weight(rare, "easy", votes) > 0);
});
import { addArtist, fromSong, sameArtist } from "./artists.mjs";
import { readFileSync } from "node:fs";
test("Hebrew and English artist names share an Apple identity", () => {
  const a = { id: 451953510, name: "עומר אדם" };
  assert.equal(addArtist([a], { id: a.id, name: "Omer Adam" }).length, 1);
  assert.ok(!sameArtist(a, { id: 22, name: a.name }));
  assert.equal(
    addArtist([], fromSong({ artist: "Adele", artistId: 12, id: 7 }))[0].id,
    12,
  );
});
test("contest songs have a playable link and competition year", () => {
  const list = JSON.parse(readFileSync("public/eurovision.json"));
  assert.ok(list.length >= 30);
  assert.equal(new Set(list.map((s) => s.id)).size, list.length);
  assert.ok(
    list.every(
      (s) =>
        s.year >= 1956 &&
        s.artistId &&
        s.url.startsWith("https:") &&
        s.genres.includes("eurovision"),
    ),
  );
});
import { findSongs, isMatch } from "./artists.mjs";
test("blank guesses show nothing and localized versions match the same artist", () => {
  const song = {
    title: "Unicorn (Hope Version)",
    artist: "Noa Kirel",
    artistId: 22,
    id: 1,
  };
  const other = { title: "Unicorn", artist: "נועה קירל", artistId: 22, id: 2 };
  assert.deepEqual(findSongs("", [song], [other]), []);
  assert.equal(findSongs("נועה", [song], [other]).length, 1);
  assert.equal(isMatch(song, other), true);
  assert.equal(isMatch(song, { ...other, artistId: 55 }), false);
});
import { recover, countRound, rank } from "./stats.mjs";
test("profile rebuilds streaks in chronological order and only times correct answers", () => {
  const s = recover(
    [
      { outcome: "timeout", ms: 30000 },
      { outcome: "correct", ms: 1000 },
      { outcome: "correct", ms: 3000 },
    ],
    0,
  );
  assert.deepEqual(s, {
    rounds: 3,
    hits: 2,
    totalMs: 4000,
    fastest: 1000,
    best: 2,
  });
  assert.equal(countRound(s, "skip", 200, 0).fastest, 1000);
  assert.equal(rank(800).progress, 0);
  assert.equal(rank(22000).progress, 0);
  assert.equal(rank(22000).next.min, 25000);
});
test("rank milestones always lead to another goal", () => {
  assert.equal(rank(100000).label, "היכל התהילה");
  for (let score = 22000; score <= 250000; score += 3000) {
    const r = rank(score);
    assert.equal(r.min, score);
    assert.equal(r.next.min, score + 3000);
    assert.equal(rank(score - 1).level + 1, r.level);
    assert.equal(rank(score + 2999).label, r.label);
    assert.notEqual(r.next.label, r.label);
  }
});
test("late Apple results preserve all visible rows, including order and identity", () => {
  const local = [
    { title: "Blue Moon", artist: "Ella", id: 1 },
    { title: "My Blue", artist: "Bill", id: 2 },
  ];
  const before = findSongs("blue", local, []);
  const remote = [
    { id: 3, title: "Blue", artist: "Amy" },
    { ...local[0], id: 4 },
    { ...local[1], artist: "Other" },
  ];
  const after = findSongs("blue", local, remote);
  assert.deepEqual(
    after.map((s) => s.id),
    [1, 2, 3],
  );
  before.forEach((row, index) => assert.equal(after[index], row));
});

test("skip costs up to ten points regardless of difficulty or streak", () => {
  for (const [balance, change] of [
    [0, 0],
    [3, -3],
    [10, -10],
    [120, -10],
  ]) {
    assert.equal(score("skip", 18000, "hard", 3, 5, balance), change);
  }
  assert.equal(score("timeout", 30000, "hard", 0, 0, 120), -30);
});
