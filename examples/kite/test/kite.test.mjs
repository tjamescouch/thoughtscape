// The invariants of examples/kite/product.md that do not need sel to check.
// check.mjs covers the ones that do: that the browser's maths matches the sel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kite, fly, frame, ripple, hold, SPEED, CLEAR } from "../kite.mjs";
import { ground, wmag, cloud, wx, wy, wz } from "../../../engine/field.mjs";

const hand = (x, z) => [x, ground(x, z) + 1.7, z];
const run = (want, steps = 300, dt = 1 / 60) => {
  let h = hand(22, 14), pos = hold([24, ground(24, 16) + 25, 16], h, 36), t = 0;
  const len = 36, seen = [], clear = [], walked = [];
  for (let i = 0; i < steps; i++) {
    t += dt;
    const was = h;
    h = hand(22 + 10 * Math.sin(t * 0.4), 14 + 8 * Math.cos(t * 0.3));     // you walk about the hill
    walked.push(Math.hypot(h[0] - was[0], h[1] - was[1], h[2] - was[2]));
    pos = fly(pos, kite(h, len, t, want, pos), h, len, dt);
    seen.push([...pos]);
    clear.push(pos[1] - ground(pos[0], pos[2]));
    const d = Math.hypot(pos[0] - h[0], pos[1] - h[1], pos[2] - h[2]);
    assert.ok(d <= len + 1e-9, `the string stretched to ${d.toFixed(3)} m`);
  }
  return { pos, seen, clear, walked, t };
};

test("the kite stays on its string and clear of the ground", () => {
  for (const want of [1, -1]) {
    const { clear } = run(want);
    assert.ok(Math.min(...clear) >= CLEAR - 1e-6, `it came within ${Math.min(...clear).toFixed(2)} m of the hill`);
  }
});

test("the kite flies at no more than its own speed; only the string pulls it faster", () => {
  const { seen, walked } = run(1), dt = 1 / 60;
  for (let i = 1; i < seen.length; i++) {
    const d = Math.hypot(seen[i][0] - seen[i - 1][0], seen[i][1] - seen[i - 1][1], seen[i][2] - seen[i - 1][2]);
    assert.ok(d <= SPEED * dt + walked[i] + 1e-9, `it moved ${d.toFixed(3)} m in one step while the hand moved ${walked[i].toFixed(3)} m`);
  }
});

test("the same start and the same inputs give the same flight every time", () => {
  assert.deepEqual(run(1).seen, run(1).seen);
});

test("one english word changes where it goes", () => {
  const a = run(1), b = run(-1);
  assert.ok(wmag(...a.pos, a.t) > wmag(...b.pos, b.t) + 1,
    "the strongest should sit in more wind than the calmest");
  assert.ok(Math.hypot(a.pos[0] - b.pos[0], a.pos[1] - b.pos[1], a.pos[2] - b.pos[2]) > 10,
    "they should not end up in the same place");
});

test("the wind never blows into the hill: at the ground the flow follows the slope", () => {
  for (const [x, z] of [[20, 20], [35, 25], [55, 40], [40, 12], [70, 60]]) {
    const y = ground(x, z) + 0.05, e = 0.01;
    const up = wy(x, y, z, 2), into = wx(x, y, z, 2) * (ground(x + e, z) - ground(x - e, z)) / (2 * e)
      + wz(x, y, z, 2) * (ground(x, z + e) - ground(x, z - e)) / (2 * e);
    assert.ok(up >= into - 1e-6, `at ${x},${z} the air was going into the slope`);
  }
});

test("cloud water is never negative, and there is cloud to see", () => {
  let most = 0;
  for (let x = -20; x <= 120; x += 10) for (let z = -20; z <= 120; z += 10) for (const y of [80, 104, 128]) {
    const c = cloud(x, y, z, 6);
    assert.ok(c >= 0, `cloud was ${c} at ${x},${y},${z}`);
    most = Math.max(most, c);
  }
  assert.ok(most > 0.2, `the thickest cloud anywhere was only ${most.toFixed(3)}`);
});

test("the sail faces the wind and ripples without tearing", () => {
  const h = hand(22, 14), pos = [30, ground(30, 20) + 30, 20];
  const f = frame(pos, h, 3);
  const w = [wx(...pos, 3), wy(...pos, 3), wz(...pos, 3)], wl = Math.hypot(...w);
  for (let i = 0; i < 3; i++) assert.ok(Math.abs(f.face[i] - w[i] / wl) < 1e-12, "the sail should face into the wind");
  for (let u = -1; u <= 1; u += 0.25) for (let v = -1; v <= 1; v += 0.25) {
    assert.ok(Math.abs(ripple(u, v, f.speed, 2.5)) < 0.35, "the sail billowed further than it is wide");
  }
});

test("the browser's search names the exact lines of kite.sel", () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), "utf8");
  const plain = (s) => s.replace(/^\s*(--.*|\*)/gm, " ").replace(/\s+/g, " ").trim();
  assert.ok(plain(read("../kite.mjs")).includes(`sel: ${plain(read("../kite.sel"))}`));
});
