// What owl/components/terrain.md says of the picture of the ground, in a real Chrome. The places and slopes checked
// are read back from the shader that draws the surface, not from what was sent to it.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser, sleep } from "./browser.mjs";

let browser;
describe("the ground, drawn", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  async function withGround(t) {
    const p = await browser.open({ width: 320, height: 200 });
    t.after(() => p.close());
    await p.run(async () => {
      window.THREE = await import("three");
      for (const m of ["stage", "terrain", "terrain-draw", "ground-edit", "biomes", "world"]) Object.assign(window, await import(`/engine/${m}.mjs`));
      window.stage = createStage(document.querySelector("canvas"));
      stage.camera.position.set(-560, 330, 760); stage.controls.target.set(0, 40, 0); stage.controls.update();
      window.make = (ground, options = {}) => makeTerrainView(stage, ground, { biome: biome("beach"), ...options });
      window.steps = (view, n) => { for (let i = 0; i < n; i++) view.step(i / 60, 1 / 60); };
      window.finish = (view) => { for (let i = 0; i < 460; i++) view.step(i / 60, 1 / 60); };

      /** What the surface's own shader says, at across x across places spread evenly over its mesh squares: [x, y, z, 0] or its normal. */
      window.drawn = (view, across, what = "tsAt") => {
        view.draw({});
        const surface = stage.scene.getObjectByName("terrain").children[0], own = surface.material, spy = own.clone();
        spy.side = THREE.DoubleSide;
        spy.customProgramCacheKey = () => `spy ${what}`;
        spy.onBeforeCompile = (sh, r) => {
          own.onBeforeCompile(sh, r);
          sh.vertexShader = sh.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
            gl_Position = vec4(((tsTile * 16.0 + position.xz / tsParts) / (tsSide - 1.0) * (across - 1.0) + 0.5) / across * 2.0 - 1.0, 0.0, 1.0);`).replace("void main", "uniform float across;\nvoid main");
          sh.uniforms.across = { value: across };
          sh.fragmentShader = sh.fragmentShader.replace(/}\s*$/, `gl_FragColor = vec4(${what}, 0.0); }`);
        };
        const target = new THREE.WebGLRenderTarget(across, across, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
        const scene = new THREE.Scene(), copy = new THREE.Mesh(surface.geometry, spy), out = new Float32Array(across * across * 4);
        copy.frustumCulled = false;
        scene.add(copy, new THREE.DirectionalLight());
        stage.renderer.setRenderTarget(target);
        stage.renderer.setClearColor(0, 1); stage.renderer.clear();
        stage.renderer.render(scene, stage.camera);
        stage.renderer.readRenderTargetPixels(target, 0, 0, across, across, out);
        stage.renderer.setRenderTarget(null);
        target.dispose(); spy.dispose();
        return out;
      };
      /** The furthest the drawn ground is from the true ground, in metres, and its slope from the true slope. */
      window.misses = (view, ground, across = view.side) => {
        const at = drawn(view, across), up = drawn(view, across, "tsUp");
        let worst = 0, slope = 0, sum = 0, n = 0;
        for (let k = 0; k < at.length; k += 4) {
          if (at[k] === 0 && at[k + 1] === 0 && at[k + 2] === 0) continue;
          const [x, y, z] = at.subarray(k, k + 3), d = Math.abs(y - ground.height(x, z));
          worst = Math.max(worst, d); sum += d; n++;
          slope = Math.max(slope, Math.abs(-up[k] / up[k + 1] - ground.gradX(x, z)), Math.abs(-up[k + 2] / up[k + 1] - ground.gradZ(x, z)));
        }
        return { worst, slope, mean: sum / n, share: n / (across * across) };
      };
      window.photo = (view) => {
        view?.draw({ t: 1, camera: stage.camera });
        stage.renderer.render(stage.scene, stage.camera);
        const { width, height } = stage.renderer.domElement, out = new Uint8Array(width * height * 4);
        stage.gl.readPixels(0, 0, width, height, stage.gl.RGBA, stage.gl.UNSIGNED_BYTE, out);
        return out;
      };
      /** Step until the mesh is this fine, or say that it never gets there. */
      window.refine = (view, side, step = () => view.step(0, 1 / 60)) => {
        for (let i = 0; view.side < side; i++) { if (i === 2000) throw new Error(`the mesh stays at ${view.side} a side, not ${side}`); step(i); }
      };
      window.differ = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
    });
    return p;
  }

  test("drawn ground is the true ground within 1 cm at every mesh point, on every rung, craters made and undone", async (t) => {
    const p = await withGround(t);
    const seen = await p.run(() => {
      const ground = makeIsland({ seed: 31337, craters: [{ x: 10, z: 20, radius: 30, depth: 9 }] }), view = make(ground), out = [];
      const say = (what) => out.push({ what, side: view.side, ...misses(view, ground) });
      say("at once");
      for (const side of [129, 257, 385]) { refine(view, side); say("refined"); }
      const before = [drawn(view, 385), drawn(view, 385, "tsUp")];
      const ids = [ground.addCrater(-40, 60, 16, 5.5), ground.addCrater(300, -200, 34, 12)];
      view.step(0, 1 / 60); say("cratered, one step later");
      const there = differ(before[0], drawn(view, 385));
      ids.forEach((id) => ground.removeCrater(id));
      view.step(0, 1 / 60); say("undone, one step later");
      const undone = [differ(before[0], drawn(view, 385)), differ(before[1], drawn(view, 385, "tsUp"))];
      return { out, there, undone };
    });
    assert.deepEqual(seen.out.map((s) => s.side), [65, 129, 257, 385, 385, 385]);
    for (const s of seen.out) {
      assert.ok(s.share > 0.95, `only ${s.share} of the points were seen`);
      assert.ok(s.worst < 0.01, `${s.what}, ${s.side} a side: off by ${s.worst} m`);
      assert.ok(s.slope < 0.02, `${s.what}, ${s.side} a side: slope off by ${s.slope}`);
    }
    assert.ok(seen.there > 0);
    assert.deepEqual(seen.undone, [0, 0], "heights and slopes are as they were");
    assert.deepEqual(p.problems, []);
  });

  test("a crater made while a finer mesh is worked out is there in the step that mesh takes over", async (t) => {
    const p = await withGround(t);
    const seen = await p.run(() => [[1, -300], [4, -250]].map(([craters, z]) => {
      const ground = makeIsland({ seed: 31337 }), view = make(ground), out = [];
      refine(view, 257);
      steps(view, 100);
      for (let i = 0; i < craters; i++) ground.addCrater((i - craters / 2) * 90, z - i * 20, 34, 15);
      refine(view, 385);
      for (let i = 0; i < 3; i++) { out.push(misses(view, ground).worst); view.step(0, 1 / 60); }
      view.dispose();
      return out;
    }));
    for (const worst of seen.flat()) assert.ok(worst < 0.01, `off by ${seen.map((s) => s.join(", ")).join("; ")} m`);
  });

  test("a finer mesh takes over only when it holds every change, however many there were", async (t) => {
    const p = await withGround(t);
    const seen = await p.run(() => {
      const out = {};
      const swap = (name, ground, view, side, change) => {
        refine(view, side, (i) => { change(i); view.step(0, 1 / 60); });
        out[name] = misses(view, ground).worst;
        view.dispose();
      };
      const island = makeIsland({ seed: 31337 }), view = make(island);
      refine(view, 257);
      steps(view, 110);
      const at = [[-420, -300], [400, -280], [-100, -200], [200, -220], [-300, -100], [300, 60]];
      swap("six craters", island, view, 385, (i) => { if (i % 6 === 0 && i / 6 < at.length) island.addCrater(...at[i / 6], 34, 15.3); });
      const sand = makeEditableGround({ size: 12, cells: 200 });
      swap("two diggers", sand, make(sand), 257, (i) => sand.dig(i % 2 ? 5 : -5, -4 + (i * 0.05) % 8, 0.8, 0.05));
      return out;
    });
    for (const worst of Object.values(seen)) assert.ok(worst < 0.01, JSON.stringify(seen));
  });

  test("ground cratered or dug in every step still gets its finest mesh, and each mesh is true when it takes over", async (t) => {
    const p = await withGround(t);
    const seen = await p.run(() => {
      const out = {};
      const run = (name, ground, change) => {
        const view = make(ground), at = out[name] = {};
        for (let i = 0; view.side < 385; i++) {
          if (i > 3000) throw new Error(name + " stays at " + view.side);
          const was = view.side;
          change(i); view.step(0, 1 / 60);
          if (view.side !== was) at[view.side] = { step: i, worst: misses(view, ground).worst };
        }
        view.dispose();
      };
      const island = makeIsland({ seed: 31337 }), ids = [];
      run("a crater a step", island, (i) => { ids.push(island.addCrater((i * 379) % 1600 - 800, (i * 233) % 1400 - 700, 34, 15.3)); if (ids.length > 8) island.removeCrater(ids.shift()); });
      const sand = makeEditableGround({ size: 12, cells: 300 });
      run("digging", sand, (i) => { sand.dig(i % 2 ? 5 : -5, (i * 0.37) % 10 - 5, 0.8, 0.05); sand.pile(i % 2 ? -5 : 5, (i * 0.61) % 10 - 5, 0.8, 0.05); });
      return out;
    });
    for (const at of Object.values(seen)) for (const { worst } of Object.values(at)) assert.ok(worst < 0.01, JSON.stringify(seen));
  });

  test("a step stays short whatever changes: ground that changes all over in every step keeps its mesh until it rests", async (t) => {
    const p = await withGround(t);
    const seen = await p.run(() => {
      const out = {};
      const run = (name, from, change) => {
        const island = makeIsland({ seed: 31337 });
        let asked = 0, most = 0;
        const ground = Object.create(island, { height: { value: (x, z) => { asked++; return island.height(x, z); } } });
        const view = make(ground);
        view.setEffect("plants", false);                      // they ask for heights of their own
        const step = () => { asked = 0; view.step(0, 1 / 60); most = Math.max(most, asked); };
        refine(view, from, step);
        for (let i = 0; i < 300; i++) { change(island, i); step(); }
        const then = { side: view.side, worst: misses(view, island).worst };
        for (let i = 0; i < 500; i++) step();
        out[name] = { from, most, then, rested: { side: view.side, worst: misses(view, island).worst } };
        view.dispose();
      };
      let id;
      const all = (island, i) => { if (i % 2) island.removeCrater(id); else id = island.addCrater(0, 0, 1500, 80); };
      for (const from of [65, 129]) run(`all of it, from ${from}`, from, all);
      run("many edits a step", 65, (island) => { for (let i = 0; i < 20; i++) island.removeCrater(island.addCrater(i * 60 - 600, 0, 10, 3)); });
      run("33 craters at once", 257, (island, i) => { if (i === 200) for (let c = 0; c < 33; c++) island.addCrater(c * 40 - 640, (c * 233) % 900 - 450, 20, 6); });
      return out;
    });
    for (const [name, { from, most, then, rested }] of Object.entries(seen)) {
      const what = `${name}: ${JSON.stringify(seen[name])}`;
      assert.ok(most <= 65 * 65 + 2 * 385, what);              // the count, each mesh to a whole row
      if (name !== "33 craters at once") assert.equal(then.side, from, what);
      if (from === 65) assert.ok(then.worst < 0.01, what);
      assert.equal(rested.side, 385, what);
      assert.ok(rested.worst < 0.01, what);
    }
  });

  test("a change in the ground reaches the surface between the points too: as if drawn afresh", async (t) => {
    const p = await withGround(t);
    const [places, slopes] = await p.run(() => {
      const ground = makeIsland({ seed: 31337 }), view = make(ground);
      finish(view);
      ground.addCrater(-40, 60, 16, 5.5); view.step(0, 1 / 60);
      const now = [drawn(view, 769), drawn(view, 769, "tsUp")];
      view.dispose();
      const afresh = make(ground); finish(afresh);
      return [differ(now[0], drawn(afresh, 769)), differ(now[1], drawn(afresh, 769, "tsUp"))];
    });
    assert.deepEqual([places, slopes], [0, 0]);
  });

  test("between the mesh points the surface is curved, and nearer the true ground than flat faces are", async (t) => {
    const p = await withGround(t);
    const { curved, straight, corner } = await p.run(() => {
      const ground = makeIsland({ seed: 5 }), view = make(ground);
      finish(view);
      const curved = misses(view, ground, 769);
      view.setEffect("smooth", false);
      const straight = misses(view, ground, 769), corner = misses(view, ground);
      return { curved, straight, corner };
    });
    assert.ok(curved.mean < straight.mean / 2, `${curved.mean} and ${straight.mean}`);
    assert.ok(corner.worst < 0.01, `flat faces still meet the mesh points: ${corner.worst}`);
  });

  test("finer mesh comes by a count of points a step, so any two machines build it in the same order", async (t) => {
    const p = await withGround(t);
    const { a, b } = await p.run(async () => {
      const run = async (slow) => {
        const island = makeIsland({ seed: 9 }), asked = [];
        let n = 0, sum = 0;
        const ground = { ...island, height: (x, z) => { n++; sum = (sum * 31 + x * 7 + z) % 1e9; return island.height(x, z); } };
        Object.defineProperty(ground, "version", { get: () => island.version });
        const view = make(ground), sides = [view.side];
        view.setEffect("plants", false);
        n = 0;
        for (let i = 0; i < 320; i++) {
          if (slow && i % 40 === 0) await new Promise((done) => { setTimeout(done, 30); });
          view.step(i / 60, 1 / 60);
          asked.push([n, sum]); n = 0;
          if (view.side !== sides.at(-1)) sides.push(view.side);
        }
        view.dispose();
        return { asked, sides };
      };
      return { a: await run(false), b: await run(true) };
    });
    assert.deepEqual(a, b);
    assert.deepEqual(a.sides, [65, 129, 257, 385]);
    assert.ok(Math.max(...a.asked.map(([n]) => n)) <= 770 + 385, "no step does much more than another");
    assert.equal(a.asked.at(-1)[0], 0, "and then it is done");
  });

  test("each effect changes the picture and gives it back; the six biomes differ; a wrong name is named", async (t) => {
    const p = await withGround(t);
    const { by, again, biomes, wrong, count, none } = await p.run(() => {
      const ground = makeIsland({ seed: 31337 }), by = {}, again = {}, view = make(ground, { water: { surface: () => 0, isWet: (x, z) => ground.height(x, z) < 0 } });
      finish(view);
      const all = photo(view), count = view.plants;
      for (const e of ["refine", "smooth", "shadows", "material", "plants"]) {
        view.setEffect(e, false); by[e] = differ(all, photo(view));
        view.setEffect(e, true); finish(view); again[e] = differ(all, photo(view));
      }
      let wrong; try { view.setEffect("sparkle", true); } catch (e) { wrong = e.message; }
      view.dispose();
      const shots = BIOME_NAMES.map((n) => { const v = make(ground, { biome: biome(n) }); finish(v); const s = photo(v); v.dispose(); return s; });
      const biomes = shots.flatMap((s, i) => shots.slice(i + 1).map((o) => differ(s, o)));
      let none; try { make(ground, { biome: "beach" }); } catch (e) { none = e.message; }
      return { by, again, biomes, wrong, count, none };
    });
    for (const [e, d] of Object.entries(by)) assert.ok(d > 0.02, `${e} changes nothing: ${d}`);
    for (const [e, d] of Object.entries(again)) assert.ok(d < 1e-3, `${e} does not come back: ${d}`);
    assert.ok(Math.min(...biomes) > 3, `two biomes look the same: ${biomes}`);
    assert.ok(count.trees > 100 && count.boulders > 50, JSON.stringify(count));
    assert.match(wrong, /no effect called sparkle/);
    assert.match(none, /needs a biome/);
    assert.deepEqual(p.problems, []);
  });

  test("the sun, the clouds and the water it is handed show; without them it is dry, under a fixed sun", async (t) => {
    const p = await withGround(t);
    const { sun, night, cloud, sea, same } = await p.run(() => {
      const ground = makeIsland({ seed: 31337 }), look = (options) => { const v = make(ground, options); steps(v, 20); const s = photo(v); v.dispose(); return s; };
      const plain = look({}), low = [-0.9, 0.15, -0.4].map((v) => v / Math.hypot(0.9, 0.15, 0.4)), into = (v) => (t, out) => { v.forEach((x, i) => { out[i] = x; }); return out; };
      const light = stage.sunLight.position.clone(), under = (v) => { stage.sunLight.position.set(...v).multiplyScalar(100); const s = look({ sun: into(v) }), all = (() => { const w = make(ground, { sun: into(v) }); w.setEffect("shadows", false); steps(w, 20); const q = photo(w); w.dispose(); return q; })(); return [s, all]; };
      const [lit, bare] = under(low), [dark, darkBare] = under([0.6, -0.7, 0.38]);
      stage.sunLight.position.copy(light);
      return {
        sun: differ(lit, bare), night: dark.every(Number.isFinite) && differ(dark, darkBare),
        cloud: differ(plain, look({ shade: () => 1 })), sea: differ(plain, look({ water: { surface: () => 0, isWet: (x, z) => ground.height(x, z) < 0 } })),
        same: differ(plain, look({ shade: () => 0, water: { surface: ground.height, isWet: () => false }, sun: into(DAYLIGHT) })),
      };
    });
    assert.ok(sun > 1, `a low sun throws no shadow: ${sun}`);
    assert.ok(Number.isFinite(night), "night");
    assert.ok(cloud > 1 && sea > 1, `${cloud} ${sea}`);
    assert.ok(same < 0.01, `a clear dry day is the same as none being given: ${same}`);
    assert.deepEqual(p.problems, []);
  });

  test("the light under water moves, and holds still for a person who asked for reduced motion", async (t) => {
    const p = await withGround(t), moves = () => p.run(() => {
      const ground = makeIsland({ seed: 31337 }), view = make(ground, { water: { surface: () => 0, isWet: (x, z) => ground.height(x, z) < 0 } });
      const at = (t) => { view.draw({ t, camera: stage.camera }); return photo(null); }, d = differ(at(1), at(3));
      view.dispose();
      return d;
    });
    assert.ok(await moves() > 0);
    await p.call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    assert.equal(await moves(), 0);
  });

  test("the bed under water does not glint in a high sun, and wet ground above it does", async (t) => {
    const p = await withGround(t);
    const [bed, damp] = await p.run(() => {
      stage.sunLight.position.set(0, 1000, 0); stage.sunLight.intensity = 3; stage.scene.background = null;
      stage.camera.position.set(0, 300, 1); stage.controls.target.set(0, 0, 0); stage.controls.update();
      // rippled like the island's bed, so that some of it always faces halfway to the sun; the water over it, or just below it
      return [-20, 0.05].map((level) => {
        const ground = { version: 0, height: (x, z) => level + 2 * Math.sin(x / 15) * Math.sin(z / 15) * (level < 0), gradX: (x, z) => 2 / 15 * Math.cos(x / 15) * Math.sin(z / 15) * (level < 0), gradZ: (x, z) => 2 / 15 * Math.sin(x / 15) * Math.cos(z / 15) * (level < 0) };
        const view = make(ground, { sun: (t, out) => { out[0] = out[2] = 0; out[1] = 1; return out; }, water: { surface: () => 0, isWet: () => true } });
        const at = photo(view);
        view.dispose();
        let white = 0;
        for (let k = 0; k < at.length; k += 4) white = Math.max(white, Math.min(at[k], at[k + 1], at[k + 2]));
        return white;
      });
    });
    assert.ok(bed < 60, `the bed's brightest place is ${bed} of 255 in every colour`);
    assert.ok(damp > 185, `damp ground's brightest place is ${damp}`);
  });

  test("jungle is a forest, and nothing grows where leaves would be red", async (t) => {
    const p = await withGround(t);
    const stands = await p.run(() => Object.fromEntries(["beach", "jungle", "martian"].map((n) => { const v = make(makeIsland({ seed: 31337 }), { biome: biome(n) }); finish(v); const { plants } = v; v.dispose(); return [n, plants]; })));
    assert.ok(stands.jungle.trees > 5 * stands.beach.trees, JSON.stringify(stands));
    assert.equal(stands.martian.trees, 0);
    assert.ok(stands.martian.boulders > stands.beach.boulders, JSON.stringify(stands));
  });

  test("a crater takes the trees that stood in it, and undoing it brings them back", async (t) => {
    const p = await withGround(t);
    const [all, fewer, back] = await p.run(() => {
      const ground = makeIsland({ seed: 31337 }), view = make(ground), out = [];
      finish(view); out.push(view.plants.trees);
      const id = ground.addCrater(0, 0, 200, 30); view.step(0, 1 / 60); out.push(view.plants.trees);
      ground.removeCrater(id); view.step(0, 1 / 60); out.push(view.plants.trees);
      return out;
    });
    assert.ok(fewer < all, `${all}, then ${fewer}`);
    assert.equal(back, all);
  });

  test("off, it holds no card memory; on again, it is as it was; hidden, it is not drawn", async (t) => {
    const p = await withGround(t);
    const { bare, on, off, again, hidden, gone, same, error } = await p.run(() => {
      const memory = () => { const { geometries, textures } = stage.renderer.info.memory; return { geometries, textures }; };
      const empty = photo(null), bare = memory(), ground = makeIsland({ seed: 3 }), w = createWorld({ ground });
      const view = w.add("ground", make(ground));
      const live = () => { w.draw({ camera: stage.camera }); stage.renderer.render(stage.scene, stage.camera); return photo(null); };
      for (let i = 0; i < 330; i++) w.advance(1 / 60);
      const picture = live(), on = memory();
      w.set("ground", false); const offPicture = live(), off = memory();
      ground.removeCrater(ground.addCrater(0, 0, 9, 3));
      w.set("ground", true); w.advance(1 / 60); const again = differ(picture, live());
      w.setDrawn("ground", false); const hidden = differ(empty, live());
      w.setDrawn("ground", true); live();
      w.dispose(); const last = differ(empty, live());
      return { bare, on, off, again, hidden, gone: [memory(), last], same: differ(empty, offPicture), error: stage.gl.getError() };
    });
    assert.ok(on.textures > bare.textures && on.geometries > bare.geometries);
    assert.deepEqual(off, bare);
    assert.deepEqual(gone, [bare, 0]);
    assert.equal(same, 0); assert.equal(hidden, 0); assert.ok(again < 1e-3, `${again}`);
    assert.equal(error, 0);
    assert.deepEqual(p.problems, []);
  });

  test("ground that is dug while it runs is drawn as it is dug", async (t) => {
    const p = await withGround(t);
    const { side, first, dug, slid, plants } = await p.run(() => {
      const ground = makeEditableGround({ size: 12, cells: 96 }), view = make(ground);
      finish(view);
      const first = misses(view, ground);
      ground.dig(1, 1, 1.5, 1); ground.pile(-2, 0, 1, 1.5); view.step(0, 1 / 60);
      const dug = misses(view, ground);
      for (let i = 0; i < 120; i++) { ground.slump(1 / 60, 0.6); view.step(0, 1 / 60); }
      steps(view, 20);                                      // a change to all of it takes a few steps to take up
      return { side: view.side, first, dug, slid: misses(view, ground), plants: view.plants };
    });
    assert.equal(side, 129);
    for (const m of [first, dug, slid]) assert.ok(m.worst < 0.01, `off by ${m.worst} m`);
    assert.deepEqual(plants, { trees: 0, boulders: 0 });
    assert.deepEqual(p.problems, []);
  });

  test("the island page: craters come, the keys fly, and only a settings button, at desktop and phone width", async (t) => {
    for (const options of [{ width: 1280, height: 800 }, { width: 375, height: 700, calm: true }]) {
      const p = await browser.open(options);
      t.after(() => p.close());
      const from = await p.run(() => location.origin);
      await p.call("Page.navigate", { url: `${from}/examples/island-terrain/index.html` });
      const until = async (f, what) => { for (let i = 0; i < 600; i++) { if (await p.run(f).catch(() => false)) return; await sleep(100); } assert.fail(`${what} never came; ${p.problems}`); };
      await until(() => window.view, "the island");
      // craters come by the world's time, which a machine with no card is slow to reach, so it is moved on from here
      const [first, then] = await p.run(() => { const first = ground.craters().length; while (world.t < 3.1) world.advance(1 / 12); return [first, ground.craters().length]; });
      if (options.calm) assert.ok(first > 0 && then === first, "with reduced motion they are there from the start, and none comes");
      else assert.ok(then > 0, "a crater comes within 3.1 s");
      const shows = await p.run(() => ({ text: document.body.innerText.trim(), wide: document.documentElement.scrollWidth <= innerWidth, buttons: [...document.querySelectorAll("button")].filter((b) => b.checkVisibility()).length }));
      assert.match(shows.text, /^\S*\s*Settings$/);
      assert.deepEqual([shows.wide, shows.buttons], [true, 1]);
      const place = await p.run(() => stage.camera.position.toArray());
      await p.run((from) => { window.from = from; }, place);
      await p.down("w", "KeyW"); await until(() => stage.camera.position.toArray().some((v, i) => Math.abs(v - from[i]) > 0.01), "flight"); await p.up("w", "KeyW");
      await p.press("Tab"); await p.press("Enter");
      assert.equal(await p.run(() => document.activeElement.closest("label").textContent), "finer mesh");
      await p.press(" ", "Space");
      assert.equal(await p.run(() => view.side), 65, "the switch works by keyboard");
      assert.deepEqual(p.problems, []);
    }
  });
});
