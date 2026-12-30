// The fixed time step and the string, from owl/constraints.md and owl/components/kite-selection-world.md.
import { test } from "node:test";
import assert from "node:assert/strict";
import { start, step, clock, waitsForKite, STEP } from "../flight.mjs";
import { string } from "../kite.mjs";
import { ground } from "../../../engine/field.mjs";

const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// what the player does, in milliseconds from the first frame
const PLAYED = [[103, "ArrowUp", 1], [611.3, "]", 1], [905, "ArrowUp", 0], [1202.7, "s", 1], [1300, "ArrowRight", 1], [1700, "]", 0], [2100, "[", 1], [2406.1, "ArrowRight", 0]];

/** Play it on a display: frames at these times. Returns the world after exactly 3 s of steps. */
function play(frames) {
  const w = start(), keys = new Set(), from = 5000.123, todo = [...PLAYED];
  let end = null;
  const c = clock(() => { if (w.n < 3 / STEP) step(w, keys); if (w.n === 3 / STEP) end ??= structuredClone(w); });
  for (const at of frames) {
    while (todo.length && todo[0][0] <= at) {                  // a page hears of a key before the frame that follows it
      const [when, key, down] = todo.shift();
      c.at(from + when, () => { if (key === "s") w.want = -w.want; else if (down) keys.add(key); else keys.delete(key); });
    }
    c.frame(from + at);
  }
  return end;
}
const every = (ms) => Array.from({ length: Math.ceil(3100 / ms) }, (_, i) => i * ms);

test("the same keys give the same flight on any display", () => {
  const at60 = play(every(1000 / 60));
  assert.ok(at60 && gap(at60.hand, start().hand) > 10, "nobody walked");
  for (const hz of [30, 75, 144, 240]) assert.deepEqual(play(every(1000 / hz)), at60, `${hz} Hz`);
  let seed = 4; const uneven = [0];
  while (uneven.at(-1) < 3100) uneven.push(uneven.at(-1) + 3 + ((seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648) * 40);
  assert.deepEqual(play(uneven), at60, "uneven frames");
});

test("a stalled display slows the world and never lengthens the step", () => {
  let n = 0;
  const c = clock(() => n++);
  c.frame(0); c.frame(10_000);
  assert.ok(n >= 5 && n <= 6, `${n} steps after a ten second stall`);
  const then = n;
  c.frame(10_050);
  assert.equal(n - then, 6, "it did not carry on at its own pace");
});

test("a key tapped across a stall does not stick", () => {
  // frames at 60 a second, then nothing for 300 ms. the page may hear of the release before or after the frame that ends it
  for (let down = 2; down < 300; down += 7) for (const heard of ["before", "after"]) {
    const keys = new Set(), w = start(), c = clock(() => step(w, keys)), stall = 60 * (1000 / 60);
    for (let i = 0; i <= 60; i++) c.frame(i * 1000 / 60);
    const release = () => c.at(stall + Math.min(299, down + 80), () => keys.delete("ArrowUp")), from = w.hand;
    c.at(stall + down, () => keys.add("ArrowUp"));
    if (heard === "before") release();
    c.frame(stall + 300);
    if (heard === "after") release();
    for (let i = 1; i <= 30; i++) c.frame(stall + 300 + i * 1000 / 60);
    assert.equal(keys.size, 0, `pressed ${down} ms into the stall, heard ${heard}: still held`);
    assert.ok(gap(w.hand, from) < 5, `pressed ${down} ms into the stall, heard ${heard}: walked ${gap(w.hand, from).toFixed(1)} m`);
  }
});

test("keys held to walk and reel never bury the kite", () => {
  const plan = [[["]", "ArrowRight"], 1.5], [[], 1], [["[", "ArrowRight"], 2]], w = start({ want: -1 });
  for (const [held, seconds] of plan) for (let i = 0; i < seconds / STEP; i++) {
    step(w, new Set(held));
    const up = w.pos[1] - ground(w.pos[0], w.pos[2]);
    assert.ok(up >= 9.5 - 1e-6, `${up.toFixed(2)} m above the ground at ${w.t.toFixed(2)} s`);
    assert.ok(gap(w.pos, w.hand) <= w.len + 1e-9, "the string stretched");
  }
});

test("the page says when the string waits for the kite, after 0.3 s and until it moves", () => {
  // letting out from a short string while walking, and reeling in while walking
  for (const [from, held] of [[{ len: 8 }, ["]", "ArrowUp"]], [{ len: 60 }, ["[", "ArrowUp", "ArrowLeft"]]]) {
    const w = start(from), keys = new Set(held);
    let still = 0, said = 0;
    for (let i = 0; i < 2 / STEP; i++) {
      const was = w.len;
      step(w, keys);
      still = w.len === was ? still + STEP : 0;
      if (Math.abs(still - 0.3) > STEP / 2) assert.equal(waitsForKite(w), still > 0.3, `${held}: still for ${still.toFixed(3)} s`);
      if (waitsForKite(w)) said++;
    }
    assert.ok(said > 0.5 / STEP, `${held}: the string never waited, so this tested nothing`);
  }
  const w = start({ len: 8 });
  for (let i = 0; i < 1 / STEP; i++) step(w, new Set(["]", "ArrowUp"]));
  assert.ok(waitsForKite(w));
  step(w, new Set(["ArrowUp"]));
  assert.equal(waitsForKite(w), false, "the key was let go");
});

test("a string that is not asked to move, or is at its end, is not waiting", () => {
  for (const [len, held] of [[36, ["ArrowUp"]], [36, ["[", "]"]], [8, ["["]], [70, ["]"]], [36, ["["]]]) {
    const w = start({ len });
    for (let i = 0; i < 1 / STEP; i++) { step(w, new Set(held)); assert.equal(waitsForKite(w), false, `${len} m, ${held}`); }
  }
});

test("the string is a catenary as long as it was let out", () => {
  const far = 2000, hand = [far, 50, far];                      // away from the hill, so nothing for it to lie on
  for (const [to, len] of [[[20, 25, 5], 36], [[20, 25, 5], 32.41], [[3, 30, 0], 36], [[-20, -8, 9], 30], [[0, 10, 0], 14], [[30, 0, 0], 30.0001]]) {
    const kite = [far + to[0], 50 + to[1], far + to[2]], n = 2001, p = string(hand, kite, len, n);
    assert.deepEqual([p[0], p[n - 1]], [hand, kite]);
    let long = 0;
    for (let i = 1; i < n; i++) long += gap(p[i], p[i - 1]);
    assert.ok(Math.abs(long - len) < 1e-3 * len, `${long.toFixed(3)} m of string drawn where ${len} was out`);
    // a hanging string's slope changes evenly along its length: its tension across is the same everywhere
    if (Math.hypot(to[0], to[2]) < 1) continue;
    const slope = (i) => (p[i + 1][1] - p[i - 1][1]) / Math.hypot(p[i + 1][0] - p[i - 1][0], p[i + 1][2] - p[i - 1][2]);
    const bend = [200, 700, 1200, 1700].map((i) => slope(i + 100) - slope(i));
    for (const b of bend) assert.ok(b > 0 && Math.abs(b - bend[0]) < 0.01 * bend[0] + 1e-6, `it bends by ${bend}`);
  }
});

test("a taut string is straight, and a slack one lies on the grass and not in the hill", () => {
  const hand = [22, ground(22, 14) + 1.7, 14], up = [22, hand[1] + 20, 34];
  const taut = string(hand, up, gap(hand, up), 9);
  taut.forEach((p, i) => assert.ok(gap(p, hand.map((v, j) => v + (up[j] - v) * i / 8)) < 1e-9));
  const slack = string(hand, up, 70, 48).slice(1, -1), above = slack.map((p) => p[1] - ground(p[0], p[2]));
  assert.ok(Math.min(...above) >= 0.05 - 1e-9 && Math.min(...above) < 0.06, `lowest ${Math.min(...above)}`);
});
