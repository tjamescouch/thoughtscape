// What owl/components/water.md says of the picture of the water, in a real Chrome: the finer flow and the waves on the
// graphics card against the plain ones, and the drawn surface, read back from the shader that draws it.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser, sleep } from "./browser.mjs";

let browser;
describe("the water, on the card and drawn", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  async function page(t) {
    const p = await browser.open({ width: 320, height: 200 });
    t.after(() => p.close());
    await p.run(async () => {
      window.THREE = await import("three");
      for (const m of ["stage", "gpu", "water", "water-flow", "water-gpu", "water-draw", "biomes", "world"]) Object.assign(window, await import(`/engine/${m}.mjs`));
      window.stage = createStage(document.querySelector("canvas"));
      window.gpu = createGpu(stage.gl);
      window.dt = 1 / 60;
      window.shore = { version: 0, height: (x, z) => 0.09 * x - 0.4 + 0.8 * Math.exp(-((x + 2) ** 2 + z * z) / 6), gradX: (x, z) => 0.09 - 0.8 * (x + 2) / 3 * Math.exp(-((x + 2) ** 2 + z * z) / 6), gradZ: (x, z) => -0.8 * z / 3 * Math.exp(-((x + 2) ** 2 + z * z) / 6) };
      window.coast = { version: 0, height: (x) => 0.06 * x - 2, gradX: () => 0.06, gradZ: () => 0 };
      /** How far the card's surface is from the plain flow's at worst, at the middle of every square that is wet on either. */
      window.apart = (flow, picture) => {
        const s = picture.after.read(), n = picture.cells;
        let worst = 0, wet = 0, least = Infinity;
        for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k += 4) {
          const x = ((i + 0.5) / n - 0.5) * flow.size, z = ((j + 0.5) / n - 0.5) * flow.size;
          least = Math.min(least, s[k]);
          if (s[k] > 0.001) wet++;
          worst = Math.max(worst, Math.abs(s[k] + s[k + 3] - Math.max(s[k + 3], flow.surface(x, z))));
        }
        const plain = flow.state().depth;
        return { worst, wet: wet / (n * n), plain: plain.reduce((sum, h) => sum + (h > 0.001), 0) / plain.length, least };
      };
      /** The drawn surface against the one that a swimmer meets, over wide metres about (x, z), from the shader that draws it. */
      window.drawn = (view, water, wide, at = [0, 0], t = 0) => {
        view.draw({ t, blend: 1, camera: stage.camera });
        const sheet = stage.scene.getObjectByName("sheet"), m = sheet.material.clone(), n = 400;
        m.uniforms = sheet.material.uniforms;
        m.fragmentShader = "varying vec3 tsAt; varying float tsWet; void main() { gl_FragColor = vec4(tsAt, tsWet); }";
        m.transparent = false; m.blending = THREE.NoBlending; m.toneMapped = false;
        const target = new THREE.WebGLRenderTarget(n, n, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        const eye = new THREE.OrthographicCamera(-wide / 2, wide / 2, wide / 2, -wide / 2, 1, 200), scene = new THREE.Scene(), copy = new THREE.Mesh(sheet.geometry, m);
        copy.frustumCulled = false; scene.add(copy);
        eye.position.set(at[0], 100, at[1]); eye.up.set(0, 0, -1); eye.lookAt(at[0], 0, at[1]);
        const { renderer } = stage, out = new Float32Array(n * n * 4);
        renderer.setRenderTarget(target); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(scene, eye);
        renderer.readRenderTargetPixels(target, 0, 0, n, n, out); renderer.setRenderTarget(null);
        target.dispose(); m.dispose();
        let worst = 0, seen = 0, low = Infinity, high = -Infinity;
        for (let k = 0; k < out.length; k += 4) {
          const [x, y, z, wet] = out.subarray(k, k + 4);
          if (wet < 0.02 || y - water.ground.height(x, z) < 0.002 || !(water.depth(x, z) > 0.002)) continue;
          seen++; low = Math.min(low, y); high = Math.max(high, y);
          worst = Math.max(worst, Math.abs(y - water.surface(x, z)));
        }
        return { worst, seen: seen / (n * n), tall: high - low };
      };
      /** Water that lies level and runs as it is told, { u, w } in m/s, for what the picture makes of a flow that is known. */
      window.stream = ({ size = 24, cells = 96, depth = 2, u = 0, w = 0 } = {}) => {
        const n = cells * cells, fill = (v) => new Float64Array(n).fill(v), spots = [];
        const water = { size, cells, level: 0, u, w, spots, ground: { height: () => -depth }, depth: () => depth, surface: () => 0, isWet: () => true, flow(x, z, out) { out[0] = water.u; out[1] = water.w; return out; },
          since: (seen) => ({ actions: spots.length, done: spots.slice(seen) }), state: () => ({ size, cells, depth: fill(depth), flowX: fill(water.u * depth), flowZ: fill(water.w * depth), heights: fill(-depth) }) };
        return water;
      };
      /** A photo from straight above of wide metres about the middle, as n x n brightnesses from 0 to 255, x to the right and z down. */
      window.above = (view, t, { wide = 8, n = 200 } = {}) => {
        const eye = new THREE.OrthographicCamera(-wide / 2, wide / 2, wide / 2, -wide / 2, 1, 200), target = new THREE.WebGLRenderTarget(n, n), px = new Uint8Array(n * n * 4), { renderer } = stage;
        eye.position.set(0, 100, 0); eye.up.set(0, 0, -1); eye.lookAt(0, 0, 0);
        view.draw({ t, blend: 1, camera: eye });
        renderer.setRenderTarget(target); renderer.setClearColor(0, 1); renderer.clear(); renderer.render(stage.scene, eye);
        renderer.readRenderTargetPixels(target, 0, 0, n, n, px); renderer.setRenderTarget(null); target.dispose();
        return Float32Array.from({ length: n * n }, (_, k) => { const i = k % n, q = ((n - 1 - Math.floor(k / n)) * n + i) * 4; return (px[q] + px[q + 1] + px[q + 2]) / 3; });
      };
      window.change = (a, b) => a.reduce((sum, v, k) => sum + Math.abs(v - b[k]), 0) / a.length;
      window.bedOf = (ground, size, cells) => ({ size, cells, version: 0, heights: Float32Array.from({ length: cells * cells }, (_, k) => ground.height((k % cells + 0.5) * size / cells - size / 2, (Math.floor(k / cells) + 0.5) * size / cells - size / 2)) });
    });
    return p;
  }

  test("the card's flow is within 1 mm of the plain flow after 30 steps from the same start", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const flow = makeFlow({ size: 64, cells: 256, ground: shore }), out = [];
      flow.setEdgeLevel("-x", 0.3);
      flow.add(-12, 6, 5, 20);
      const picture = makeFlowPicture(gpu, flow, { cells: 256 });
      for (let n = 0; n < 30; n++) {
        if (n === 10) flow.strike(-20, -8, 3, 0.3);
        flow.step(n * dt, dt); picture.step(n * dt, dt);
      }
      const s = flow.state(), c = picture.after.read();
      let depth = 0, moved = 0;
      s.depth.forEach((h, k) => { depth = Math.max(depth, Math.abs(h - c[k * 4])); moved = Math.max(moved, Math.abs(s.flowX[k])); });
      return { depth, moved };
    });
    t.diagnostic(`${(seen.depth * 1000).toFixed(4)} mm`);
    assert.ok(seen.moved > 0.2, "the water should be moving");
    assert.ok(seen.depth < 0.001, `${seen.depth} m`);
    assert.deepEqual(p.problems, []);
  });

  test("each of the four edges is the same edge on the card", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => ["-x", "+x", "-z", "+z"].map((edge) => {
      const flow = makeFlow({ size: 64, cells: 256, ground: { version: 0, height: (x, z) => -1 + 0.2 * Math.exp(-(x * x + z * z) / 60) } });
      flow.setEdgeLevel(edge, 0.3);
      const picture = makeFlowPicture(gpu, flow, { cells: 256 });
      for (let n = 0; n < 30; n++) { flow.step(n * dt, dt); picture.step(n * dt, dt); }
      const now = flow.state().depth, card = picture.after.read(), came = flow.ledger().tideIn;
      picture.dispose();
      return { edge, came, worst: now.reduce((m, h, k) => Math.max(m, Math.abs(h - card[k * 4])), 0) };
    }));
    for (const { edge, came, worst } of seen) {
      assert.ok(came > 1, `the tide should come in at ${edge}`);
      assert.ok(worst < 0.001, `${edge}: ${worst} m`);
    }
    assert.deepEqual(p.problems, []);
  });

  test("ribbons and foam go with the flow, at its speed", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const water = stream({ u: 0.9, w: -0.5 }), view = makeWaterView(stage, water, { biome: biome("beach") }), of = stage.scene.getObjectByName("sheet").material.uniforms, out = {};
      let n = 0;
      const run = (steps) => { for (let i = 0; i < steps; i++, n++) view.step(n * dt, dt); };
      const middle = () => {
        const { data } = of.tsFoam.value.image, N = water.cells, wide = water.size / N;
        let all = 0, x = 0, z = 0;
        for (let k = 0; k < N * N; k++) { const f = data[k * 2 + 1]; all += f; x += f * (k % N) * wide; z += f * Math.floor(k / N) * wide; }
        return [x / all, z / all];
      };
      water.spots.push({ x: -1, z: 1, radius: 1.5 });
      run(1);
      const from = middle();
      run(60);
      out.foam = middle().map((v, i) => v - from[i]);                              // in a second
      const { data, width } = of.tsTrails.value.image, was = of.tsOldTrails.value.image.data;
      out.heads = [];
      for (let k = (width - 1) * 4; k < data.length; k += width * 4) out.heads.push([(data[k] - was[k]) / dt, (data[k + 1] - was[k + 1]) / dt]);
      return out;
    });
    t.diagnostic(`foam ${seen.foam} m in a second`);
    assert.ok(Math.hypot(seen.foam[0] - 0.9, seen.foam[1] + 0.5) < 0.05, `foam went ${seen.foam}`);
    const going = seen.heads.filter(([x, z]) => x || z);                             // the rest have just begun anew
    assert.ok(going.length > 0.9 * seen.heads.length, `${going.length} of ${seen.heads.length} ribbons go`);
    for (const [x, z] of going) assert.ok(Math.hypot(x - 0.9, z + 0.5) < 0.01, `a ribbon goes ${x}, ${z}`);
    assert.deepEqual(p.problems, []);
  });

  test("the foam's pattern is carried by the water, and does not jump when the flow turns", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const water = stream({ depth: 0.5, u: 0.25 }), view = makeWaterView(stage, water, { biome: biome("beach") }), n = 200, out = {};
      for (const effect of ["ribbons", "caustics", "glints"]) view.setEffect(effect, false);
      let step = 0;
      const run = (steps) => { for (let i = 0; i < steps; i++, step++) view.step(step * dt, dt); return above(view, step * dt); };
      const foam = (steps) => { const all = run(steps); view.setEffect("foam", false); const bare = above(view, step * dt); view.setEffect("foam", true); return all.map((v, k) => v - bare[k]); };   // without the sand, which lies still
      run(150); water.spots.push({ x: 0, z: 0, radius: 12 });
      const first = foam(30), later = foam(24);                                       // in which it goes 0.1 m, 2.5 of the photo's points
      const off = (by) => { let sum = 0, all = 0; for (let j = 0; j < n; j++) for (let i = 10; i < n - 10; i++) { sum += Math.abs(later[j * n + i] - first[j * n + i - by]); all++; } return sum / all; };
      out.shifts = Array.from({ length: 17 }, (_, i) => [i - 8, off(i - 8)]);
      out.usual = 0; out.turned = 0;
      for (let turn = 0, a = run(0); turn < 6; turn++) {                              // at six ages of the pattern
        for (let i = 0; i < 25; i++) { const b = run(1); if (i) out.usual = Math.max(out.usual, change(a, b)); else if (turn) out.turned = Math.max(out.turned, change(a, b)); a = b; }
        water.u = -water.u;
      }
      return out;
    });
    t.diagnostic(JSON.stringify(seen));
    const [by] = seen.shifts.reduce((best, s) => (s[1] < best[1] ? s : best));
    assert.ok(by >= 2 && by <= 4, `it looks most like itself ${by} points on, not 2 to 4`);
    assert.ok(seen.usual > 0.1, "there should be foam that moves");
    assert.ok(seen.turned < 1.5 * seen.usual, `${seen.turned} when the flow turns, ${seen.usual} between other steps`);
    assert.deepEqual(p.problems, []);
  });

  test("the path that carries the pattern starts afresh in turn, so the pattern is never stretched far", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const water = stream({ u: 0.9, w: -0.5 }), view = makeWaterView(stage, water, { biome: biome("beach") }), of = stage.scene.getObjectByName("sheet").material.uniforms;
      const turn = 8 * Math.sqrt(of.tsFine.value), most = [0, 0], fresh = [[], []], middle = (water.cells * (water.cells >> 1) + (water.cells >> 1)) * 4;
      const was = [0, 0];
      for (let n = 0; n * dt < 3 * turn; n++) {
        view.step(n * dt, dt); view.draw({ t: n * dt, blend: 1, camera: stage.camera });
        const gone = of.tsNowGone.value.image.data;
        for (const copy of [0, 1]) {
          const far = Math.hypot(gone[middle + copy * 2], gone[middle + copy * 2 + 1]);
          most[copy] = Math.max(most[copy], far);
          if (far < was[copy]) fresh[copy].push((n + 1) * dt / turn);
          was[copy] = far;
        }
      }
      return { most, fresh, far: Math.hypot(0.9, 0.5) * turn, step: dt / turn };
    });
    t.diagnostic(JSON.stringify(seen));
    seen.fresh.forEach((times, copy) => {
      assert.ok(seen.most[copy] > 0.9 * seen.far && seen.most[copy] < 1.01 * seen.far, `copy ${copy} is carried ${seen.most[copy]} m, and ${seen.far} m is one turn`);
      assert.ok(times.length >= 2, `copy ${copy} started afresh at ${times}`);
      // a copy is unseen at a whole turn, and the other at a half
      for (const at of times) assert.ok(Math.abs((at + copy / 2) - Math.round(at + copy / 2)) < 2.1 * seen.step, `copy ${copy} started afresh ${at} turns in, while it was seen`);
    });
    assert.deepEqual(p.problems, []);
  });

  test("for a person who asked for reduced motion the ripples, the foam's pattern and the light on the bed hold still", async (t) => {
    const p = await page(t), moves = () => p.run(() => {
      const water = stream({ depth: 0.12, u: 1 }), view = makeWaterView(stage, water, { biome: biome("beach") }), out = {};
      view.setEffect("ribbons", false);
      let step = 0;
      const run = (steps) => { for (let i = 0; i < steps; i++, step++) view.step(step * dt, dt); return above(view, step * dt); };
      const a = run(600);
      out.moved = change(a, run(45));
      view.setEffect("foam", false); out.foam = change(a, above(view, step * dt));
      view.dispose();
      return out;
    });
    const usual = await moves();
    await p.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    const calm = await moves();
    t.diagnostic(JSON.stringify({ usual, calm }));
    assert.ok(usual.moved > 1 && usual.foam > 1);
    assert.equal(calm.moved, 0);
    assert.ok(calm.foam > 1, "the foam is still drawn");
    assert.deepEqual(p.problems, []);
  });

  test("a finer picture repeats edges, additions, strikes and changed ground, and its surface stays near the plain one", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const ground = { ...shore, dug: 0, height: (x, z) => shore.height(x, z) - ground.dug * Math.max(0, 1 - ((x + 6) ** 2 + (z - 4) ** 2) / 9), changedSince: () => [[-9, 1, -3, 7]] };
      const flow = makeFlow({ size: 24, cells: 96, ground }), picture = makeFlowPicture(gpu, flow, { cells: 256 }), out = [];
      for (let n = 0; n < 600; n++) {
        const t = n * dt;
        flow.setEdgeLevel("-x", 0.3 * Math.sin(t) + 0.1);
        if (n === 100) flow.add(-8, -5, 1.5, 1);
        if (n === 200) flow.strike(-7, 5, 1, 0.3);
        if (n === 300) { ground.dug = 0.4; ground.version++; }
        picture.step(t, dt); flow.step(t, dt);
        if (n % 50 === 49) { picture.step(t, dt); out.push(apart(flow, picture)); }
      }
      return out;
    });
    t.diagnostic(`worst ${Math.max(...seen.map((s) => s.worst))} m`);
    t.diagnostic(JSON.stringify(seen));
    for (const { worst, least, wet, plain } of seen) {
      assert.ok(worst < 0.045, `${worst} m apart: it should ease back before it is 5 cm off, not drift there and snap back, which flashes`);
      assert.ok(least >= 0);
      assert.ok(Math.abs(wet - plain) < 0.03, `${wet} of it is wet, and ${plain} of the plain flow`);
    }
    assert.deepEqual(p.problems, []);
  });

  test("the drawn surface is within 5 cm of the surface that swimmers meet, for every kind of water", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const out = {}, colours = biome("beach");
      const ofFlow = (cells) => {
        const flow = makeFlow({ size: 24, cells: 96, ground: shore }), picture = cells ? makeFlowPicture(gpu, flow, { cells }) : undefined, view = makeWaterView(stage, flow, { picture, biome: colours });
        let worst = { worst: 0 };
        for (let n = 0; n < 480; n++) {
          flow.setEdgeLevel("-x", 0.2 * Math.sin(2.1 * n * dt) + 0.1);
          flow.step(n * dt, dt); picture?.step(n * dt, dt); view.step(n * dt, dt);
          if (n % 40 === 39) { const d = drawn(view, flow, 26, [0, 0], n * dt); if (d.worst > worst.worst) worst = d; }
        }
        view.dispose(); picture?.dispose();
        return worst;
      };
      out.flow = ofFlow(0); out.picture = ofFlow(256);
      const ofSea = (waves) => {
        const sea = makeSwellSea({ ground: coast }), picture = waves ? makeWaves(gpu, { sea, size: 120, cells: 256 }) : undefined, bed = bedOf(coast, 400, 256);
        const view = makeWaterView(stage, sea, { bed, picture, biome: colours });
        let worst = { worst: 0 }, near = 0;
        for (let n = 0; n < 600; n++) {
          sea.step(n * dt, dt); picture?.step(n * dt, dt); view.step(n * dt, dt);
          if (n % 100 === 99) for (const [wide, at, from] of [[60, [-10, 0], 0], [60, [-10, 0], 60], [60, [-10, 0], 110], [160, [-60, 30], 0]]) { stage.camera.position.set(from, 5, 0); const d = drawn(view, sea, wide, at, (n + 1) * dt); if (wide === 60 && from === 0) near = Math.max(near, d.worst); if (d.worst > worst.worst) worst = d; }
        }
        view.dispose(); picture?.dispose();
        return { ...worst, near };
      };
      out.sea = ofSea(false); out.waves = ofSea(true);
      return out;
    });
    t.diagnostic(JSON.stringify(seen));
    assert.deepEqual(p.problems, []);
    assert.ok(seen.waves.near > seen.sea.near + 0.005, "the waves should be drawn as well as the swell");
    for (const [kind, { worst, seen: part, tall }] of Object.entries(seen)) {
      assert.ok(part > 0.2 && tall > 0.05, `${kind} should be seen, and move`);
      assert.ok(worst < 0.05, `${kind}: ${worst} m`);
    }
  });

  test("the open sea is drawn within 5 cm as far as 150 m from the camera, and further off within half a thousandth of the distance", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const deep = { version: 0, height: () => -30, gradX: () => 0, gradZ: () => 0 }, sea = makeSwellSea({ ground: deep }), view = makeWaterView(stage, sea, { bed: bedOf(deep, 400, 64), biome: biome("beach") });
      stage.camera.position.set(0, 5, 0);
      return [20, 80, 135, 200, 300, 500, 1000, 2000].map((d) => {
        let worst = 0;
        for (const t of [3, 17, 40]) { sea.step(t, 0); for (const at of [[d, 0], [0, d]]) worst = Math.max(worst, drawn(view, sea, 30, at, t).worst); }
        return [d, worst];
      });
    });
    t.diagnostic(JSON.stringify(seen));
    for (const [d, worst] of seen) assert.ok(worst < (d < 150 ? 0.05 : d * 0.0005), `${worst} m at ${d} m`);
    assert.deepEqual(p.problems, []);
  });

  test("at the waterline of an island's steep, uneven shore the drawn sea is within 0.2 m", async (t) => {
    const p = await page(t);
    const seen = await p.run(async () => {
      const { makeIsland, seaBed } = await import("/engine/terrain.mjs");
      const ground = makeIsland({ seed: 31337 }), sea = makeSwellSea({ ground }), view = makeWaterView(stage, sea, { bed: seaBed(ground, { size: 3200, cells: 512 }), biome: biome("beach") }), out = [];
      for (let a = 0; a < 48; a += 3) {
        const c = Math.cos(a * Math.PI / 24), s = Math.sin(a * Math.PI / 24);
        let r = 1580;
        while (r > 5 && !(ground.height(r * c, r * s) > 0)) r--;
        stage.camera.position.set(r * c, 3, r * s);
        sea.step(3, 0);
        out.push(drawn(view, sea, 30, [r * c, r * s], 3).worst);
      }
      return out;
    });
    t.diagnostic(`worst ${Math.max(...seen)} m`);
    assert.ok(Math.max(...seen) > 0 && Math.max(...seen) < 0.2, `${seen}`);
    assert.deepEqual(p.problems, []);
  });

  test("waves by the wave equation are the card's twin of the plain maths, and slow and grow no wilder on a shore", async (t) => {
    const p = await page(t);
    const seen = await p.run(async () => {
      const { swell_gx, wave_c2, wave_step } = await import("/engine/gen/water.mjs");
      const sea = makeSwellSea({ ground: coast }), N = 256, size = 120, wide = size / N, waves = makeWaves(gpu, { sea, size, cells: N });
      const at = (i) => (i + 0.5) * wide - size / 2, c2 = new Float64Array(N * N), damp = new Float64Array(N * N);
      let now = new Float64Array(N * N), was = new Float64Array(N * N), next = new Float64Array(N * N), deepest = 0;
      const smooth = (v) => { const s = Math.min(1, Math.max(0, v / 1.5)); return s * s * (3 - 2 * s); };
      for (let k = 0; k < N * N; k++) {
        const x = at(k % N), z = at(Math.floor(k / N)), deep = -coast.height(x);
        c2[k] = wave_c2(deep); damp[k] = 0.05 * smooth(deep) + 3 * (1 - smooth(deep)); deepest = Math.max(deepest, deep);
        if (deep > 0) now[k] = was[k] = swell(x, z, 0, sea.w0, sea.wz0);
      }
      const parts = Math.max(1, Math.ceil(dt * Math.sqrt(9.81 * (deepest + 0.1)) / (0.6 * wide))), d = dt / parts;
      for (let n = 0; n < 240; n++) {
        waves.step(n * dt, dt);
        for (let part = 0; part < parts; part++) {
          for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) next[k] = i === 0 || j === 0 || i === N - 1 || j === N - 1 ? swell(at(i), at(j), (n + 1) * dt, sea.w0, sea.wz0)
            : wave_step(now[k], was[k], now[k + N], now[k - N], now[k + 1], now[k - 1], c2[k], c2[k + N], c2[k - N], c2[k + 1], c2[k - 1], 1 / (wide * wide), d, d * damp[k], 0);
          [was, now, next] = [now, next, was];
        }
      }
      const s = waves.after.read();
      let worst = 0, tall = 0;
      now.forEach((v, k) => { worst = Math.max(worst, Math.abs(v - s[k * 4])); tall = Math.max(tall, Math.abs(v)); });
      return { worst, tall };
    });
    t.diagnostic(JSON.stringify(seen));
    assert.ok(seen.tall > 0.3 && seen.tall < 5);
    assert.ok(seen.worst < 0.001, `${seen.worst} m`);
    assert.deepEqual(p.problems, []);
  });

  test("off means absent: a part turned off holds no card memory, and comes back as it was or as the plain flow is", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const flow = makeFlow({ size: 24, cells: 96, ground: shore }), picture = makeFlowPicture(gpu, flow), view = makeWaterView(stage, flow, { picture, biome: biome("beach") });
      const sea = makeSwellSea({ ground: coast }), waves = makeWaves(gpu, { sea, size: 120 }), { memory } = stage.renderer.info, out = {};
      const show = () => { view.draw({ t: 1, blend: 1, camera: stage.camera }); stage.renderer.render(stage.scene, stage.camera); };
      const run = (n) => { for (let i = 0; i < n; i++) { flow.step(i * dt, dt); if (picture.after) picture.step(i * dt, dt); view.step(i * dt, dt); waves.step(i * dt, dt); } };
      flow.setEdgeLevel("-x", 0.3);
      run(30); show();
      out.with = { ...memory };
      picture.setOn(false); out.pictureOff = picture.after === undefined && picture.before === undefined;
      show(); run(20); show();
      picture.setOn(true); out.again = apart(flow, picture).worst;
      const kept = Array.from(waves.after.read());
      waves.setOn(false); out.wavesOff = waves.after === undefined;
      waves.setOn(true); out.same = waves.after.read().every((v, k) => v === kept[k]);
      view.setOn(false); show(); out.off = { ...memory };
      view.setOn(true); show(); out.back = { ...memory };
      view.setDrawn(false); out.hidden = !stage.scene.getObjectByName("water").visible; view.setDrawn(true);
      view.dispose(); picture.dispose(); waves.dispose();
      out.gone = !stage.scene.getObjectByName("water");
      return out;
    });
    t.diagnostic(JSON.stringify(seen));
    assert.ok(seen.pictureOff && seen.wavesOff && seen.same && seen.hidden && seen.gone);
    assert.ok(seen.again < 0.0501, `${seen.again} m`);
    assert.ok(seen.with.geometries >= 2 && seen.with.textures >= 3);
    assert.equal(seen.off.geometries, 0);
    assert.equal(seen.back.geometries, seen.with.geometries);
    assert.deepEqual(p.problems, []);
  });

  test("each effect changes the picture, and an unknown name, a missing bed or the wrong picture is refused", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const flow = makeFlow({ size: 24, cells: 96, ground: shore }), view = makeWaterView(stage, flow, { biome: biome("beach") }), { renderer, scene, camera } = stage, out = {};
      for (let n = 0; n < 300; n++) { flow.setEdgeLevel("-x", 0.2 * Math.sin(2.1 * n * dt) + 0.15); flow.step(n * dt, dt); view.step(n * dt, dt); }
      camera.position.set(9, 4, 6); camera.lookAt(-4, 0, -2); camera.updateMatrixWorld();
      const target = new THREE.WebGLRenderTarget(320, 200), shot = () => {
        view.draw({ t: 5, blend: 1, camera });
        renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, camera);
        const px = new Uint8Array(320 * 200 * 4); renderer.readRenderTargetPixels(target, 0, 0, 320, 200, px); renderer.setRenderTarget(null);
        return px;
      };
      const full = shot(), differ = (a, b) => a.reduce((n, v, k) => n + (Math.abs(v - b[k]) > 8), 0);
      out.still = differ(full, shot());
      for (const effect of ["foam", "ribbons", "caustics", "glints"]) { view.setEffect(effect, false); out[effect] = differ(full, shot()); view.setEffect(effect, true); out.still += differ(full, shot()); }
      const says = (f) => { try { f(); return "nothing"; } catch (e) { return e.message; } };
      out.name = says(() => view.setEffect("rain", true));
      out.bed = says(() => makeWaterView(stage, makeSwellSea({ ground: coast }), { biome: biome("beach") }));
      out.picture = says(() => makeWaterView(stage, flow, { biome: biome("beach"), picture: { waves: true } }));
      out.cells = says(() => makeFlowPicture(gpu, flow, { cells: 100 }));
      return out;
    });
    t.diagnostic(JSON.stringify(seen));
    assert.equal(seen.still, 0);
    for (const effect of ["foam", "ribbons", "caustics", "glints"]) assert.ok(seen[effect] > 100, `${effect} changed ${seen[effect]}`);
    assert.match(seen.name, /foam, ribbons, caustics, glints, not rain/);
    assert.match(seen.bed, /needs a bed/);
    assert.match(seen.picture, /makeFlowPicture/);
    assert.match(seen.cells, /256 or 512/);
    assert.deepEqual(p.problems, []);
  });

  test("seen from near, the shore does not flash more than twice in a second, and less with reduced motion", async (t) => {
    for (const calm of [false, true]) {
      const p = await browser.open({ width: 640, height: 400, calm });               // half the size, so squares and areas are too
      t.after(() => p.close());
      const origin = await p.run(() => location.origin);
      await p.call("Page.navigate", { url: `${origin}/examples/shore-water/index.html` });
      for (let i = 0; i < 120 && !(await p.run(() => window.world?.t > 0)); i++) await sleep(250);
      const seen = await p.run(async () => {
        const { filmFlashes } = await import("/engine/test/flashes.mjs"), { camera, controls, renderer, scene, gl } = stage;
        stage.frame(null);
        while (world.t < 4) world.advance(1 / 60);
        const film = (from, to) => {
          camera.position.set(...from); controls.target.set(...to); controls.update();
          return filmFlashes(gl, (dt) => { world.advance(dt); world.draw({ camera }); renderer.render(scene, camera); }, { seconds: 2.5, block: 8, notice: 256 });
        };
        return [film([-3, 2, 3], [-3.5, 0, -1]), film([2, 1.7, 4], [-3, 0, 0])];
      });
      t.diagnostic(`${calm ? "calm" : "usual"} ${JSON.stringify(seen)}`);
      for (const { rate, red } of seen) assert.ok(rate <= (calm ? 1 : 2) && red === 0, JSON.stringify(seen));
      assert.deepEqual(p.problems, []);
    }
  });

  test("the page: a tide over a mound, by keyboard, on a phone and with reduced motion, with a clean console", async (t) => {
    for (const [width, calm] of [[1280, false], [375, true]]) {
      const p = await browser.open({ width, height: 760, calm });
      t.after(() => p.close());
      const origin = await p.run(() => location.origin);
      await p.call("Page.navigate", { url: `${origin}/examples/shore-water/index.html` });
      const until = async (f) => { for (let i = 0; i < 120; i++) { await sleep(250); if (await p.run(f)) return; } };   // a machine with no card is slow
      await until(() => window.world?.t > 1);
      const seen = await p.run(async (steps) => {
        const out = { runs: world.t > 0.5, picture: Boolean(picture), wide: document.documentElement.scrollWidth <= innerWidth, ribbons: stage.scene.getObjectByName("ribbons").visible };
        let wet = 0, dry = 0;
        for (const part of ["view", "flow picture"]) world.set(part, false);      // the tide is the flow's own; this is quicker
        for (let i = 0; i < steps; i++) { world.advance(1 / 15); if (flow.isWet(-2.5, 0.5)) wet++; else dry++; if (i % 20 === 0) await new Promise((r) => setTimeout(r)); }
        for (const part of ["view", "flow picture"]) world.set(part, true);
        const l = flow.ledger();
        out.wet = wet / steps; out.dry = dry / steps; out.lost = Math.abs(l.now - (l.start + l.tideIn - l.tideOut + l.added - l.removed)) / l.now;
        out.from = stage.camera.position.toArray();
        return out;
      }, calm ? 1200 : 750);
      t.diagnostic(`${width} ${JSON.stringify(seen)}`);
      assert.ok(seen.runs && seen.picture && seen.wide);
      assert.equal(seen.ribbons, !calm);
      assert.ok(seen.wet > 0.15 && seen.dry > 0.15, "the tide should cover the mound and leave it");
      assert.ok(seen.lost < 1e-12);
      await p.press("Tab");
      await p.down("w", "KeyW"); await sleep(1500); await p.up("w", "KeyW");
      const to = await p.run(() => stage.camera.position.toArray());
      assert.ok(Math.hypot(...to.map((v, i) => v - seen.from[i])) > 0.3, "the keys should move the view");
      assert.deepEqual(p.problems, []);
    }
  });
});
