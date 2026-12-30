// What owl/components/water.md says of the sea far out: swell and current.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as sel from "../gen/water.mjs";
import { drift, makeSwellSea, swell, swellGradX, swellGradZ, swellLeft } from "../water.mjs";
import { createWorld } from "../world.mjs";
import { makeRandom } from "../random.mjs";

const SWELL = [
  [[0, 0, 0, 0, 0], -0.458383958035375],
  [[120.5, -340.25, 12.5, 3.8, -2.9], -0.24172176969362447],
  [[-1650, 1200, 333.3, -9, 7], 0.13953880357909298],
  [[40, 8, 599, 14, -14], -0.12893625795270047],
  [[900, -900, 60, 0, 5], -0.8644281686947153],
];
const beach = { height: (x) => -0.05 * x, gradX: () => -0.05, gradZ: () => 0, version: 0 };
const near = (a, b, by, says) => assert.ok(Math.abs(a - b) <= by, `${says ?? ""} ${a} is not ${b} within ${by}`);

test("swell is hair trigger's, about still sea level", () => {
  // Its own water() at these places and times, plus the 8.5 m it stood below 0. From files/avatar/sel_ballistics_webgl.js.
  for (const [at, was] of SWELL) near(swell(...at), was, 1e-12);
});

test("the swell's slopes are the slopes of its height", () => {
  const random = makeRandom(5), d = 1e-4;
  for (let i = 0; i < 200; i++) {
    const [x, z, t, w0, wz0] = [random.range(-1700, 1700), random.range(-1700, 1700), random.range(0, 600), random.range(-9, 9), random.range(-9, 9)];
    near(swellGradX(x, z, t, w0, wz0), (swell(x + d, z, t, w0, wz0) - swell(x - d, z, t, w0, wz0)) / (2 * d), 1e-6);
    near(swellGradZ(x, z, t, w0, wz0), (swell(x, z + d, t, w0, wz0) - swell(x, z - d, t, w0, wz0)) / (2 * d), 1e-6);
  }
});

test("the current runs along a shore and not into it, is a little faster there, and stops at dry land", () => {
  const out = [];
  const [far] = drift(2000, 0, 10, { ground: beach }), shore = { height: (x) => x - 1, gradX: () => 1, gradZ: () => 0 };
  assert.ok(far > 0.2 && far < 1.6);
  const [u, w] = drift(0.9, 0, 10, { ground: shore }, out);                    // 0.1 m deep, and +x is uphill
  const [u0, w0] = [sel.current_x(0.9, 0, 10, 0), sel.current_z(0.9, 0, 10, 0)];
  near(u, u0 * (1 - 0.92) * (1 + 0.38 * 0.92), 1e-12);
  near(w, w0 * (1 + 0.38 * 0.92), 1e-12);
  assert.equal(drift(5, 0, 10, { ground: shore }, out), out);
  assert.deepEqual(out, [0, 0]);
});

test("a swell sea is a water: its surface is the swell, fading to the still shore, and what floats goes with the drift", () => {
  const world = createWorld({ ground: beach, maxSteps: Infinity }), sea = world.add("sea", makeSwellSea({ ground: beach, w0: 5, wz0: -2 }));
  world.advance(1);
  near(sea.now, 1, 1e-12);
  const deep = 0.05 * 900;
  near(sea.surface(900, 40), swell(900, 40, sea.now, 5, -2) * deep / (deep + 3), 1e-12);
  near(sea.depth(900, 40), sea.surface(900, 40) + deep, 1e-12);
  assert.deepEqual(sea.flow(900, 40), drift(900, 40, sea.now, { ground: beach, w0: 5, wz0: -2 }));
  for (let x = -20; x < 60; x += 0.37) for (let i = 0; i < 3; i++) {
    assert.ok(sea.depth(x, i) >= 0 && sea.surface(x, i) >= beach.height(x));
    assert.equal(sea.isWet(x, i), sea.depth(x, i) > sel.dry);
    if (x <= 0) assert.equal(sea.surface(x, i), beach.height(x));
    if (!sea.isWet(x, i)) assert.deepEqual(sea.flow(x, i), [0, 0]);
  }
  assert.equal(swellLeft(0), 0);
  const { flow } = sea;
  assert.equal(flow(900, 40).length, 2, "its functions work when handed on by themselves");
  world.set("sea", false);
  assert.equal(sea.surface(900, 40), beach.height(900));
  world.advance(1);
  world.set("sea", true);
  world.advance(1 / 60);
  near(sea.now, 2 + 1 / 60, 1e-9);
});

test("a swell sea refuses what it cannot use, by name", () => {
  assert.throws(() => makeSwellSea(), /ground with height/);
  assert.throws(() => makeSwellSea({ ground: { height: () => 0 } }), /gradX/);
  assert.throws(() => makeSwellSea({ ground: beach, w0: NaN }), /w0 must be a number/);
});
