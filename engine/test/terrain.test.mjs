// What owl/components/terrain.md says of the ground, with no page and no graphics card.
import { test } from "node:test";
import assert from "node:assert/strict";
import { makeIsland, seaBed, slopeStep } from "../terrain.mjs";
import { makeEditableGround } from "../ground-edit.mjs";
import { makeRandom } from "../random.mjs";

// Worked out by hair trigger's own compiled code at commit 6a80b2c: sel_terrain_seeded_js and its two slopes, for
// seed 31337, c0 1, c1 1.1, c2 -7.5.
const HAIR_TRIGGER = [
  [[-580, 0], 62.97372790037863, -0.6826916794662072, -0.17764483359830582],
  [[137.5, -412.25], 78.19229586770716, 0.17138490116350155, -0.7922257975839414],
  [[901, 333], 14.311644624629825, -0.1493319977781402, -0.24250025320042942],
  [[-1500, 1200], -150.49482598934028, -0.3411099030717744, 0.20329560476538583],
];
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what ?? "value"}: ${a} and ${b} differ by ${Math.abs(a - b)}, more than ${by}`);

test("the island is hair trigger's, height and slope", () => {
  const g = makeIsland({ seed: 31337, c0: 1, c1: 1.1, c2: -7.5 });
  for (const [[x, z], h, gx, gz] of HAIR_TRIGGER) {
    near(g.height(x, z), h, 1e-12 * Math.abs(h)); near(g.gradX(x, z), gx, 1e-12); near(g.gradZ(x, z), gz, 1e-12);
  }
});

test("an island comes from plain settings, so a worker can rebuild it", () => {
  const settings = { seed: 7, c0: 0.9, c1: 1.2, c2: 3, craters: [{ x: 10, z: -20, radius: 8, depth: 3 }] };
  const a = makeIsland(settings), b = makeIsland(structuredClone(settings));
  for (let x = -40; x < 60; x += 7) assert.equal(a.height(x, -20), b.height(x, -20));
  assert.throws(() => makeIsland({ seed: "x" }), /seed must be a number/);
  assert.throws(() => a.addCrater(0, 0, 0, 1), /radius must be above 0/);
});

test("a crater meets the ground with no step in height or slope, and its slope is the slope of its height", () => {
  for (const [radius, depth] of [[3.2, 1.6], [4.6, 2.4], [16, 5.5]]) {
    const bare = makeIsland({ seed: 3 }), g = makeIsland({ seed: 3 }), x = 40, z = -90;
    g.addCrater(x, z, radius, depth);
    near(bare.height(x, z) - g.height(x, z), depth, 1e-12, "the middle is as deep as asked");
    const most = depth / radius;
    for (let a = 0; a < 6.28; a += 0.3) {
      const at = (d) => [x + Math.cos(a) * d, z + Math.sin(a) * d], rim = 2 * radius;
      for (const f of ["height", "gradX", "gradZ"]) {
        const less = (d) => bare[f](...at(d)) - g[f](...at(d));
        near(less(rim - 1e-6), 0, 1e-6 * most, `${f} just inside`);
        assert.equal(less(rim + 1e-9), 0);
        for (let d = 0; d < rim * 1.1; d += rim / 400) near(less(d), less(d + rim / 400), 0.03 * (f === "height" ? depth : most), `${f} jumps at ${d}`);
      }
      const p = at(radius * 0.8), e = 1e-4;
      near(g.gradX(...p), (g.height(p[0] + e, p[1]) - g.height(p[0] - e, p[1])) / 2 / e, 1e-6);
      near(g.gradZ(...p), (g.height(p[0], p[1] + e) - g.height(p[0], p[1] - e)) / 2 / e, 1e-6);
    }
  }
});

test("a crater is undone exactly, in any order, and each change shows in version", () => {
  const g = makeIsland({ seed: 11 }), places = [[0, 0], [6, 2], [30, -9], [3, -5]], all = () => places.flatMap((p) => [g.height(...p), g.gradX(...p), g.gradZ(...p)]);
  const bare = all(), v0 = g.version, a = g.addCrater(0, 0, 8, 3), one = all(), b = g.addCrater(5, 1, 6, 2);
  assert.notEqual(a, b);
  assert.equal(new Set([v0, v0 + 1, g.version]).size, 3);
  assert.equal(g.removeCrater(b), true);
  assert.deepEqual(all(), one);
  assert.equal(g.removeCrater(a), true);
  assert.deepEqual(all(), bare);
  const v = g.version;
  assert.equal(g.removeCrater(a), false);
  assert.equal(g.version, v);
  assert.deepEqual(g.craters(), []);
});

test("a step up a slope that is too steep is turned along it, and one down it never is", () => {
  const slope = (m) => ({ height: (x) => m * x, gradX: () => m, gradZ: () => 0 });
  assert.deepEqual(slopeStep(0, 0, 1, 0.5, 0.4, slope(0.3)), [1, 0.5]);
  assert.deepEqual(slopeStep(0, 0, -1, 0.5, 0.4, slope(3)), [-1, 0.5]);
  const out = [9, 9], got = slopeStep(0, 0, 1, 0.5, 0.4, slope(0.8), out);
  assert.equal(got, out);
  assert.ok(got[1] > 0 && got[0] > 0, "it keeps to its side and still climbs");
  near(Math.hypot(...got), Math.hypot(1, 0.5), 1e-12);
  assert.ok(0.8 * got[0] <= 0.4 * Math.hypot(...got));
  assert.deepEqual(slopeStep(0, 0, 0, 0, 0.4, slope(9)), [0, 0]);
  const pit = { height: (x, z) => 5 * Math.hypot(x, z), gradX: (x, z) => 5 * x / (Math.hypot(x, z) || 1), gradZ: (x, z) => 5 * z / (Math.hypot(x, z) || 1) };
  assert.deepEqual(slopeStep(0, 0, 1, 0, 0.4, pit), [0, 0], "there is no way out of a pit");
});

test("no step on the island climbs more steeply than it may", () => {
  const g = makeIsland({ seed: 5 }), r = makeRandom(1);
  let turned = 0;
  for (let i = 0; i < 4000; i++) {
    const x = r.range(-900, 900), z = r.range(-900, 900), a = r.range(0, 6.28), far = r.range(0.1, 6), dx = Math.cos(a) * far, dz = Math.sin(a) * far;
    const [ox, oz] = slopeStep(x, z, dx, dz, 0.5, g), went = Math.hypot(ox, oz);
    assert.ok(went <= far * (1 + 1e-12));
    if (ox !== dx || oz !== dz) turned++;
    for (let k = 1; k <= 8; k++) {
      const rise = g.height(x + ox * k / 8, z + oz * k / 8) - g.height(x + ox * (k - 1) / 8, z + oz * (k - 1) / 8);
      assert.ok(rise <= 0.5 * went / 8 * 1.02 + 1e-9, `a rise of ${rise} over ${went / 8}`);
    }
  }
  assert.ok(turned > 200, `only ${turned} were turned`);
});

test("the sea bed holds the heights at the centres, and reads the ground again only when it changed", () => {
  const g = makeIsland({ seed: 2 }), bed = seaBed(g, { size: 200, cells: 40 });
  const right = () => { for (let j = 0; j < 40; j++) for (let i = 0; i < 40; i++) assert.equal(bed.heights[j * 40 + i], Math.fround(g.height(i * 5 - 97.5, j * 5 - 97.5))); };
  assert.ok(bed.heights instanceof Float32Array);
  right();
  assert.equal(bed.version, g.version);
  assert.equal(bed.refresh(), false);
  const ids = [g.addCrater(20, 30, 9, 4), g.addCrater(-99, 0, 12, 4)];
  assert.notEqual(bed.version, g.version);
  assert.equal(bed.refresh(), true);
  right();
  g.removeCrater(ids[0]); for (let i = 0; i < 100; i++) g.addCrater(i, -i, 4, 1);       // more than the ground remembers
  bed.refresh(); right();
  // a ground that does not say where it changed is read whole
  let h = 1;
  const plain = { height: () => h, version: 0 }, b = seaBed(plain, { size: 4, cells: 2 });
  h = 2; plain.version++; b.refresh();
  assert.deepEqual([...b.heights], [2, 2, 2, 2]);
});

// ---- ground-edit.mjs ----
const balance = (g) => { const l = g.ledger(), whole = Math.abs(l.start) + l.piled + l.dug + l.carried + l.lost; near(l.start + l.piled - l.dug - l.carried - l.lost, l.now, 1e-9 * whole, "the ledger"); return l; };
const steepest = (g) => {
  let most = 0; const w = g.size / g.cells, e = 1e-7;
  for (let j = 0; j < g.cells; j++) for (let i = 0; i < g.cells; i++) for (const a of [-e, e]) for (const b of [-e, e]) {
    const x = (i + 0.5) * w - g.size / 2 + a, z = (j + 0.5) * w - g.size / 2 + b;
    most = Math.max(most, Math.hypot(g.gradX(x, z), g.gradZ(x, z)));
  }
  return most;
};

test("dig and pile move the volume they say, and flatten moves none in or out", () => {
  const g = makeEditableGround({ size: 10, cells: 100 }), v = g.version;
  near(g.pile(1, 1, 1, 0.5), 0.5, 1e-12);
  assert.ok(g.height(1, 1) > 0.3 && g.height(3, 3) === 0 && g.version > v);
  near(g.dig(-2, 0, 0.8, 0.3), 0.3, 1e-12);
  assert.ok(g.height(-2, 0) < 0);
  const half = g.pile(5, 0, 1, 1);
  near(half, 0.5, 0.01, "half of it fell past the edge");
  assert.equal(g.pile(50, 0, 1, 1), 0);
  near(g.pile(0.01, 0.02, 0.001, 0.001), 0.001, 1e-12, "a spot smaller than a square");
  const before = g.ledger().now, was = g.height(1, 1);
  assert.ok(g.flatten(1, 1, 1.5) > 0);
  assert.ok(g.height(1, 1) < was / 2);
  near(g.ledger().now, before, 1e-12);
  const l = balance(g);
  near(l.piled, 0.501 + half, 1e-12); near(l.dug, 0.3, 1e-12);
  assert.throws(() => g.dig(0, 0, 1, -1), RangeError);
  assert.throws(() => g.pile(NaN, 0, 1, 1), TypeError);
});

test("editable ground can start from any ground, and its slopes are those of its heights", () => {
  const island = makeIsland({ seed: 4 }), g = makeEditableGround({ size: 60, cells: 30, heights: island }), r = makeRandom(3);
  near(g.height(1, 1), island.height(1, 1), 1e-12);
  assert.ok(g.heights instanceof Float64Array);
  for (let i = 0; i < 300; i++) {
    const x = Math.floor(r.range(-28, 28)) + 0.5, z = Math.floor(r.range(-28, 28)) + 0.5, e = 1e-4;
    near(g.gradX(x, z), (g.height(x + e, z) - g.height(x - e, z)) / 2 / e, 1e-7); near(g.gradZ(x, z), (g.height(x, z + e) - g.height(x, z - e)) / 2 / e, 1e-7);
  }
  assert.throws(() => makeEditableGround({ size: 1, cells: 4, heights: [1, 2] }), /need 16 heights/);
});

test("an edit says how far it reaches: to the next centre, and beyond the edge for ever", () => {
  const same = (x, z, volume) => {
    const g = makeEditableGround({ size: 12, cells: 40 }), wide = seaBed(g, { size: 24, cells: 48 }), fine = seaBed(g, { size: 12, cells: 240 });
    g.pile(x, z, 1.5, volume);
    wide.refresh(); fine.refresh();
    assert.deepEqual(wide.heights, seaBed(g, { size: 24, cells: 48 }).heights, `beyond the edge, from ${x}, ${z}`);
    assert.deepEqual(fine.heights, seaBed(g, { size: 12, cells: 240 }).heights, `within, from ${x}, ${z}`);
    return wide;
  };
  assert.ok(same(6, 0, 3).heights[24 * 48 + 47] > 1, "level with the edge, far beyond it");
  for (const [x, z] of [[-6, 0], [0, 6], [0, -6], [5, 5], [-5.9, -5.9], [0.1, -0.07], [2, 1.3]]) same(x, z, 3);
  // sliding and washing say so too
  const g = makeEditableGround({ size: 12, cells: 40 }), bed = seaBed(g, { size: 24, cells: 48 });
  const fresh = (what) => { bed.refresh(); assert.deepEqual(bed.heights, seaBed(g, { size: 24, cells: 48 }).heights, what); };
  g.pile(4.6, 4.6, 1, 4); fresh("piled");
  for (let i = 0; i < 200; i++) { g.slump(1 / 60, 0.5); fresh("slid"); }
  for (let i = 0; i < 20; i++) { g.wash(1 / 60, { depth: () => 0.2, flow: (x, z, o) => { o[0] = 1.5; o[1] = 0.3; return o; } }); fresh("washed"); }
});

test("steep sand slides until it rests, none lost, and then lies still", () => {
  for (const [cells, rest] of [[64, 0.6], [48, 0.35]]) {
    const g = makeEditableGround({ size: 4, cells });
    g.pile(0.3, -0.2, 0.4, 0.4); g.dig(-1.2, 1.9, 0.4, 0.2);
    assert.ok(steepest(g) > 3 * rest);
    let steps = 0;
    while (g.slump(1 / 60, rest) > 0) assert.ok(++steps < 20000, "it never settles");
    assert.ok(steepest(g) <= rest * 1.01, `${steepest(g)} is steeper than ${rest}`);
    balance(g);
    const v = g.version, now = g.heights.slice();
    assert.equal(g.slump(1 / 60, rest), 0);
    assert.equal(g.version, v);
    assert.deepEqual(g.heights, now);
    assert.ok(g.height(0.3, -0.2) > 0.1, "a heap is still a heap");
  }
});

test("fast shallow water takes sand up and drops it where it slows, and every grain is accounted for", () => {
  const g = makeEditableGround({ size: 8, cells: 80 }), fast = { depth: () => 0.2, flow: (x, z, out) => { out[0] = x < 0 ? 1.5 : 0.05; out[1] = 0; return out; } };
  let taken = 0;
  for (let i = 0; i < 600; i++) taken += g.wash(1 / 60, fast, 1);
  assert.ok(taken > 0);
  assert.ok(g.height(-3, 0) < -0.001, "worn where it is fast");
  assert.ok(g.height(0.4, 0) > 0.001, "built up where it slows");
  const l = balance(g);
  assert.ok(l.carried > 0);
  const slow = { depth: () => 2, flow: (x, z, out) => { out[0] = out[1] = 0.1; return out; } }, still = makeEditableGround({ size: 8, cells: 20 });
  assert.equal(still.wash(1 / 60, slow), 0);
  assert.equal(still.version, 0);
  // it runs off the edge, and what is held falls when the water goes
  const out = makeEditableGround({ size: 8, cells: 40 }), river = { depth: () => 0.2, flow: (x, z, o) => { o[0] = 1; o[1] = -1.2; return o; } };
  for (let i = 0; i < 300; i++) out.wash(1 / 60, river);
  assert.ok(balance(out).lost > 0);
  out.wash(1 / 60, { depth: () => 0, flow: river.flow });
  near(out.ledger().carried, 0, 1e-12, "all but what a height cannot show");
  balance(out);
  assert.throws(() => out.wash(1 / 60, { depth: () => NaN, flow: river.flow }), RangeError);
});

test("everything at once for a minute, and the sand still adds up; the same start gives the same grains", () => {
  const run = () => {
    const g = makeEditableGround({ size: 6, cells: 48, heights: { height: (x) => 0.2 * x } }), r = makeRandom(8), bed = seaBed(g, { size: 6, cells: 48 });
    const water = { depth: (x, z) => Math.max(0, 0.1 - g.height(x, z)), flow: (x, z, o) => { o[0] = Math.sin(z * 2); o[1] = Math.cos(x * 3) * 0.8; return o; } };
    for (let i = 0; i < 3600; i++) {
      if (i % 20 === 0) (r.next() < 0.5 ? g.dig : g.pile)(r.range(-3, 3), r.range(-3, 3), r.range(0.2, 0.8), r.range(0, 0.05));
      g.slump(1 / 60, 0.6); g.wash(1 / 60, water, 1);
      if (i % 600 === 0) { bed.refresh(); assert.equal(bed.version, g.version); assert.deepEqual(bed.heights, Float32Array.from(g.heights)); }
    }
    balance(g);
    return g.heights;
  };
  assert.deepEqual(run(), run());
});
