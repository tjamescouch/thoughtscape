// What owl/components/air-and-sky.md says of the wind and the sun, with no page and no card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeAir, makeDay, plainWind, sunAt } from "../air.mjs";
import * as sums from "../gen/air.mjs";
import { makeRandom } from "../random.mjs";
import { createWorld } from "../world.mjs";

const hills = (list, base = 0) => {
  const each = (x, z, f) => list.reduce((s, [cx, cz, tall, wide]) => s + f(x - cx, z - cz, tall * Math.exp(-((x - cx) ** 2 + (z - cz) ** 2) / wide ** 2), wide), 0);
  return {
    height: (x, z) => base + each(x, z, (dx, dz, h) => h), gradX: (x, z) => each(x, z, (dx, dz, h, w) => -2 * dx / w ** 2 * h),
    gradZ: (x, z) => each(x, z, (dx, dz, h, w) => -2 * dz / w ** 2 * h), version: 0,
  };
};
const one = hills([[0, 0, 80, 150]]);
const GROUNDS = {
  "one hill": one, "a cliff": hills([[0, 0, 120, 60], [70, 0, -90, 40]]), "an island": hills([[0, 0, 60, 300], [200, -150, 40, 90], [-260, 90, 55, 70]], -12),
  level: { height: () => 3, gradX: () => 0, gradZ: () => 0, version: 0 },
};

test("an hour set while the wind is off, or before the first step, counts from the moment it was set", () => {
  const still = { seed: 4, ground: one, w0: 0, wz0: 0, swirl: 0 }, rise = (air, t) => air.rise(80, one.height(80, 0) + 90, 0, t);
  for (const [off, before, after] of [[true, 100, 30], [true, 0, 30], [false, 0, 30], [false, 100, 30]]) {
    const world = createWorld({ ground: one, maxSteps: Infinity }), air = world.add("air", makeAir({ ...still, hour: 3, dayLength: 240 }));
    if (off) world.set("air", false);
    world.advance(before);
    air.setHour(12);
    world.advance(after);                                    // three hours
    if (off) world.set("air", true);
    const is = rise(air, world.t), should = rise(makeAir({ ...still, hour: 15 }), world.t);
    assert.ok(should > 0.1 && Math.abs(is - should) < 1e-9, `${off ? "off" : "on"}, set at ${before} s: ${is}, not ${should}`);
  }
});

test("plainWind is hair trigger's wind, unchanged", () => {
  // from its own src/sel/hair_trigger_ballistics.sel at commit 6a80b2c, worked out by sel
  for (const [at, is] of [
    [[520.906, 37.49, 626.032, -5.851, -3.84, 4.892], [-12.582823462161567, 1.6578475253515208, -8.744665852408303]],
    [[992.308, 373.324, -1272.658, -3.89, 0.266, 1.107], [-27.53333262032933, -0.2877670254426093, 1.560098328851967]],
    [[-546.22, 456.146, 1302.91, 10.923, 7.05, 2.856], [92.93391915550522, -0.07790625157870645, 58.41313807199927]],
    [[-1511.632, 38.903, 1178.644, 2.97, 7.916, 3.929], [4.140396126311623, -0.5097917749513352, 9.552913091951698]],
    [[1359.417, 73.412, 1261.508, 7.237, 3.336, 2.43], [12.022771200009146, 0.5754438731227293, 8.28234748732035]],
  ]) plainWind(...at).forEach((v, k) => assert.ok(Math.abs(v / is[k] - 1) < 1e-12, `${at}: ${v} is not ${is[k]}`));
});

test("wind never blows into the ground: 5 cm up it rises at least as steeply as the slope", () => {
  for (const [name, ground] of Object.entries(GROUNDS)) for (const hour of [2, 7, 12, 17]) {
    const random = makeRandom(name), air = makeAir({ seed: hour, ground, w0: 9, wz0: -5, hour });
    for (let i = 0; i < 3000; i++) {
      const x = random.range(-500, 500), z = random.range(-500, 500), y = ground.height(x, z);
      if (y < 0) continue;                                 // sea bed: the wind there is over the water
      const [u, up, v] = air.wind(x, y + 0.05, z, random.range(0, 4000));
      const slope = u * ground.gradX(x, z) + v * ground.gradZ(x, z);
      assert.ok(up >= slope - 1e-12 * (1 + Math.abs(slope)), `${name} at ${x}, ${z}: up ${up}, but the slope needs ${slope}`);
    }
  }
});

test("over the sea it is level at the water, whatever the bed does", () => {
  const ground = hills([[0, 0, 200, 300]], -120), air = makeAir({ ground });
  for (let x = 330; x < 600; x += 30) {
    assert.ok(ground.height(x, 0) < -20);
    assert.ok(Math.abs(air.rise(x, 0.05, 0, 9)) < 0.01);
  }
});

test("air rises where it meets a slope and sinks behind it", () => {
  const air = makeAir({ ground: one, w0: 8, wz0: 0, swirl: 0, hour: 0 });
  for (const h of [0.05, 10, 60]) {
    const up = air.rise(-100, one.height(-100, 0) + h, 0, 0), down = air.rise(100, one.height(100, 0) + h, 0, 0);
    assert.ok(up > 0.8 && down < -0.8, `${h} m up: ${up} before the hill, ${down} behind it`);
  }
});

test("the prevailing wind grows with height up to 200 m, and from there on the level wind is the same", () => {
  assert.equal(sums.wind_top, 200);
  let last = 0;
  for (let h = 0; h <= 200; h += 5) { const is = sums.grown(h); assert.ok(h === 0 || is > last); last = is; }
  const calm = makeAir({ ground: GROUNDS.level, w0: 6, wz0: 2, swirl: 0 }), rough = makeAir({ ground: GROUNDS.level, w0: 6, wz0: 2 });
  const speed = (air, h) => { const [u, , v] = air.wind(40, 3 + h, 70, 11); return Math.hypot(u, v); };
  assert.ok(speed(calm, 200) > 1.5 * speed(calm, 20));
  for (const h of [201, 440, 980, 5000]) assert.equal(speed(rough, h), speed(rough, 200));
  assert.ok(speed(calm, 5000) < 6.4 * 2.4 * 1.2, "hair trigger's is over 100 m/s up there");
});

test("eddies make no air and lose none", () => {
  const random = makeRandom(2), d = 0.01;
  for (let i = 0; i < 400; i++) {
    const [x, z, h, t, p, q] = [random.range(-900, 900), random.range(-900, 900), random.range(0, 300), random.range(0, 900), random.range(0, 6), random.range(0, 6)];
    const out = (sums.eddy_x(x + d, z, h, t, 3, p, q) - sums.eddy_x(x - d, z, h, t, 3, p, q) + sums.eddy_z(x, z + d, h, t, 3, p, q) - sums.eddy_z(x, z - d, h, t, 3, p, q)) / (2 * d);
    assert.ok(Math.abs(out) < 1e-9, `${out} per second at ${x}, ${z}`);
  }
});

test("air rises above slopes in the sun, not above those in shade, nor at night", () => {
  const still = (hour) => makeAir({ ground: one, w0: 0, wz0: 0, swirl: 0, hour });
  const above = (air, x) => air.rise(x, one.height(x, 0) + 90, 0, 0);
  const night = still(0), morning = still(7), [sx] = sunAt(7);
  assert.ok(sx > 0.4, "the morning sun is towards +x");
  const sunny = above(morning, 110) - above(night, 110), shady = above(morning, -110) - above(night, -110);
  assert.ok(sunny > 0.5, `${sunny} m/s over the sunny side`);
  assert.equal(shady, 0, "the far side is in the hill's own shade");
});

test("one seed gives one wind, whoever asks and in whatever order, and another seed another", () => {
  const a = makeAir({ seed: 5, ground: one, hour: 9, dayLength: 600 }), b = makeAir({ seed: 5, ground: one, hour: 9, dayLength: 600 }), c = makeAir({ seed: 6, ground: one });
  const places = Array.from({ length: 50 }, (_, i) => [i * 13 - 300, i * 5, 200 - i * 9, i * 3.7]);
  const first = places.map((p) => a.wind(...p)), again = [...places].reverse().map((p) => b.wind(...p)).reverse();
  assert.deepEqual(first, again);
  assert.notDeepEqual(first[3], c.wind(...places[3]));
  const out = [9, 9, 9];
  assert.equal(a.wind(...places[3], out), out);
  assert.deepEqual(out, first[3]);
  assert.equal(a.rise(...places[3]), first[3][1]);
});

test("the sun is up at 6, highest at 12 and down at 18, and its vector is of length 1", () => {
  for (let h = 0; h <= 24; h += 0.25) {
    const [x, y, z] = sunAt(h);
    assert.ok(Math.abs(Math.hypot(x, y, z) - 1) < 1e-12);
    if (h % 12 !== 6) assert.equal(y > 0, h > 6 && h < 18, `hour ${h}`);
    assert.ok(y <= sunAt(12)[1]);
    // hair trigger's own, from htDnApplyState
    const th = (h / 24 - 0.25) * 2 * Math.PI, long = Math.hypot(0.82 * Math.cos(th), Math.sin(th), 0.48);
    [0.82 * Math.cos(th), Math.sin(th), -0.48].forEach((v, k) => assert.ok(Math.abs(v / long - [x, y, z][k]) < 1e-12));
  }
});

test("a day goes on from the hour it is set to", () => {
  const day = makeDay({ hour: 23, dayLength: 240 });
  assert.equal(day.hourAt(0), 23);
  assert.equal(day.hourAt(20), 1);
  assert.equal(day.hourAt(-10), 22);
  day.set(12, 20);
  assert.equal(day.hourAt(30), 13);
  assert.equal(makeDay({ hour: 8 }).hourAt(1e6), 8);
  assert.throws(() => makeDay({ hour: 25 }), RangeError);
  assert.throws(() => makeDay({ dayLength: 0 }), RangeError);
});

test("it is a part of a world: phase air, and still air while it is off", () => {
  const world = createWorld({ seed: 4 }), air = world.add("air", makeAir({ seed: 4, ground: one }));
  assert.equal(air.phase, "air");
  const was = air.wind(5, 90, 5, 2);
  world.set("air", false);
  assert.deepEqual(air.wind(5, 90, 5, 2, []), [0, 0, 0]);
  assert.equal(air.rise(5, 90, 5, 2), 0);
  world.set("air", true);
  assert.deepEqual(air.wind(5, 90, 5, 2), was);
});
