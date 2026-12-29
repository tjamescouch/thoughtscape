// The invariants of worlds/kite/product.md that do not need sel to check.
// check.mjs covers the one that does: that sel.mjs agrees with wind.sel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { kite, fly, wind, hill, SPEED } from "../sel.mjs";

const run = (want, steps = 400, dt = 1 / 60) => {
  let pos = [20, 10], hand = [20, 10], t = 0, maxStretch = 0;
  const len = 22, seen = [];
  for (let i = 0; i < steps; i++) {
    t += dt;
    hand = [20 + 10 * Math.sin(t * 0.4), 10 + 6 * Math.cos(t * 0.3)];   // the hand walks about
    pos = fly(pos, kite(hand[0], hand[1], len, t, want, pos), dt);
    maxStretch = Math.max(maxStretch, Math.hypot(pos[0] - hand[0], pos[1] - hand[1]) - len);
    seen.push([...pos]);
  }
  return { pos, maxStretch, seen };
};

test("the kite is never further from the hand than the string is long", () => {
  for (const want of [1, -1]) assert.ok(run(want).maxStretch <= 1e-9, `stretched by ${run(want).maxStretch} m`);
});

test("the same start and the same inputs give the same flight every time", () => {
  assert.deepEqual(run(1).seen, run(1).seen);
});

test("the kite never moves faster than its own speed", () => {
  const { seen } = run(1), dt = 1 / 60;
  for (let i = 1; i < seen.length; i++) {
    const d = Math.hypot(seen[i][0] - seen[i - 1][0], seen[i][1] - seen[i - 1][1]);
    assert.ok(d <= SPEED * dt + 1e-9, `moved ${d} m in one step`);
  }
});

test("one english word changes where it goes: strongest and calmest end up apart", () => {
  const a = run(1).pos, b = run(-1).pos;
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 20, "the two wants should not land in the same place");
  assert.ok(wind(a[0], a[1], 400 / 60) > wind(b[0], b[1], 400 / 60), "strongest should sit in more wind than calmest");
});

test("the wind is strongest on the hill, and the hill is 60 m tall at its top", () => {
  assert.equal(hill(40, 30), 60);
  assert.ok(wind(40, 30, 0) > wind(0, 0, 0));
});
