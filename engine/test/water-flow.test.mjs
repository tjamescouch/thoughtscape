// What owl/components/water.md says of flowing water: what it keeps, what it never does, and how close it is to the truth.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as sel from "../gen/water.mjs";
import { EDGES, makeFlow } from "../water-flow.mjs";
import { createWorld } from "../world.mjs";
import { makeRandom } from "../random.mjs";

const dt = 1 / 60;
const flat = (height = 0) => ({ version: 0, height: () => height });
/** Ground that is one height in each square, x fastest, as an array. */
function blocks(size, cells, heights) {
  const at = (v) => Math.min(cells - 1, Math.max(0, Math.floor((v + size / 2) / size * cells)));
  return { version: 0, heights, height: (x, z) => heights[at(z) * cells + at(x)] };
}
function rough(size, cells, seed, low, high) {
  const random = makeRandom(seed);
  return blocks(size, cells, Float64Array.from({ length: cells * cells }, () => random.range(low, high)));
}
const rolling = { version: 0, height: (x, z) => 1.4 * Math.sin(0.7 * x) * Math.cos(0.5 * z + 1) - 0.6 + 2 * Math.exp(-(x * x + z * z) / 4) };
const off = ({ start, tideIn, tideOut, added, removed, now }) => Math.abs(now - (start + tideIn - tideOut + added - removed)) / (start + tideIn + added);
const least = (a) => a.reduce((m, v) => Math.min(m, v), Infinity), most = (a) => a.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
/** The fastest speed of any wet square. */
const fastest = ({ depth, flowX, flowZ }) => depth.reduce((m, h, k) => (h < sel.dry ? m : Math.max(m, Math.abs(flowX[k]) / h, Math.abs(flowZ[k]) / h)), 0);

test("the flow is what sel says, square by square, over ground both wet and dry", () => {
  const size = 6, N = 16, wide = size / N, ground = rolling, flow = makeFlow({ size, cells: N, ground });
  flow.add(1, 1, 1.5, 3);
  flow.setEdgeLevel("+x", 0.3);
  let { depth: h, flowX: x, flowZ: z, heights: b } = flow.state();
  const short = 1 / 480;                                                       // one short step, so that both take the same

  /** A square's depth, speeds and surface, or what lies beyond the edge: a wall, but still water at 0.3 beyond +x. */
  const square = (h, x, z, i, j) => {
    if (i >= N) { const at = j * N + N - 1, d = Math.max(0, 0.3 - b[at]); return [d, 0, 0, d + b[at]]; }
    const flip = i < 0 ? [-1, 1] : j < 0 || j >= N ? [1, -1] : [1, 1], k = (j < 0 ? -1 - j : j >= N ? 2 * N - 1 - j : j) * N + (i < 0 ? -1 - i : i);
    return [h[k], flip[0] * sel.speed(h[k], x[k]), flip[1] * sel.speed(h[k], z[k]), h[k] + b[k]];
  };
  function outOf(h, x, z, i, j, [p, q]) {                                       // what leaves a square less what enters, along one axis
    const [m, c, n] = [-1, 0, 1].map((s) => square(h, x, z, i + s * p, j + s * q)), film = [m, c, n].some((s) => s[0] < sel.film);
    const slope = (a, b, c) => b.map((v, s) => (film ? 0 : sel.gentle(v - a[s], c[s] - v)));
    const face = (i, j) => {                                                    // between a square and the one after it
      const [a, b, c, d] = [-1, 0, 1, 2].map((s) => square(h, x, z, i + s * p, j + s * q));
      const wet = (...three) => three.every((s) => s[0] >= sel.film);
      const l = b.map((v, s) => v + (wet(a, b, c) ? 0.5 * sel.gentle(v - a[s], c[s] - v) : 0)), r = c.map((v, s) => v - (wet(b, c, d) ? 0.5 * sel.gentle(v - b[s], d[s] - v) : 0));
      const n = p ? 1 : 2, s = p ? 2 : 1, bl = l[3] - l[0], br = r[3] - r[0];
      const hl = sel.above(l[0], l[3], bl, br), hr = sel.above(r[0], r[3], bl, br), a_ = sel.quick(hl, l[n], hr, r[n]), push = sel.push(hl, l[n], hr, r[n], a_);
      return { water: sel.through(hl, l[n], hr, r[n], a_), low: push + sel.step_push(l[0], hl), high: push + sel.step_push(r[0], hr), side: sel.carried(hl, l[n], l[s], hr, r[n], r[s], a_) };
    };
    const after = face(i, j), before = face(i - p, j - q), [dh, , , de] = slope(m, c, n);
    return [after.water - before.water, after.low - before.high + sel.bed_push(c[0], de, dh), after.side - before.side];
  }
  const each = (f) => { const all = [new Float64Array(N * N), new Float64Array(N * N), new Float64Array(N * N)]; for (let k = 0; k < N * N; k++) f(k % N, Math.floor(k / N), k).forEach((v, s) => { all[s][k] = v; }); return all; };
  const stage = (from, now, w) => each((i, j, k) => {
    const [ax, an, as] = outOf(...now, i, j, [1, 0]), [bx, bn, bs] = outOf(...now, i, j, [0, 1]);
    return [ax + bx, an + bs, as + bn].map((v, s) => sel.stage(from[s][k], now[s][k], v, short / wide, w));
  });

  for (let n = 0; n < 60; n++) {
    const from = [h, x, z], once = stage(from, from, 0);
    [h, x, z] = stage(from, once, 0.5);
    [h, x, z] = each((i, j, k) => { const fast = Math.hypot(sel.speed(h[k], x[k]), sel.speed(h[k], z[k])); return [h[k], sel.rubbed(x[k], h[k], fast, 0, short), sel.rubbed(z[k], h[k], fast, 0, short)]; });
    flow.step(n * short, short);
  }
  const mine = flow.state();
  assert.ok(h.some((d) => d < sel.dry) && fastest(mine) > 0.5, "the pool should be partly dry, and moving");
  for (const [what, a, b] of [["depth", mine.depth, h], ["flowX", mine.flowX, x], ["flowZ", mine.flowZ, z]]) {
    const worst = most(a.map((v, k) => v - b[k]));
    assert.ok(worst < 1e-12, `${what} is ${worst} from sel's`);
  }
});

test("water is accounted for within 1e-12 in a closed pool that is stirred, filled and drained, and with a tide", () => {
  for (const tide of [false, true]) {
    const flow = makeFlow({ size: 12, cells: 48, ground: rolling }), random = makeRandom(8);
    let gave = 0;
    for (let n = 0; n < 900; n++) {
      if (n % 40 === 0) gave += flow.add(random.range(-6, 6), random.range(-6, 6), random.range(0.3, 2), random.range(-2, 2));
      if (n % 55 === 0) flow.strike(random.range(-6, 6), random.range(-6, 6), random.range(0.3, 2), random.range(-1, 1));
      if (tide) { flow.setEdgeLevel("-x", 0.4 * Math.sin(n / 90)); flow.setEdgeLevel("+z", 0.2 * Math.cos(n / 50)); }
      flow.step(n * dt, dt);
    }
    const book = flow.ledger();
    assert.ok(off(book) <= 1e-12, `${JSON.stringify(book)} is ${off(book)} out`);
    assert.ok(Math.abs(book.added - book.removed - gave) < 1e-9 && book.added > 1 && book.removed > 1);
    assert.equal(book.tideIn > 0.5 && book.tideOut > 0.5, tide);
    const { depth } = flow.state(), own = depth.reduce((s, h) => s + h, 0) * (12 / 48) ** 2;
    assert.ok(Math.abs(own - book.now) < 1e-10, "now is the water that is there");
  }
});

test("a tide fills and drains a beach, and the shore goes with it", () => {
  const beach = { version: 0, height: (x) => -0.1 * x }, flow = makeFlow({ size: 24, cells: 48, ground: beach });
  const settle = (level) => { for (let n = 0; n < 60 * 60; n++) { flow.setEdgeLevel("+x", level); flow.step(n * dt, dt); } };
  assert.equal(flow.isWet(-2, 0), false);
  settle(0.4);
  assert.ok(Math.abs(flow.surface(3, 1) - 0.4) < 0.01 && flow.isWet(-3.5, 0) && !flow.isWet(-4.6, 0));
  settle(-0.4);
  assert.ok(Math.abs(flow.surface(8, 1) + 0.4) < 0.01 && !flow.isWet(2, 0));
});

test("ground raised or lowered under water moves the surface and neither makes nor loses water", () => {
  const size = 8, N = 32, ground = blocks(size, N, new Float64Array(N * N).fill(-1)), flow = makeFlow({ size, cells: N, ground });
  const { start } = flow.ledger(), dig = (x, z, by) => { for (let k = 0; k < N * N; k++) { const ox = (k % N + 0.5) / N * size - size / 2 - x, oz = (Math.floor(k / N) + 0.5) / N * size - size / 2 - z; if (ox * ox + oz * oz < 1) ground.heights[k] += by; } ground.version++; };
  dig(0, 0, 0.5);
  flow.step(0, dt);
  assert.ok(flow.surface(0, 0) > 0.2, "the water over raised ground is lifted");
  assert.ok(fastest(flow.state()) > 0.1);
  for (let n = 1; n < 600; n++) { if (n === 100) dig(1, 1, -0.8); if (n === 200) dig(-1, 0, 3); flow.step(n * dt, dt); }
  assert.ok(!flow.isWet(-1, 0.1), "ground raised out of the water is dry");
  const { now } = flow.ledger();
  assert.ok(Math.abs(now - start) <= 1e-12 * start, `${start} became ${now}`);
});

test("the ground is read again when its version changes, only where it says it changed, or every step if it has none", () => {
  let asked = 0, height = -1;
  const ground = { version: 0, height: () => { asked++; return height; } }, flow = makeFlow({ size: 4, cells: 8, ground });
  const reads = () => { asked = 0; flow.step(0, dt); return asked; };
  assert.equal(reads(), 0);
  ground.version++; height = -2;
  assert.equal(reads(), 64);
  assert.equal(flow.state().heights[9], -2);
  ground.changedSince = (seen) => { assert.equal(seen, 1); return [[-0.3, -0.3, 0.3, 0.3]]; };
  ground.version++;
  assert.equal(reads(), 4);
  delete ground.version;
  assert.equal(reads(), 64);
  height = NaN;
  assert.throws(() => flow.step(0, dt), /the ground at .* is NaN/);
});

test("a lake at rest over any ground stays at rest for 2,000 steps, with walls and with an open edge", () => {
  for (const [ground, level] of [[rolling, 0], [rough(12, 32, 3, -3, 1), 0], [rough(12, 32, 4, -0.02, 0.01), 0], [rough(12, 32, 5, 90, 120), 110]]) {
    for (const open of [false, true]) {
      const flow = makeFlow({ size: 12, cells: 32, ground, level });
      if (open) for (const edge of EDGES) flow.setEdgeLevel(edge, level);
      for (let n = 0; n < 2000; n++) flow.step(n * dt, dt);
      const fast = fastest(flow.state());
      assert.ok(fast <= 1e-9, `${fast} m/s`);
    }
  }
});

test("depth is never negative and speed never runs away, whatever is done to it", () => {
  // The second kind, mountains of water in long steps, speeds up so much within a step that squares have to be rationed.
  for (const [seeds, tall, long, limit] of [[4, 1, dt, 40], [6, 30, 0.2, 300]]) for (let seed = 0; seed < seeds; seed++) {
    const size = 6, N = 24, ground = rough(size, N, seed, -2 * tall, 2 * tall), flow = makeFlow({ size, cells: N, ground, level: tall / 2 }), random = makeRandom(seed, "blows");
    const any = () => random.range(-4, 4), some = (most) => random.range(-most, most) * tall;
    for (let n = 0; n < 200; n++) {
      if (n % 5 === 0) flow.strike(any(), any(), random.range(0.1, 2), some(9));
      if (n % 14 === 0) flow.add(any(), any(), random.range(0.1, 2), some(9));
      if (n % 31 === 0) for (const edge of EDGES) flow.setEdgeLevel(edge, some(3));
      if (n % 17 === 0) { for (let i = 0; i < 40; i++) ground.heights[Math.floor(random.range(0, N * N))] = some(2); ground.version++; }
      flow.step(n * long, long);
      const s = flow.state();
      assert.ok(least(s.depth) >= 0, `depth ${least(s.depth)} at step ${n}`);
      assert.ok(fastest(s) < limit, `${fastest(s)} m/s at step ${n}`);
    }
    assert.ok(off(flow.ledger()) <= 1e-12, `${off(flow.ledger())} out`);
  }
});

test("a breaking dam is Ritter's within 0.5% mean depth error at 400 squares", () => {
  const size = 1000, cells = 400, deep = 10, ground = { version: 0, height: (x) => (x < 0 ? -deep : 0) };
  const flow = makeFlow({ size, cells, ground, drag: 0 });                      // 10 m of water on one side and none on the other
  ground.height = () => 0; ground.version++;                                   // and then a level bed under both
  let t = 0;
  for (; t < 20 - 1e-9; t += 0.5) flow.step(t, 0.5);
  const c = Math.sqrt(sel.g * deep), { depth } = flow.state();
  let miss = 0, all = 0;
  for (let i = 0; i < cells; i++) {
    const v = ((i + 0.5) / cells - 0.5) * size / t, exact = v <= -c ? deep : v >= 2 * c ? 0 : (2 * c - v) ** 2 / (9 * sel.g);
    miss += Math.abs(depth[200 * cells + i] - exact); all += exact;
  }
  assert.ok(miss / all <= 0.005, `${(100 * miss / all).toFixed(3)}%`);
  assert.ok(off(flow.ledger()) <= 1e-12);
});

test("the same start and inputs give the same bits", () => {
  const run = () => {
    const flow = makeFlow({ size: 8, cells: 32, ground: rolling });
    flow.setEdgeLevel("-z", 0.5);
    for (let n = 0; n < 200; n++) { if (n === 20) flow.add(1, 1, 1, 2); if (n === 60) flow.strike(0, 2, 1, 0.5); flow.step(n * dt, dt); }
    return flow.state();
  };
  assert.deepEqual(run(), run());
});

test("2,000 steps end on the very bits they ended on in Chrome's and Safari's engines", () => {
  const cells = 48, random = makeRandom(9), level = 0.3, size = 12;
  const ground = blocks(size, cells, Float64Array.from({ length: cells * cells }, (_, k) => random.range(-1, 0.4) - (k % cells) / cells));
  const flow = makeFlow({ size, cells, ground }), any = () => random.range(-6, 6);
  flow.setEdgeLevel("+x", level);
  for (let n = 0; n < 2000; n++) {
    if (n % 50 === 0) flow.strike(any(), any(), 1, random.range(-1, 1));
    if (n % 70 === 0) flow.add(any(), any(), 1, random.range(-1, 1));
    flow.step(n * dt, dt);
  }
  const { depth, flowX, flowZ } = flow.state();
  let hash = 0x811c9dc5;
  for (const a of [depth, flowX, flowZ]) for (const word of new Uint32Array(a.buffer)) hash = Math.imul(hash ^ word, 0x01000193);
  assert.equal(hash >>> 0, 650259205);
});

test("only sums, products, quotients, roots and comparisons are used, so browsers agree", async () => {
  const { readFileSync } = await import("node:fs");
  const text = readFileSync(new URL("../water-flow.mjs", import.meta.url), "utf8").replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, "");
  const used = new Set([...text.matchAll(/Math\.(\w+)/g)].map((m) => m[1]));
  for (const name of used) assert.ok(["sqrt", "abs", "min", "max", "floor", "ceil"].includes(name), `Math.${name}`);
  assert.doesNotMatch(text, /\*\*|Date|performance|random/);
  for (const name of text.match(/import \{(.*?)\} from "\.\/gen\/water\.mjs"/)[1].split(",").map((s) => s.trim().split(" ")[0])) {
    if (typeof sel[name] === "function") assert.doesNotMatch(String(sel[name]), /Math\.(?!sqrt|abs|min|max)/, name);
  }
});

test("a strike pushes the middle down and out, and keeps the water", () => {
  const flow = makeFlow({ size: 16, cells: 64, ground: flat(-1) });
  flow.strike(0, 0, 2, 0.4);
  assert.ok(flow.surface(0, 0) < -0.35 && flow.surface(3, 0) > 0.02);
  assert.ok(off(flow.ledger()) <= 1e-12);
  flow.strike(5, 5, 1, 50);                                                    // deeper than the water: only to the bed
  assert.ok(least(flow.state().depth) >= 0 && off(flow.ledger()) <= 1e-12);
  for (let n = 0; n < 180; n++) flow.step(n * dt, dt);
  assert.ok(Math.abs(flow.surface(7, -6)) > 1e-4, "the ring has run out to the far side");
  const dry = makeFlow({ size: 16, cells: 64, ground: flat(1) });
  dry.strike(0, 0, 2, 0.4);
  assert.equal(dry.ledger().now, 0);
});

test("adding and removing give what really came or went", () => {
  const flow = makeFlow({ size: 8, cells: 32, ground: flat(-0.5) }), near = (a, b) => assert.ok(Math.abs(a - b) < 1e-12, `${a} is not ${b}`);
  near(flow.add(0, 0, 1, 2), 2);
  near(flow.add(0, 0, 0.001, 0.1), 0.1);                                        // smaller than a square
  near(flow.add(4, 0, 1, 2), 1);                                                // half of it past the edge
  assert.equal(flow.add(40, 0, 1, 2), 0);
  const { now } = flow.ledger(), got = -flow.add(-2, -2, 1, -500);
  assert.ok(got > 0 && got < 500);
  near(flow.ledger().now, now - got);
  assert.equal(flow.depth(-2, -2), 0);
});

test("surface, depth, isWet and flow agree with each other and with the ground, everywhere", () => {
  const flow = makeFlow({ size: 8, cells: 32, ground: rolling }), random = makeRandom(4), out = [];
  flow.add(1, 0, 1, 3);
  for (let n = 0; n < 40; n++) flow.step(n * dt, dt);
  let wet = 0;
  for (let i = 0; i < 4000; i++) {
    const x = random.range(-5, 5), z = random.range(-5, 5), b = rolling.height(x, z), deep = flow.depth(x, z);
    assert.ok(deep >= 0);
    assert.ok(Math.abs(flow.surface(x, z) - b - deep) < 1e-12);
    assert.equal(flow.isWet(x, z), deep > sel.dry);
    assert.equal(flow.flow(x, z, out), out);
    if (deep > sel.dry) wet++; else assert.deepEqual(out, [0, 0]);
  }
  assert.ok(wet > 500 && wet < 3800);
  const s = flow.state(), k = s.depth.findIndex((h, i) => h > 0.3 && i % 32 > 2 && i % 32 < 29), at = (i) => (i + 0.5) / 4 - 4;
  flow.flow(at(k % 32), at(Math.floor(k / 32)), out);
  assert.ok(Math.abs(out[0] - s.flowX[k] / s.depth[k]) < 1e-12 && Math.abs(out[1] - s.flowZ[k] / s.depth[k]) < 1e-12);
});

test("a shore is where the water's level meets the ground, not where the squares end", () => {
  const beach = { version: 0, height: (x) => -0.1 * x }, flow = makeFlow({ size: 24, cells: 24, ground: beach });
  let shore = 12;
  while (flow.isWet(shore, 0.2)) shore -= 0.01;
  assert.ok(Math.abs(shore) < 0.05, `the shore of a still sea is at ${shore}, not 0`);
});

test("wind pushes the water downwind until the bed holds it back", () => {
  const flow = makeFlow({ size: 64, cells: 16, ground: flat(-2), wind: (x, y, z, t, out) => { out[0] = 10; out[1] = 0; out[2] = 0; return out; } });
  for (let n = 0; n < 1200; n++) flow.step(n * dt, dt);
  assert.ok(flow.surface(30, 0) - flow.surface(-30, 0) > 1e-4, "it heaps up against the lee wall");
  assert.ok(off(flow.ledger()) <= 1e-12);
});

test("in a world it stops while it is off, is then absent, ignores what is done to it, and goes on from where it was", () => {
  const world = createWorld({ ground: rolling, maxSteps: Infinity }), flow = world.add("flow", makeFlow({ size: 8, cells: 32, ground: rolling }));
  flow.add(0, 2, 1, 1);
  world.advance(0.5);
  const before = flow.state();
  world.set("flow", false);
  assert.equal(flow.surface(1, 1), rolling.height(1, 1));
  assert.equal(flow.isWet(3, 1), false);
  flow.add(0, 0, 1, 5); flow.strike(0, 0, 1, 1);
  world.advance(0.5);
  assert.deepEqual(flow.state(), before);
  world.set("flow", true);
  world.advance(dt);
  assert.notDeepEqual(flow.state(), before);
});

test("it refuses what it cannot use, by name", () => {
  const ground = flat(), make = (more) => () => makeFlow({ size: 4, cells: 8, ground, ...more }), flow = make()();
  assert.throws(make({ size: 0 }), /size must be above 0/);
  assert.throws(make({ cells: 2.5 }), /cells must be a whole number/);
  assert.throws(make({ ground: {} }), /ground with height/);
  assert.throws(make({ level: NaN }), /level must be a number/);
  assert.throws(make({ drag: -1 }), /drag must be from 0 up/);
  assert.throws(() => flow.step(0, 0), /dt must be above 0/);
  assert.throws(() => flow.setEdgeLevel("east", 1), /an edge is one of -x, \+x, -z, \+z, not east/);
  assert.throws(() => flow.setEdgeLevel("-x", null), /level must be a number/);
  assert.throws(() => flow.add(0, 0, -1, 1), /radius must be above 0/);
  assert.throws(() => flow.add(0, NaN, 1, 1), /z must be a number/);
  assert.throws(() => flow.strike(0, 0, 1, Infinity), /push must be a number/);
});
