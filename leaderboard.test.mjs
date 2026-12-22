import { test } from "node:test";
import assert from "node:assert/strict";
import { scorePayload, scoreSync } from "./leaderboard.mjs";
const user = {
  name: "Private",
  boardKey: "key",
  totalScore: 123,
  stats: { rounds: 1 },
};
test("browser scores default to aliases and never include private profile fields", () => {
  assert.equal(scorePayload({ ...user, stats: { rounds: 0 } }), null);
  assert.deepEqual(scorePayload(user), {
    token: "key",
    score: 123,
    played: 1,
    display_name: null,
    listed: true,
  });
  assert.equal(
    scorePayload({ ...user, boardMode: "name" }).display_name,
    user.name,
  );
  assert.equal(scorePayload({ ...user, boardMode: "private" }).listed, false);
});
test("coalesce changes, keep the newest lower score and retry failed updates", async () => {
  const sent = [];
  const sync = scoreSync(async (p) => {
    sent.push(p.score);
    if (sent.length === 1) throw Error();
    return 42;
  });
  assert.equal(await sync(user), null);
  const first = sync(user);
  sync({ ...user, totalScore: 115 });
  const last = sync({ ...user, totalScore: 105 });
  assert.equal(await first, 42);
  assert.equal(await last, 42);
  assert.equal(await sync({ ...user, totalScore: 105 }), 42);
  assert.deepEqual(sent, [123, 123, 105]);
});
