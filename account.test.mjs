import { syncStore } from "./account.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
test("first login, restore from another browser, conflict resolution, guest separation", async () => {
  let row = null;
  const api = {
    from() {
      let change,
        conditions = {};
      return {
        select() {
          return this;
        },
        eq(k, v) {
          conditions[k] = v;
          return this;
        },
        update(v) {
          change = v;
          return this;
        },
        insert(v) {
          change = v;
          return this;
        },
        async maybeSingle() {
          if (conditions.revision && conditions.revision !== row.revision)
            return { data: null };
          if (change)
            row = { ...row, ...change, revision: change.revision ?? 1 };
          return { data: row };
        },
      };
    },
  };
  const device = () => {
    let data = null;
    return syncStore(
      api,
      "user",
      { getItem: () => data, setItem: (_, v) => (data = v) },
      () => {},
    );
  };
  const a = device(),
    b = device();
  const guest = { name: "אור", artists: [], totalScore: 0 };
  await a.load(guest);
  await a.flush();
  await a.save({ ...guest, totalScore: 700 });
  const restored = await b.load({ name: "Guest" });
  assert.equal(restored.totalScore, 700);
  assert.equal(restored.name, "אור");
  await b.save({ ...restored, name: "עדן" });
  await a.save({ ...guest, totalScore: 900 });
  assert.equal(row.profile.name, "עדן");
  assert.equal(a.resolve(false).name, "עדן");
  assert.equal(guest.totalScore, 0);
});

import { identity } from "./supabase/functions/tunify-register/identity.mjs";
test("username normalization for password login", () => {
  assert.equal(identity("  Play_123 "), identity("play_123"));
  assert.notEqual(identity("מוזיקה"), identity("מוסיקה"));
  assert.match(identity("ש".repeat(18)), /^[a-z2-7]{1,64}@tunify\.invalid$/);
  for (const name of ["xy", "a@b.c", "a b", "ש".repeat(19)])
    assert.equal(identity(name), null);
});
