// What owl/components/world-contract.md says of the world and its random numbers.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createWorld, DAYLIGHT, PHASES } from "../world.mjs";
import { makeRandom } from "../random.mjs";

/** A part that writes down what is asked of it. */
function part(name, log = [], picture = true, phase = "effects") {
  const p = { phase, log, step: (t, dt) => log.push([name, "step", t, dt]), setOn: (on) => log.push([name, "on", on]), dispose: () => log.push([name, "dispose"]) };
  if (picture) { p.draw = (view) => log.push([name, "draw", view]); p.setDrawn = (on) => log.push([name, "drawn", on]); }
  return p;
}
const count = (log, name, what) => log.filter((l) => l[0] === name && l[1] === what).length;

test("parts step by one dt, told the time at the start of the step, by phase and then by name", () => {
  const w = createWorld({ dt: 0.25, seed: 9 }), log = [], b = part("b", log, true, "terrain");
  assert.equal(w.add("a", part("a", log)).phase, "effects"); assert.equal(w.add("b", b), b);
  assert.equal(w.dt, 0.25); assert.equal(w.seed, 9);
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
  for (const dt of [0, -1, NaN, Infinity]) assert.throws(() => createWorld({ dt }), /dt must be/);
  for (const maxSteps of [0, 0.5, 2.5, -1, NaN]) assert.throws(() => createWorld({ maxSteps }), /maxSteps must be a whole number/);
});

test("a time that is whole steps but for rounding is whole steps", () => {
  const w = createWorld({ dt: 0.1 });
  w.advance(0.3);                                          // 0.3 / 0.1 is 2.9999999999999996
  assert.equal(Math.round(w.t * 10), 3);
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
  w.setDrawn("flow", false); w.setDrawn("picture", false); w.setDrawn("flow", false);
  assert.equal(count(log, "flow", "drawn"), 1);            // told once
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
  assert.throws(() => w.add("x", part("x", [], true, "sea")), /x needs a phase, one of view, terrain, air, water, flight, effects, not sea/);
  assert.throws(() => w.add("a/b", part("x")), /without a \//);
  assert.throws(() => w.add("x", { ...part("x"), height: () => 0 }), /give it to createWorld/);
  assert.throws(() => w.add("x", { ...part("x"), surface: () => 0 }), /the world needs a ground/);
  assert.throws(() => createWorld({ ground: {} }), /ground needs height/);
  assert.throws(() => w.set("sea", true), /no part called sea; it has sum/);
});

test("draw hands on the view with the world's time, and dispose goes backwards", () => {
  const w = createWorld({ dt: 0.5 }), log = [], camera = {};
  w.add("a", part("a", log)); w.add("b", part("b", log));
  w.advance(0.75); w.draw({ camera, t: 99, blend: 99 });
  assert.deepEqual(log.filter((l) => l[1] === "draw").map((l) => l[2]), [{ camera, t: 0.25, blend: 0.5 }, { camera, t: 0.25, blend: 0.5 }]);
  w.dispose();
  assert.deepEqual(log.slice(-2), [["b", "dispose"], ["a", "dispose"]]);
  assert.throws(() => w.isOn("a"));
});

test("what is drawn moves evenly on every display: a stepped part and one worked out from view.t agree", () => {
  for (const rate of [24, 59.94, 60, 144]) {
    const w = createWorld();
    let before = 0, after = 0, shown;
    w.add("clock", { phase: "flight", step: (t, dt) => { before = after; after = t + dt; }, setOn() {}, setDrawn() {}, dispose() {},
      draw: ({ t, blend }) => { shown = t; if (w.t > 0) assert.ok(Math.abs(before + blend * (after - before) - t) < 1e-9); } });
    w.draw({});
    assert.equal(shown, -w.dt, "before the first step");
    for (let i = 1; i <= 500; i++) {
      w.advance(1 / rate); w.draw({});
      assert.ok(Math.abs(shown - (i / rate - w.dt)) < 1e-6, `${rate} a second: picture ${i} shows ${shown}`);
    }
  }
});

test("off then on goes on from the kept state, and no time has passed for the part", () => {
  const w = createWorld({ dt: 0.25 });
  let age = 0;
  const seen = [];
  w.add("a", { phase: "air", step: (t, dt) => { age += dt; seen.push(t); }, setOn() {}, dispose() {} });
  w.advance(0.5); w.set("a", false); w.advance(1); w.set("a", true);
  assert.equal(age, 0.5);
  w.advance(0.25);
  assert.equal(age, 0.75);
  assert.deepEqual(seen, [0, 0.25, 1.5], "t is the world's");
});

test("the same seed, switches and inputs give the same state, bit for bit", () => {
  const run = (rate, seed) => {
    const w = createWorld({ seed });
    let x = 0;
    w.add("walk", (random) => ({ phase: "flight", step: (t, dt) => { x += random.range(-1, 1) * dt * Math.sin(t); }, setOn() {}, dispose() {} }));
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
    const some = Array.from({ length: 1000 }, () => r.range(-2, 5));
    assert.ok(Math.min(...some) >= -2 && Math.min(...some) < -1.9 && Math.max(...some) < 5 && Math.max(...some) > 4.9);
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

test("every part gets random numbers of its own, whatever the order and whatever it calls them", () => {
  const draw = (names) => {
    const w = createWorld({ seed: 3 }), got = {};
    for (const name of names) w.add(name, (random) => { got[name] = [random.next(), random.range(0, 1), random.stream("puffs").next()]; return part(name); });
    return got;
  };
  const one = draw(["smoke", "steam"]);
  assert.deepEqual(one, draw(["steam", "smoke"]));
  assert.equal(new Set(Object.values(one).flat()).size, 6);
  assert.equal(one.smoke[2], makeRandom(3).stream("smoke/puffs").next());
});

const GROUND = { height: (x, z) => 0.1 * x - z };

/** One of everything that is handed between parts, each giving something no absent part would. */
const givesAll = (phase = "water") => ({
  ...part("all", [], true, phase), k: 7,
  surface() { return this.k; }, depth: () => 7, isWet: () => true, rise: () => 7, shade: () => 0.7, sight: () => ({ range: 7 }),
  drag: () => 7, lift: () => 7, shedding: () => 7,
  flow: (x, z, out) => { out[0] = out[1] = 7; return out; }, wind: (x, y, z, t, out) => { out.fill(7); return out; },
  sun: (t, out) => { out.fill(7); return out; }, shakeOffset: (out) => { out.fill(7); return out; },
});
const ask = (p) => ({
  surface: p.surface(3, 1), depth: p.depth(3, 1), isWet: p.isWet(3, 1), rise: p.rise(1, 2, 3, 4), shade: p.shade(3, 1), sight: p.sight(4),
  drag: p.drag(), lift: p.lift(), shedding: p.shedding(), flow: p.flow(3, 1, [9, 9]), wind: p.wind(1, 2, 3, 4, [9, 9, 9]),
  sun: p.sun(4, [9, 9, 9]), shakeOffset: p.shakeOffset([9, 9, 9]),
});
const NOTHING = {
  surface: 0.1 * 3 - 1, depth: 0, isWet: false, rise: 0, shade: 0, sight: null, drag: 0, lift: 0, shedding: 0,
  flow: [0, 0], wind: [0, 0, 0], sun: DAYLIGHT, shakeOffset: [0, 0, 0],
};

test("a part that is off is absent: all it hands out says so, even to one who had it before", () => {
  const w = createWorld({ ground: GROUND }), all = givesAll(), there = ask(all);
  for (const key of Object.keys(NOTHING)) assert.notDeepEqual(there[key], NOTHING[key], key);
  w.add("all", all);
  const kept = all.surface;
  assert.deepEqual(ask(all), there);
  w.set("all", false);
  assert.deepEqual(ask(all), NOTHING);
  assert.equal(kept(3, 1), NOTHING.surface);
  w.set("all", true);
  assert.deepEqual(ask(all), there);
  w.setDrawn("all", false);
  assert.deepEqual(ask(all), there, "hidden, but still stepping");
  w.dispose();
  assert.deepEqual(ask(all), NOTHING);
  assert.ok(Math.abs(Math.hypot(...DAYLIGHT) - 1) < 1e-15 && DAYLIGHT[1] > 0);
});

test("with the wind off, those who read it feel none", () => {
  const w = createWorld(), felt = [], wind = { ...part("wind", [], false, "air"), wind: (x, y, z, t, out) => { out[0] = 5; out[1] = out[2] = 0; return out; } };
  w.add("wind", wind);
  w.add("boat", { ...part("boat", [], false, "flight"), step: (t) => felt.push(wind.wind(0, 0, 0, t, [9, 9, 9])) });
  w.advance(1 / 60); w.set("wind", false); w.advance(1 / 60);
  assert.deepEqual(felt, [[5, 0, 0], [0, 0, 0]]);
});

test("what fills out returns it, absent too", () => {
  const w = createWorld({ ground: GROUND }), all = givesAll();
  w.add("all", all);
  for (const on of [true, false]) {
    w.set("all", on);
    for (const [name, args] of [["flow", [1, 2]], ["wind", [1, 2, 3, 4]], ["sun", [4]], ["shakeOffset", []]]) {
      const out = [9, 9, 9];
      assert.equal(all[name](...args, out), out, `${name}, ${on}`);
    }
  }
});

test("actions on a part that takes no step are ignored, not stored", () => {
  const short = ["blast", "burst", "mushroom", "beam", "shake", "add", "strike"], lasting = ["steam", "smoke", "trail", "showPieces", "dressCrater", "glow", "rotor"];
  const got = [], stopped = [], all = part("all");
  for (const name of short) all[name] = (...args) => { got.push([name, ...args]); };
  for (const name of lasting) all[name] = (...args) => { got.push([name, ...args]); return { stop: () => stopped.push(name) }; };
  const w = createWorld();
  w.add("all", all, { visual: true });
  const act = () => [...short, ...lasting].map((name) => all[name](1, 2)), handles = act().slice(short.length);
  assert.deepEqual(got, [...short, ...lasting].map((name) => [name, 1, 2]));
  got.length = 0;
  for (const [away, back] of [[() => w.set("all", false), () => w.set("all", true)], [() => w.setDrawn("all", false), () => w.setDrawn("all", true)]]) {
    away();
    const none = act();
    assert.deepEqual(none.slice(0, short.length), short.map(() => undefined));
    for (const handle of none.slice(short.length)) handle.stop();
    back(); w.advance(1 / 60);
    assert.deepEqual([got, stopped], [[], []]);
  }
  w.set("all", false);
  for (const handle of handles) handle.stop();
  assert.deepEqual(stopped, lasting, "a handle from before still stops its effect");
  w.set("all", true); all.blast(3);
  assert.deepEqual(got, [["blast", 3]]);
});

test("a visual part that is set aside takes no step, so it is absent too", () => {
  const w = createWorld({ ground: GROUND }), all = givesAll("air");
  w.add("all", all, { visual: true });
  w.setDrawn("all", false);
  assert.deepEqual(ask(all), NOTHING);
});

/** A boat that floats on a flow and pushes it, a wind that pushes both, and a second water that leans on the first. */
function floating(order, steps = 200) {
  const w = createWorld({ ground: { height: () => -5 } });
  const wind = { ...part("wind", [], false, "air"), v: 1, step(t, dt) { this.v += dt * (Math.sin(t) - 0.1 * boat.y); }, wind(x, y, z, t, out) { out[0] = this.v; out[1] = out[2] = 0; return out; } };
  const flow = { ...part("flow", [], false, "water"), h: 1, push: 0, step(t, dt) { this.h += dt * (wind.wind(0, 0, 0, t, [])[0] - this.h + this.push); this.push = 0; }, surface() { return this.h; }, strike(p) { this.push += p; } };
  const waves = { ...part("waves", [], false, "water"), h: 0, step(t, dt) { this.h += dt * (flow.surface(0, 0) - 2 * this.h); } };
  const boat = { ...part("boat", [], false, "flight"), y: 0, vy: 0, step(t, dt) { this.vy += dt * (5 * (flow.surface(0, 0) + waves.h - this.y) - this.vy); this.y += dt * this.vy; flow.strike(-0.3 * this.vy); } };
  const camera = { ...part("camera", [], false, "view"), y: 0, step(t, dt) { this.y += dt * (boat.y - this.y); } };
  const all = { wind, flow, waves, boat, camera };
  for (const name of order) w.add(name, all[name]);
  for (let i = 0; i < steps; i++) { if (i === 120) w.set("flow", false); if (i === 150) w.set("flow", true); w.advance(1 / 60); }
  return [wind.v, flow.h, waves.h, boat.y, camera.y];
}

test("parts added in any order give the same world, bit for bit", () => {
  const orders = (left) => (left.length ? left.flatMap((n) => orders(left.filter((m) => m !== n)).map((o) => [n, ...o])) : [[]]);
  const every = orders(["wind", "flow", "waves", "boat", "camera"]), first = floating(every[0]);
  assert.equal(every.length, 120);
  for (const order of every) assert.deepEqual(floating(order), first, order.join(" "));
});

test("a step and a picture go by phase, the view first", () => {
  const w = createWorld(), log = [];
  assert.deepEqual(PHASES, ["view", "terrain", "air", "water", "flight", "effects"]);
  for (const phase of [...PHASES].reverse()) w.add(phase, part(phase, log, true, phase));
  w.advance(1 / 60); w.draw({});
  assert.deepEqual(log.map((l) => `${l[1]} ${l[0]}`), [...PHASES.map((p) => `step ${p}`), ...PHASES.map((p) => `draw ${p}`)]);
});
