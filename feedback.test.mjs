import test from "node:test";
import assert from "node:assert/strict";
import { musicLevel } from "./feedback.mjs";
test("music stays audible under result cue and recovers within 410ms", () => {
  assert.equal(musicLevel(0), 1);
  assert.equal(musicLevel(410), 1);
  assert.equal(musicLevel(2000), 1);
  for (let ms = 1; ms <= 410; ms++) {
    const previous = musicLevel(ms - 1),
      value = musicLevel(ms);
    assert.ok(value >= 0.18 && value <= 1);
    assert.ok(Math.abs(value - previous) < 0.024);
    if (ms < 55) assert.ok(value <= previous);
    else if (ms <= 155) assert.equal(value, 0.18);
    else assert.ok(value >= previous);
  }
});
