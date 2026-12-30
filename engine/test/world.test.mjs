// What owl/components/world-contract.md says of the world and its random numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld } from "../world.mjs";
import { makeRandom } from "../random.mjs";

/** A part that writes down what is asked of it. */
function part(name, log = [], picture = true) {
  const p = { log, step: (t, dt) => log.push([name, "step", t, dt]), setOn: (on) => log.push([name, "on", on]), dispose: () => log.push([name, "dispose"]) };
  if (picture) { p.draw = (view) => log.push([name, "draw", view]); p.setDrawn = (on) => log.push([name, "drawn", on]); }
  return p;
}
const count = (log, name, what) => log.filter((l) => l[0] === name && l[1] === what).length;

test("parts step in the order they were added, by one dt, told the time at the start of the step", () => {
  const w = createWorld({ dt: 0.25 }), log = [];
  w.add("b", part("b", log)); w.add("a", part("a", log));
  w.advance(0.5);
  assert.deepEqual(log, [["b", "step", 0, 0.25], ["a", "step", 0, 0.25], ["b", "step", 0.25, 0.25], ["a", "step", 0.25, 0.25]]);
  assert.equal(w.t, 0.5);
});

test("dt is a sixtieth of a second unless set, and the display's rate does not change the steps", () => {
  for (const rate of [24, 30, 59.94, 60, 75, 120, 144]) {
    const w = createWorld(), log = [];
    w.add("a", part("a", log));
    for (let i = 0; i < rate * 100; i++) w.advance(1 / rate);
    assert.ok(Math.abs(log.length - 6000) <= 1, `${rate} a second gave ${log.length} steps in 100 s`);
    assert.ok(log.every((l) => l[3] === 1 / 60));
    assert.equal(w.dropped, 0);
  }
  const w = createWorld();
  for (let i = 1; i <= 100000; i++) { w.advance(1 / 60); assert.equal(Math.round(w.t * 60), i); }
});

test("a world too slow for its clock drops time, counts it and never takes a longer step", () => {
  const w = createWorld({ dt: 0.125 }), log = [];
  w.add("a", part("a", log));
  w.advance(10);
  assert.equal(log.length, 5);
  assert.ok(log.every((l) => l[3] === 0.125));
  assert.equal(w.t + w.dropped, 10);
  const ahead = createWorld({ maxSteps: Infinity });
  ahead.advance(3600);
  assert.equal(ahead.dropped, 0);
  assert.ok(Math.abs(ahead.t - 3600) < 0.02);
  for (const wrong of [NaN, -1, Infinity, undefined]) assert.throws(() => w.advance(wrong), RangeError);
});

test("a part that is off takes no step and is not drawn, and comes back", () => {
  const w = createWorld(), log = [];
  w.add("a", part("a", log));
  w.set("a", false); w.set("a", false);
  assert.equal(w.isOn("a"), false);
  w.advance(1 / 60); w.draw({});
  assert.deepEqual(log, [["a", "on", false]]);
  w.set("a", true);
  w.advance(1 / 60); w.draw({});
  assert.equal(count(log, "a", "step"), 1);
  assert.equal(count(log, "a", "draw"), 1);
});

test("a part that is not drawn keeps stepping, unless it is visual", () => {
  const w = createWorld(), log = [];
  w.add("flow", part("flow", log)); w.add("picture", part("picture", log), { visual: true });
  w.setDrawn("flow", false); w.setDrawn("picture", false);
  assert.equal(w.isDrawn("flow"), false);
  assert.equal(w.isOn("flow"), true);
  w.advance(1 / 60); w.draw({});
  assert.equal(count(log, "flow", "step"), 1);
  assert.equal(count(log, "picture", "step"), 0);
  assert.equal(count(log, "flow", "draw") + count(log, "picture", "draw"), 0);
  w.setDrawn("picture", true);
  w.advance(1 / 60);
  assert.equal(count(log, "picture", "step"), 1);
});

test("the person's switch and the governor's do not undo each other", () => {
  const w = createWorld(), log = [];
  w.add("a", part("a", log));
  w.set("a", false); w.setDrawn("a", false); w.setDrawn("a", true);
  assert.equal(w.isOn("a"), false);
  w.advance(1 / 60); w.draw({});
  assert.deepEqual(log, [["a", "on", false]]);
  w.setDrawn("a", false); w.set("a", true);
  assert.deepEqual(log.slice(1), [["a", "on", true], ["a", "drawn", false]]);
  w.set("a", false); w.setDrawn("a", true); w.set("a", true);
  assert.deepEqual(log.slice(-2), [["a", "on", true], ["a", "drawn", true]]);
});

test("a part with no picture needs no draw, and a wrong part or name is refused by name", () => {
  const w = createWorld();
  w.add("sum", part("sum", [], false));
  w.setDrawn("sum", false); w.set("sum", false); w.set("sum", true); w.draw({});
  assert.throws(() => w.add("sum", part("sum")), /already has a part called sum/);
  assert.throws(() => w.add("x", { step() {} }), /x has no setOn/);
  assert.throws(() => w.add("x", { step() {}, setOn() {}, dispose() {}, draw() {} }), /both draw\(\) and setDrawn\(\)/);
  assert.throws(() => w.set("sea", true), /no part called sea; it has sum/);
});

test("draw hands on the view with the world's time, and dispose goes backwards", () => {
  const w = createWorld({ dt: 0.5 }), log = [], camera = {};
  w.add("a", part("a", log)); w.add("b", part("b", log));
  w.advance(0.75); w.draw({ camera });
  assert.deepEqual(log.filter((l) => l[1] === "draw").map((l) => l[2]), [{ camera, t: 0.5 }, { camera, t: 0.5 }]);
  w.dispose();
  assert.deepEqual(log.slice(-2), [["b", "dispose"], ["a", "dispose"]]);
  assert.throws(() => w.isOn("a"));
});

test("the same seed, switches and inputs give the same state, bit for bit", () => {
  const run = (rate, seed) => {
    const w = createWorld({ seed }), r = w.random.stream("walk");
    let x = 0;
    w.add("walk", { step: (t, dt) => { x += r.range(-1, 1) * dt * Math.sin(t); }, setOn() {}, dispose() {} });
    for (let i = 0; w.t < 20; i++) { if (i === rate) w.set("walk", false); if (i === rate + 1) w.set("walk", true); w.advance(1 / 60); }
    return x;
  };
  assert.equal(run(50, 3), run(50, 3));
  assert.notEqual(run(50, 3), run(50, 4));
});

test("random numbers are these ones, everywhere and from now on", () => {
  const r = makeRandom(7, "grass");
  assert.deepEqual([r.next(), r.next(), r.next()].map((x) => x * 4294967296), [2718591242, 1474437479, 2424069940]);
});

test("random numbers are level from 0 to 1, and range from a to b", () => {
  for (const seed of [0, 1, -3, 0.5, "a word"]) {
    const r = makeRandom(seed), bins = new Array(10).fill(0);
    let last = 0, together = 0;
    for (let i = 0; i < 100000; i++) { const x = r.next(); assert.ok(x >= 0 && x < 1); bins[Math.floor(x * 10)]++; together += (x - 0.5) * (last - 0.5); last = x; }
    for (const b of bins) assert.ok(Math.abs(b - 10000) < 450, `${seed}: ${bins}`);
    assert.ok(Math.abs(together / 100000) < 0.002);
    for (let i = 0; i < 1000; i++) { const x = r.range(-2, 5); assert.ok(x >= -2 && x < 5); }
  }
  assert.throws(() => makeRandom(), /needs a seed/);
});

test("a named stream does not depend on the others or on what was drawn before it", () => {
  const a = makeRandom(1), b = makeRandom(1);
  for (let i = 0; i < 5; i++) a.next();
  a.stream("smoke").next();
  assert.equal(a.stream("sparks").next(), b.stream("sparks").next());
  assert.equal(makeRandom(1, "sparks").next(), b.stream("sparks").next());
  const starts = new Set(["a", "b", "ab", "a,b", ""].map((n) => b.stream(n).next()));
  starts.add(b.stream("a").stream("b").next()); starts.add(b.next());
  assert.equal(starts.size, 7);
});
