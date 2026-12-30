// What owl/components/air-and-sky.md says of the clouds' numbers, with no page and no card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeAir } from "../air.mjs";
import { CELLS, LAYERS, makeCloudGrid, SPAN } from "../cloud-grid.mjs";
import { makeRandom } from "../random.mjs";

const hill = (x, z) => 90 * Math.exp(-(x * x + z * z) / 90000);
const ground = { height: hill, gradX: (x, z) => -x / 45000 * hill(x, z), gradZ: (x, z) => -z / 45000 * hill(x, z) };
const ALL = CELLS * CELLS, dt = 1;                          // the last test shows that sixtieths come to the same
const grid = (options = {}) => makeCloudGrid({ wind: makeAir({ seed: 3, ground }).wind, ground, random: makeRandom(1), ...options });
const run = (g, from, to) => { for (let n = Math.round(from / dt); n < Math.round(to / dt); n++) g.step(n * dt, dt); };
const total = (a) => a.reduce((s, v) => s + v, 0);

test("with growth and thinning off, each layer's water stays within 0.1% over ten minutes, and none is below 0", () => {
  for (const wind of [undefined, makeAir({ seed: 9, ground, w0: 14, wz0: 9, swirl: 6 }).wind]) {
    const g = grid({ grow: false, ...(wind && { wind }) }), layer = (k) => total(g.after.subarray(k * ALL, (k + 1) * ALL));
    const was = LAYERS.map((_, k) => layer(k)), first = Float64Array.from(g.after);
    for (let minute = 0; minute < 10; minute++) {
      run(g, minute * 60, minute * 60 + 60);
      assert.ok(g.after.every((v) => v >= 0));
    }
    LAYERS.forEach((_, k) => assert.ok(Math.abs(layer(k) / was[k] - 1) < 1e-9, `layer ${k}: ${layer(k) / was[k]}`));
    assert.ok(total(first.map((v, i) => Math.abs(v - g.after[i]))) > 0.2 * total(first), "it did move");
  }
});

test("clouds go where the shared wind goes, at its speed", () => {
  const u = 10, v = -5, g = grid({ grow: false, wind: (x, y, z, t, out) => { out[0] = u; out[1] = 0; out[2] = v; return out; } });
  // the middle of a pattern on a ring, by the angle of its first wave
  const at = (alongX) => { let a = 0, b = 0; for (let i = 0; i < ALL; i++) { const p = 2 * Math.PI * ((alongX ? i % CELLS : Math.floor(i / CELLS)) + 0.5) / CELLS; a += g.after[i] * Math.cos(p); b += g.after[i] * Math.sin(p); } return Math.atan2(b, a) / (2 * Math.PI) * SPAN; };
  const was = [at(true), at(false)];
  run(g, 0, 120);
  const by = (now, then) => { const d = now - then; return d - SPAN * Math.round(d / SPAN); };
  assert.ok(Math.abs(by(at(true), was[0]) - 120 * u) < 12, `${by(at(true), was[0])} m`);
  assert.ok(Math.abs(by(at(false), was[1]) - 120 * v) < 12, `${by(at(false), was[1])} m`);
});

test("cloud grows where air rises and dries where it sinks", () => {
  const lift = (x) => 1.2 * Math.sin(2 * Math.PI * x / SPAN), g = grid({ wind: (x, y, z, t, out) => { out[0] = 0; out[1] = lift(x); out[2] = 0; return out; } });
  run(g, 0, 240);
  let up = 0, down = 0;
  for (let i = 0; i < ALL; i++) if (i % CELLS < CELLS / 2) down += g.after[i]; else up += g.after[i];
  assert.ok(up > 1.5 * down, `${up} where it rises, ${down} where it sinks`);
});

test("a hill in the wind changes the cloud over it", () => {
  const flat = { height: () => 0, gradX: () => 0, gradZ: () => 0 }, over = (land) => makeCloudGrid({ wind: makeAir({ seed: 3, ground: land }).wind, ground: land, random: makeRandom(1) });
  const a = over(ground), b = over(flat);
  run(a, 0, 120); run(b, 0, 120);
  let near = 0, far = 0;
  for (let i = 0; i < ALL; i++) { const d = Math.abs(a.after[i] - b.after[i]), r = Math.hypot(i % CELLS - 63.5, Math.floor(i / CELLS) - 63.5); if (r < 10) near = Math.max(near, d); else if (r > 45) far = Math.max(far, d); }
  assert.ok(near > 0.03 && far < 0.2 * near, `${near} over the hill, ${far} far from it`);
});

test("clouds look no different after an hour than after a minute", () => {
  const g = grid(), look = () => LAYERS.map((_, k) => {
    const w = g.after.subarray(k * ALL, (k + 1) * ALL), mean = total(w) / ALL;
    let edge = 0;                                            // how sharp they are: the mean step from a cell to the next
    for (let i = 0; i < ALL; i++) edge += Math.abs(w[i] - w[i % CELLS === CELLS - 1 ? i + 1 - CELLS : i + 1]) / ALL;
    return { mean, spread: Math.sqrt(total(w.map((v) => (v - mean) ** 2)) / ALL), cover: w.filter((v) => v > 0.15).length / ALL, edge };
  });
  run(g, 0, 60);
  const minute = look();
  run(g, 60, 3600);
  const hour = look();
  assert.ok(g.after.every((v) => v >= 0 && v < 3) && g.vapour.every((v) => v >= 0 && v < 3));
  for (const k of LAYERS.keys()) for (const what in minute[k]) {
    const r = hour[k][what] / minute[k][what];
    assert.ok(r > 0.75 && r < 1.33, `layer ${k}, ${what}: ${minute[k][what]} after a minute and ${hour[k][what]} after an hour`);
  }
});

test("the same seed and steps give the same clouds, bit for bit", () => {
  const a = grid(), b = grid(), c = grid({ random: makeRandom(2) });
  for (const g of [a, b, c]) run(g, 0, 6);
  assert.deepEqual(a.after, b.after);
  assert.notDeepEqual(a.after, c.after);
});

test("in steps of a sixtieth it does the same, a little in each", () => {
  const a = grid(), b = grid(), wind = makeAir({ seed: 3, ground }).wind;
  let asked = 0, most = 0;
  const c = grid({ wind: (...at) => { asked++; return wind(...at); } });
  run(a, 0, 6);
  for (let n = 0; n < 360; n++) { b.step(n / 60, 1 / 60); asked = 0; c.step(n / 60, 1 / 60); most = Math.max(most, asked); }
  assert.equal(b.version, a.version);
  let worst = 0;
  a.after.forEach((v, i) => { worst = Math.max(worst, Math.abs(v - b.after[i])); });
  assert.ok(worst < 1e-9, `${worst}`);                       // sixtieths do not add up to 2 to the last digit
  assert.ok(most <= CELLS / 2 * 5, `${most} winds in one step`);
});
