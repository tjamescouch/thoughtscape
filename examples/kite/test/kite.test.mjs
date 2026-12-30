// The invariants of owl/components/kite-selection-world.md that do not need sel to check.
// check.mjs covers the ones that do: that the browser's maths matches the sel.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kite, fly, frame, ripple, hold, pull, SPEED, CLEAR, LOW } from "../kite.mjs";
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
    pos = fly(pos, kite(h, len, t, want, pos), h, len, dt, was);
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

// ---- the string, the floor and the step, together ----
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const clearance = (p) => p[1] - ground(p[0], p[2]);
const dice = (seed) => () => ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648);

test("every choice is inside the string and clear of the hill", () => {
  const rnd = dice(3), cases = [[hand(22, 14), 36, 0, 1], [hand(22, 14), 36, 0, -1]];   // the page's own start first
  for (let i = 0; i < 400; i++) cases.push([hand(rnd() * 100, rnd() * 100), [10.4, 20, 36, 70][i % 4], rnd() * 60, i % 8 < 4 ? 1 : -1]);
  for (const [h, len, t, want] of cases) {
    const p = kite(h, len, t, want), at = `hand ${h.map((v) => v.toFixed(1))}, ${len} m of string`;
    assert.ok(gap(p, h) <= len + 1e-9, `${at}: the string stretched by ${(gap(p, h) - len).toFixed(3)} m`);
    assert.ok(clearance(p) >= CLEAR - 1e-6, `${at}: it chose a point ${clearance(p).toFixed(2)} m above the hill`);
  }
});

test("on a string too short for clear air the kite goes to the end of it, straight above the hand", () => {
  for (const [x, z] of [[22, 14], [43, 23], [60, 40]]) for (const want of [1, -1]) {
    const h = hand(x, z), len = 9;
    let pos = kite(h, 10.4, 0, want);
    for (let i = 0; i < 180; i++) {
      const next = fly(pos, kite(h, len, 0, want, pos), h, len, 1 / 60);
      assert.ok(gap(next, h) <= len + 1e-9);
      if (i) assert.ok(gap(next, pos) <= SPEED / 60 + 1e-9);
      pos = next;
    }
    assert.ok(gap(pos, [h[0], h[1] + len, h[2]]) < 1e-9, `it settled at ${pos}, not above ${h}`);
  }
});

test("standing still, all three limits hold on every step and the kite gets where it is going", () => {
  const rnd = dice(9), dt = 1 / 60;
  for (let n = 0; n < 60; n++) {
    const h = hand(rnd() * 100, rnd() * 100), len = [15, 36, 70][n % 3], t = rnd() * 60, want = n % 2 ? 1 : -1;
    const goal = kite(h, len, t, want);
    let pos = kite(h, len, t, -want), i = 0;                    // it was after the other wind
    for (; i < 60 * 40 && gap(pos, goal) > 1e-3; i++) {
      const next = fly(pos, goal, h, len, dt);
      assert.ok(gap(next, h) <= len + 1e-9, "the string stretched");
      assert.ok(gap(next, pos) <= SPEED * dt + 1e-9, `it moved ${gap(next, pos).toFixed(3)} m in one step`);
      assert.ok(clearance(next) >= CLEAR - 1e-6, `it came within ${clearance(next).toFixed(2)} m of the hill`);
      pos = next;
    }
    assert.ok(gap(pos, goal) <= 1e-3, `from ${h.map((v) => v.toFixed(1))} on ${len} m it stuck ${gap(pos, goal).toFixed(2)} m short`);
  }
});

/** Fly while keys are held, as the page does. `at` sees every step: before, after, and what was asked for. */
function strain(plan, { want = 1, from = [22, 14], len = 36, dt = 1 / 60 }, at) {
  const to = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  let h = hand(...from), pos = kite(h, len, 0, want), t = 0;
  for (const [dx, dz, dl, seconds] of plan) for (let i = 0; i < Math.round(seconds / dt); i++) {
    const was = h, before = pos, had = len, wish = to(len + dl * 22 * dt, 8, 70);
    const walk = (k) => hand(to(was[0] + dx * 22 * dt * k, 0, 100), to(was[2] + dz * 22 * dt * k, 0, 100));
    t += dt;
    [h, len] = pull(before, had, walk, wish, dt);
    pos = fly(before, kite(h, len, t, want, before), h, len, dt, was);
    const told = JSON.stringify(plan);
    assert.ok(gap(pos, h) <= len + 1e-9, `${told}: the string stretched by ${(gap(pos, h) - len).toFixed(3)} m`);
    assert.ok(gap(pos, before) <= SPEED * dt + gap(h, was) + 1e-9, `${told}: it moved ${gap(pos, before).toFixed(3)} m in a step`);
    assert.ok(clearance(pos) >= LOW - 1e-6, `${told}: it was ${clearance(pos).toFixed(2)} m above the ground`);
    at?.({ before, pos, was, h, had, len, wish, dt, allowed: SPEED * dt + gap(h, was), walked: gap(h, was), asked: gap(walk(1), was) });
  }
}

test("walking and reeling with keys held, the kite is never near the ground and the string never stretches", () => {
  let held = 0;
  // the plan that once buried it: let out walking right, wait, reel in walking right, after the calmest wind
  strain([[1, 0, 1, 1.5], [0, 0, 0, 1], [1, 0, -1, 2]], { want: -1 });
  for (const want of [1, -1]) for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (const back of [1, -1]) for (const first of [1, -1])
    strain([[x, z, first, 1.5], [x * back, z * back, -1, 2]], { want }, (s) => { if (s.wish < s.had && s.len > s.wish + 1e-9) held++; });
  assert.ok(held > 0, "the string never had to wait for the kite");
});

test("only walking brings the kite under 12 m, and then it is as clear as it could be", () => {
  const rnd = dice(21);
  let low = 0, shortest = 99;
  for (let n = 0; n < 12; n++) {
    const plan = Array.from({ length: 6 }, () => [...[0, 0, 0].map(() => Math.floor(rnd() * 3) - 1), 0.67]);
    strain(plan, { want: n % 2 ? 1 : -1, from: [rnd() * 100, rnd() * 100], len: 11 + rnd() * 59 }, ({ before, pos, h, len, walked, allowed }) => {
      if (h[1] + len < ground(h[0], h[2]) + CLEAR || clearance(pos) >= CLEAR - 1e-6) return;
      low++;
      assert.ok(walked > 0 || clearance(before) < CLEAR, "it went low with the hand still");
      for (let k = 0; k < 400; k++) {                          // no point it could have reached is clearer
        const d = [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], r = allowed * Math.cbrt(rnd()) / Math.hypot(...d);
        const p = before.map((v, j) => v + d[j] * r);
        if (gap(p, h) <= len) assert.ok(clearance(p) <= clearance(pos) + 1e-3, `it stayed at ${clearance(pos).toFixed(3)} m with ${clearance(p).toFixed(3)} m in reach`);
      }
    });
  }
  assert.ok(low > 0, "nothing was put to the test");
  // reeling alone never does: in to 8 m, where 12 m is out of reach, and out again
  strain([[0, 0, -1, 5], [0, 0, 1, 3]], {}, ({ pos, h, len }) => {
    if (h[1] + len >= ground(h[0], h[2]) + CLEAR) assert.ok(clearance(pos) >= CLEAR - 1e-6, `${clearance(pos).toFixed(2)} m on ${len.toFixed(2)} m of string`);
    shortest = Math.min(shortest, len);
  });
  assert.ok(shortest < 8 + 1e-9, `it only came in to ${shortest.toFixed(2)} m`);
});

test("a slack string reels at full speed, a taut one as fast as the kite flies", () => {
  const dt = 1 / 60, h = hand(43, 23), up = [h[0], h[1] + 40, h[2]], still = () => h;
  assert.equal(pull(up, 60, still, 60 - 22 * dt, dt)[1], 60 - 22 * dt);
  const taut = pull(up, 40, still, 40 - 22 * dt, dt)[1];
  assert.ok(Math.abs(40 - taut - SPEED * dt) < 1e-3, `${((40 - taut) / dt).toFixed(2)} m/s`);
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
