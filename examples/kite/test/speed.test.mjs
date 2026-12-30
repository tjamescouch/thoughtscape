// The speed test of owl/components/kite-selection-world.md: what it calls smooth, and when it starts again.
import { test } from "node:test";
import assert from "node:assert/strict";
import { judge, words, speedTest, autopilot, wants, WARM, RUN } from "../speed.mjs";
import { start, step } from "../flight.mjs";

const frames = (hz, n = 20 * hz) => Array(n).fill(1000 / hz);

test("smooth is at least 58 frames a second with at most 1% over 33 ms", () => {
  for (const hz of [58, 60, 75, 120]) assert.equal(judge(frames(hz)).smooth, true, `${hz} Hz`);
  for (const hz of [30, 41, 57]) assert.equal(judge(frames(hz)).smooth, false, `${hz} Hz`);
  const mixed = (late) => [...Array(1000 - late).fill(1000 / 120), ...Array(late).fill(50)];
  assert.equal(judge(mixed(10)).smooth, true);
  assert.equal(judge(mixed(11)).smooth, false, "fast on the whole, but more than 1% were late");
});

test("one freeze of more than 250 ms is not smooth, however fast the rest", () => {
  const froze = (ms) => judge([...frames(60), ms]);
  assert.equal(froze(250).smooth, true);
  assert.equal(froze(251).smooth, false);
  assert.match(words(froze(567), "", "").line, /^Not smooth: \d+ frames a second$/);
  assert.ok(froze(567).fps >= 58, "it was the rate that failed it, not the freeze");
});

test("the result reads as one plain line, and names a 30 a second limit only when it looks like one", () => {
  assert.equal(words(judge(frames(60)), "", "").line, "Smooth: 60 frames a second");
  assert.equal(words(judge(frames(41)), "", "").line, "Not smooth: 41 frames a second");
  const says30 = (gaps) => /low-power/.test(words(judge(gaps), "", "").small.join(" "));
  assert.equal(says30(frames(30)), true);
  assert.match(words(judge(frames(30)), "", "").small.join(" "), /or the page is too slow for this machine/);
  assert.equal(says30(frames(41)), false);
  assert.equal(says30(Array.from({ length: 600 }, (_, i) => (i % 2 ? 16.7 : 50))), false, "30 on average, but struggling");
  assert.match(words(judge(frames(60)), "1280 x 800", "Some GPU").small.at(-1), /1280 x 800.*Some GPU/);
  assert.doesNotMatch(words(judge(frames(60)), "1280 x 800", null).small.at(-1), /Graphics/);
});

test("the warm-up does not count, and a hidden tab starts it again", () => {
  const t = speedTest();
  let now = 500, seen;
  const run = (seconds, gap) => { for (const end = now + seconds * 1000; now < end; now += gap) seen = t.frame(now); };
  run(WARM - 0.5, 400);                                       // slow while it loads
  run(RUN, 1000 / 60);
  assert.ok(seen.left > 0, "it finished early");
  t.restart(); now += 60_000;                                // hidden for a minute
  run(WARM - 0.5, 400);
  run(RUN, 1000 / 60);
  assert.ok(seen.left > 0, "the time before it was hidden still counted");
  run(1.5, 1000 / 60);
  assert.equal(seen.verdict.smooth, true, JSON.stringify(seen.verdict));
  assert.equal(seen.verdict.fps, 60);
});

test("the test flies the kite about by itself", () => {
  const w = start(), went = new Set(), lens = new Set();
  while (w.t < WARM + RUN) { w.want = wants(w.t); step(w, autopilot(w.t)); went.add(`${w.hand[0] > 30}${w.hand[2] > 30}`); lens.add(w.len > 50); }
  assert.ok(went.size >= 3 && lens.size === 2, "it hardly moved");
});
