import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { GLIDER, bestGlide, better, lookAhead, sinkRate, stepGlider } from "../glide.mjs";
import { makeRandom } from "../random.mjs";
import { makeBreeze, makeHills } from "../../examples/hills.mjs";

const flat = { height: () => 0, gradX: () => 0, gradZ: () => 0, version: 0 }, dt = 1 / 60;
const blow = (x, y, z) => (px, py, pz, t, out) => { out[0] = x; out[1] = y; out[2] = z; return out; };
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} and ${b} are more than ${by} apart`);
const energy = (g) => g.position[1] + g.airspeed ** 2 / (2 * 9.81);

test("in still air a glider loses exactly its sinking speed, level or in a turn", () => {
  for (const [bank, airspeed] of [[0, 20], [0, 26], [0.5, 30], [-0.78, 45]]) {
    const g = { position: [0, 500, 0], heading: 1, bank, airspeed };
    for (let i = 0; i < 600; i++) stepGlider(g, i * dt, dt, { bank, airspeed }, blow(0, 0, 0), flat);
    near(500 - g.position[1], 10 * sinkRate(airspeed, bank), 1e-9, `height lost at ${airspeed} m/s`);
  }
  near(26 / sinkRate(26, 0), 34, 1e-12, "how far it goes for each metre");
  assert.ok(sinkRate(30, 0.7) > sinkRate(30, 0) && sinkRate(45, 0) > sinkRate(26, 0));
});

test("it gains height only where the air rises faster than it sinks", () => {
  for (const extra of [-0.2, 0.2]) {
    const g = { position: [0, 500, 0], heading: 0, bank: 0, airspeed: 26 };
    for (let i = 0; i < 300; i++) stepGlider(g, i * dt, dt, { bank: 0, airspeed: 26 }, blow(3, sinkRate(26, 0) + extra, 1), flat);
    near(g.position[1] - 500, 5 * extra, 1e-9, "height gained");
  }
});

test("its energy grows only by the air's rising, whatever it is told", () => {
  const ground = makeHills({ seed: 9 }), { wind } = makeBreeze({ ground, w0: 9 }), random = makeRandom(2), g = { position: [0, 300, 0], heading: 0, bank: 0, airspeed: 30 };
  let told = { bank: 0, airspeed: 30 }, rise = 0;
  const watched = (x, y, z, t, out) => { wind(x, y, z, t, out); rise = out[1]; return out; };
  for (let i = 0; i < 3000 && g.airspeed; i++) {
    if (i % 60 === 0) told = { bank: random.range(-1, 1), airspeed: random.range(10, 60) };
    const before = energy(g);
    stepGlider(g, i * dt, dt, told, watched, ground);
    if (!g.airspeed) break;
    assert.ok(energy(g) - before <= rise * dt + 1e-9, `step ${i} gains ${energy(g) - before} m where the air rises ${rise * dt} m`);
    assert.ok(Math.abs(g.bank) <= GLIDER.bank + 1e-12 && g.airspeed >= GLIDER.airspeed[0] - 1e-9 && g.airspeed <= GLIDER.airspeed[1] + 1e-9);
  }
});

test("it feels the wind of the world's time, in flight and in what it looks ahead at", () => {
  const rising = (x, y, z, t, out) => { out[0] = 0.01 * t; out[1] = 0.02 * t; out[2] = 0; return out; }, sinks = sinkRate(26, 0), start = () => ({ position: [0, 500, 0], heading: 0, bank: 0, airspeed: 26 });
  const g = start(), t = 200;
  for (let i = 0; i < 240; i++) stepGlider(g, t + i * dt, dt, { bank: 0, airspeed: 26 }, rising, flat);
  // the wind's rise over 4 s from t is that of its middle
  near(g.position[1] - 500, 4 * (0.02 * (t + 2) - sinks), 1e-6, "height after 4 s");
  const look = lookAhead(start(), t, 0, 26, rising, flat);
  near(look.energyHeight - energy(start()), 4 * (0.02 * (t + 2) - sinks), 1e-6, "energy height it sees 4 s ahead");
});

test("it turns to the right for a bank to the right, at g tan(bank) / v", () => {
  const g = { position: [0, 500, 0], heading: 0, bank: 0.6, airspeed: 30 };
  for (let i = 0; i < 60; i++) stepGlider(g, i * dt, dt, { bank: 0.6, airspeed: 30 }, blow(0, 0, 0), flat);
  near(g.heading, 9.81 * Math.tan(0.6) / 30, 1e-9, "a second of turning");
  assert.ok(g.position[2] > 0);
});

test("one that meets the ground lies there", () => {
  const g = { position: [0, 2, 0], heading: 0, bank: 0.3, airspeed: 40 };
  for (let i = 0; i < 600; i++) stepGlider(g, i * dt, dt, { bank: 0, airspeed: 45 }, blow(0, 0, 0), flat);
  assert.equal(g.airspeed, 0);
  assert.equal(g.position[1], 0);
  const at = [...g.position];
  stepGlider(g, 20, dt, { bank: 0, airspeed: 45 }, blow(9, 9, 9), flat);
  assert.deepEqual(g.position, at);
});

const cases = [];
{
  const random = makeRandom(17);
  for (let i = 0; i < 16; i++) {
    const ground = makeHills({ seed: 30 + i % 4 }), { wind } = makeBreeze({ ground, w0: random.range(-12, 12), wz0: random.range(-9, 9) });
    const x = random.range(-600, 600), z = random.range(-600, 600), up = i % 4 ? random.range(17, 90) : random.range(4, 14);
    cases.push({ ground, wind, t: random.range(0, 400), glider: { position: [x, ground.height(x, z) + up, z], heading: random.range(-3, 3), bank: random.range(-0.7, 0.7), airspeed: random.range(20, 45) } });
  }
}

test("bestGlide is within 1% or 1 cm of the best of 201 x 201 choices", () => {
  const n = 201;
  cases.forEach(({ glider, t, wind, ground }, i) => {
    const mine = bestGlide(glider, t, wind, ground);
    let best = null;
    for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) {
      const look = lookAhead(glider, t, GLIDER.bank * (2 * b / (n - 1) - 1), GLIDER.airspeed[0] + (GLIDER.airspeed[1] - GLIDER.airspeed[0]) * a / (n - 1), wind, ground);
      if (!best || better(look, best)) best = look;
    }
    if (best.clearance < 15) return assert.ok(mine.clearance >= best.clearance - 0.01, `case ${i}: ${mine.clearance} m clear, and ${best.clearance} m is possible`);
    assert.ok(mine.clearance >= 15, `case ${i} is ${mine.clearance} m clear`);
    const short = best.energyHeight - mine.energyHeight, allowed = Math.max(0.01, 0.01 * Math.abs(best.energyHeight - energy(glider)));
    assert.ok(short <= allowed, `case ${i} ends ${short} m too low, and ${allowed} m is allowed`);
  });
});

test("flying what bestGlide picks ends as it says", () => {
  cases.forEach(({ glider, t, wind, ground }, i) => {
    const told = bestGlide(glider, t, wind, ground), g = { ...glider, position: [...glider.position] };
    for (let k = 0; k < 240; k++) stepGlider(g, t + k * dt, dt, told, wind, ground);
    if (g.airspeed) near(energy(g), told.energyHeight, 1.5, `the energy height at the end of case ${i}`);
  });
});

test("glide.mjs needs no other flight file", () => {
  const imports = [...readFileSync(new URL("../glide.mjs", import.meta.url), "utf8").matchAll(/from "(.*?)"/g)].map((m) => m[1]);
  assert.deepEqual(imports, ["./gen/glide.mjs"]);
});
