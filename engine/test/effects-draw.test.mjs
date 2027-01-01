// The effects as they are drawn, in Chrome: what flashes, what goes where, and what it costs.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { noChrome, openBrowser } from "./browser.mjs";

const NAMES = ["blast", "burst", "mushroom", "beam", "shake", "steam", "smoke", "trail", "showPieces", "dressCrater", "glow", "rotor"];
let browser;
describe("effects, drawn", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  /** A page with a plain, a wind and makeEffects, stepped by hand: go(seconds) runs, show() draws, shot() reads. */
  async function page(t, { calm = false, width = 480, height = 300, put = [], camera = [0, 14, 60], target = [0, 10, 0] } = {}) {
    const p = await browser.open({ width, height });
    t.after(() => p.close());
    await p.run(async ({ calm, put, camera, target }) => {
      const THREE = await import("three"), { createStage } = await import("/engine/stage.mjs"), { createWorld } = await import("/engine/world.mjs"), { filmFlashes } = await import("/engine/test/flashes.mjs");
      // with put, the part as it would be with those lines changed
      let at = "/engine/effects-draw.mjs";
      if (put.length) {
        let text = await (await fetch(at)).text();
        for (const [was, now] of put) { if (!text.includes(was)) throw new Error(`there is no ${was} to change`); text = text.replaceAll(was, now); }
        at = URL.createObjectURL(new Blob([text.replaceAll('"./', `"${location.origin}/engine/`)], { type: "text/javascript" }));
      }
      const { makeEffects } = await import(at), stage = createStage(document.querySelector("canvas"));
      const ground = { height: () => 0, gradX: () => 0, gradZ: () => 0, version: 0 }, air = { phase: "air", wind: (x, y, z, t, out) => { out[0] = 4; out[1] = 0; out[2] = 1; return out; }, step() {}, setOn() {}, dispose() {} };
      const world = createWorld({ seed: 5, ground }), wind = world.add("air", air).wind;
      const effects = world.add("effects", (random) => makeEffects(stage, { wind, ground, random, calm }), { visual: true });
      const plain = new THREE.Mesh(new THREE.PlaneGeometry(4000, 4000).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x8a8060 }));
      stage.scene.add(plain);
      stage.camera.position.set(...camera); stage.controls.target.set(...target); stage.controls.update(); stage.camera.updateMatrixWorld();
      const show = () => { world.draw({ camera: stage.camera }); stage.renderer.render(stage.scene, stage.camera); };
      const { gl } = stage, shot = () => { show(); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, rgba = new Uint8Array(4 * w * h); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba); return rgba; };
      const go = (seconds) => { for (let i = 0; i < Math.round(60 * seconds); i++) world.advance(1 / 60); };
      const film = (each, seconds, more) => filmFlashes(gl, () => { each?.(world.t); world.advance(1 / 60); show(); }, { seconds, ...more });
      show();
      Object.assign(window, { THREE, stage, world, ground, effects, show, shot, go, film, differ: (a, b) => a.reduce((n, v, k) => n + (Math.abs(v - b[k]) > 6), 0) });
    }, { calm, put, camera, target });
    return p;
  }

  // A machine with no card takes over a second for a picture of the storm, so there it is filmed at a quarter of its size,
  // and the squares and the area that count are smaller to match. SMALL_STORM=1 does the same anywhere.
  async function storm(p) {
    const card = await p.run(() => { const info = stage.gl.getExtension("WEBGL_debug_renderer_info"); return info ? stage.gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : ""; });
    const small = /swiftshader|llvmpipe/i.test(card) || Boolean(process.env.SMALL_STORM);
    if (small) await p.run(() => { stage.renderer.setPixelRatio(0.25); });
    return p.run(rage, small ? { seconds: 5, block: 4, notice: 64 } : { seconds: 8 });
  }
  /** Everything at once and again and again, all in one place: a blast every quarter of a second, a burst and a beam as often. */
  const rage = ({ seconds, ...counts }) => {
    const velocity = [0, 0, 140], fly = [0, 8, 0], ball = new THREE.Object3D(), blades = new THREE.Mesh(new THREE.BoxGeometry(18, 1.6, 0.3), new THREE.MeshStandardMaterial({ color: 0xffffff }));
    blades.position.set(-22, 14, 0); stage.scene.add(blades);
    effects.rotor(blades, [-22, 14, 0], 9); effects.steam([18, 0, 0], 8); effects.smoke([-10, 0, 8], 2, 100); effects.trail(fly, 3); effects.glow(ball, velocity);
    let next = 0, k = 0;
    return film((t) => {
      fly[0] = 20 * Math.sin(t); fly[1] = 10 + 4 * Math.cos(1.7 * t); ball.position.set(...fly);
      if (t < next) return;
      next += 0.25; k++;
      effects.blast([0, 2, 0], 9); effects.burst([4, 9, 0], 6); effects.beam([-30, 1, 10], [30, 12, -5], 0.16); effects.shake([0, 0, 0], 2);
      if (k % 8 === 1) { effects.mushroom([0, 0, -40], 60); effects.dressCrater(2 * k % 30 - 15, 5, 8, 3); }
    }, seconds, counts);
  };

  for (const [what, options] of Object.entries({ "from 60 m": {}, "from close by": { camera: [0, 5, 22], target: [0, 6, 0] }, "for less motion": { calm: true } })) {
    const most = options.calm ? 1 : 2;
    test(`a storm of every effect at once flashes at most ${most === 1 ? "once" : "twice"} a second, ${what}`, async (t) => {
      const p = await page(t, options), seen = await storm(p);
      console.log(what, JSON.stringify(seen));
      assert.ok(seen.frames >= 300);
      assert.ok(seen.rate <= most && seen.red <= most, `${seen.rate} flashes a second, ${seen.red} of red`);
      assert.ok(seen.whole < 0.15, `the whole picture changes by ${seen.whole}`);
      assert.deepEqual(p.problems, []);
    });
  }
  test("the same storm with every fire as bright as the first does flash, so the test above would tell", async (t) => {
    const seen = await storm(await page(t, { put: [["GAP = 1,", "GAP = 0,"], ["s.blast_light(", "abrupt("], ["const EMBERS", "const abrupt = (age) => (age < 0.1 ? 1 : 0);\nconst EMBERS"]] }));
    console.log(JSON.stringify(seen));
    assert.ok(seen.rate > 2, `${seen.rate} flashes a second`);
  });

  const START = {
    blast: () => effects.blast([0, 4, 0], 9), burst: () => effects.burst([0, 9, 0], 9), mushroom: () => effects.mushroom([0, 0, -20], 50),
    beam: () => effects.beam([-20, 4, 0], [20, 14, 0], 2), steam: () => effects.steam([0, 0, 0], 9), smoke: () => effects.smoke([0, 0, 0], 2, 60),
    trail: () => { window.fly = [-18, 9, 0]; effects.trail(fly, 5); }, dressCrater: () => effects.dressCrater(0, 20, 9, 3),
    showPieces: () => effects.showPieces({ count: 3, position: [-9, 5, 0, 0, 9, 0, 9, 5, 0], velocity: new Float64Array(9), landed: new Uint8Array(3), size: [4, 4, 4] }),
    glow: () => { const o = new THREE.Object3D(); o.position.set(0, 9, 20); stage.scene.add(o); effects.glow(o, [0, 0, 320]); },
    rotor: () => { const o = new THREE.Mesh(new THREE.BoxGeometry(24, 2, 1), new THREE.MeshStandardMaterial()); o.position.set(0, 12, 0); stage.scene.add(o); effects.rotor(o, [0, 12, 0], 12); },
  };
  test("each effect is seen, and switching it off takes only it away; an unknown name is refused", async (t) => {
    const p = await page(t);
    for (const name of NAMES.filter((n) => n !== "shake")) {
      const seen = await p.run(async (name, start) => {
        const bare = shot();
        (0, eval)(`(${start})`)();
        for (let i = 0; i < 45; i++) { if (window.fly) fly[0] += 0.7; go(1 / 60); }
        const there = shot();
        effects.setEffect(name, false);
        const off = shot(), again = name === "rotor" ? (go(0.5), shot()) : null;     // a rotor that is off stands still
        effects.setEffect(name, true);
        for (const o of [...stage.scene.children]) if (o.isMesh && o.geometry.type === "BoxGeometry") stage.scene.remove(o);
        go(30);
        return { there: differ(bare, there), off: again ? differ(off, again) : differ(bare, off) };
      }, name, String(START[name]));
      assert.ok(seen.there > 150, `${name} changes ${seen.there} bytes of the picture`);
      assert.ok(seen.off < 40, `${name}, switched off, leaves ${seen.off}`);
      // what lasts would be in the next one's way
      await p.run(() => { window.fly = null; for (const n of ["steam", "smoke", "trail", "dressCrater", "showPieces", "glow", "rotor"]) effects.setEffect(n, false); });
      await p.run((next) => { if (next) effects.setEffect(next, true); }, NAMES.filter((n) => n !== "shake")[NAMES.filter((n) => n !== "shake").indexOf(name) + 1]);
    }
    assert.match(await p.run(() => { try { effects.setEffect("fireworks", true); } catch (e) { return `${e.name}: ${e.message}`; } }), /RangeError.*fireworks/);
    assert.deepEqual(p.problems, []);
  });

  test("a camera shake moves the picture, dies away and ends at exactly none, and never moves the camera", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const before = [...stage.camera.position.toArray(), ...stage.camera.quaternion.toArray()], sizes = [];
      effects.shake([0, 0, 0], 3);
      for (let i = 0; i < 120; i++) { go(1 / 60); show(); sizes.push(Math.hypot(...effects.shakeOffset())); }
      return { sizes, end: effects.shakeOffset(), still: [...stage.camera.position.toArray(), ...stage.camera.quaternion.toArray()].every((v, i) => v === before[i]) };
    });
    const most = (from, to) => Math.max(...seen.sizes.slice(from, to));
    assert.ok(most(0, 30) > 0.05, `${most(0, 30)} m`);
    assert.ok(most(60, 90) < 0.5 * most(0, 30));
    assert.deepEqual(seen.end, [0, 0, 0]);
    assert.ok(seen.still);
    const calm = await page(t, { calm: true });
    assert.equal(await calm.run(() => { effects.shake([0, 0, 0], 3); let most = 0; for (let i = 0; i < 60; i++) { go(1 / 60); show(); most = Math.max(most, Math.hypot(...effects.shakeOffset())); } return most; }), 0);
  });

  test("the pieces drawn are the pieces that land: as many, in the same places", async (t) => {
    const p = await page(t);
    const seen = await p.run(async () => {
      const { stepPieces } = await import("/engine/flight.mjs"), n = 60, { range } = (await import("/engine/world.mjs")).createWorld({ seed: 3, ground }).add("chips", (random) => ({ ...random.stream("x"), phase: "flight", step() {}, setOn() {}, dispose() {} }));
      const pieces = { count: n, position: new Float64Array(3 * n), velocity: new Float64Array(3 * n), dragPerMass: new Float64Array(n).fill(0.01), bounce: new Float64Array(n).fill(0.4), landed: new Uint8Array(n) };
      for (let i = 0; i < n; i++) { pieces.position[3 * i + 1] = 2; pieces.velocity.set([range(-14, 14), range(5, 25), range(-14, 14)], 3 * i); }
      effects.showPieces(pieces);
      let off = 0;
      const mesh = () => { let m; stage.scene.traverse((o) => { if (o.name === "pieces") m = o; }); return m; }, m4 = new THREE.Matrix4(), at = new THREE.Vector3();
      const compare = (where) => { for (let i = 0; i < n; i++) { mesh().getMatrixAt(i, m4); at.setFromMatrixPosition(m4); off = Math.max(off, Math.hypot(at.x - where[3 * i], at.y - where[3 * i + 1], at.z - where[3 * i + 2])); } };
      for (let i = 0; i < 1800; i++) {
        stepPieces(pieces, world.t, world.dt, (x, y, z, t, out) => { out[0] = 4; out[1] = 0; out[2] = 1; return out; }, ground);
        const was = i % 100 === 0 && Float64Array.from(pieces.position);
        go(1 / 60);
        // a picture at the end of a step shows the state that step began with or ended with, and never one of its own
        if (was) { show(); compare(was); }
      }
      go(0.1); show();
      const flying = off; off = 0; compare(pieces.position);
      return { flying, lying: off, count: mesh().count, n, landed: pieces.landed.reduce((a, b) => a + b) };
    });
    assert.equal(seen.count, seen.n);
    assert.equal(seen.landed, seen.n);
    assert.ok(seen.flying < 0.55, `drawn ${seen.flying} m away in flight, where a step is up to 0.5 m`);
    assert.ok(seen.lying < 1e-4, `drawn ${seen.lying} m from where it lies`);
  });

  test("at rest nothing is drawn, and switched off it holds nothing on the card; back on, what lasts is there again", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const { info } = stage.renderer, count = () => { show(); return { calls: info.render.calls, geometries: info.memory.geometries, textures: info.memory.textures, programs: info.programs.length }; };
      const rest = count();
      stage.scene.traverse((o) => { if (o.name === "effects") window.group = o; });
      effects.steam([0, 0, 0], 8); effects.dressCrater(0, 12, 8, 3); effects.blast([0, 3, 0], 9); effects.mushroom([0, 0, -30], 40); effects.beam([0, 0, 0], [9, 9, 0], 1); effects.burst([0, 8, 0], 6);
      go(1);
      const busy = count();
      world.set("effects", false);
      const off = count();
      go(1);
      world.set("effects", true); go(2);
      const back = count(), picture = shot();
      return { rest, busy, off, back, picture: picture.some((v) => v) };
    });
    console.log(JSON.stringify(seen));
    assert.equal(seen.rest.calls, 1, "only the plain");
    assert.ok(seen.busy.calls > 3);
    assert.equal(seen.off.calls, 1);
    assert.ok(seen.off.geometries <= 1 && seen.off.textures === 0, JSON.stringify(seen.off));
    assert.ok(seen.back.calls >= 3);
    assert.deepEqual(p.problems, []);
  });

  test("a trail gives the card only the pieces it has", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const fly = [-9, 5, 0], drawn = () => { show(); return stage.renderer.info.render.triangles - 2; };     // the plain is two
      effects.trail(fly, 5);
      for (let i = 0; i < 30; i++) { fly[0] += 0.5; go(1 / 60); }
      return drawn();
    });
    assert.ok(seen > 40 && seen <= 2 * 32, `${seen} triangles for half a second of trail`);
  });

  test("the newest six craters smoke, for 40 s, and all of them stay to be seen", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const bare = shot(), smoking = () => {                 // by where the puffs are drawn: a crater every 30 m
        const by = new Set();
        stage.scene.traverse((o) => { const a = o.visible && o.geometry?.attributes.more && o.geometry.attributes.spot; if (a) for (let i = 0; i < o.geometry.instanceCount; i++) by.add(Math.round(a.array[4 * i] / 30 + 4)); });
        return [...by].sort();
      };
      for (let i = 0; i < 9; i++) effects.dressCrater(30 * i - 120, 0, 4, 1);
      go(1);
      for (let i = 0; i < 6; i++) show();                    // two are laid down in each picture
      const early = smoking(), marks = () => { show(); return stage.renderer.info.render.calls; };
      go(48); show();
      return { early, late: smoking(), marks: marks(), shown: differ(bare, shot()) };
    });
    assert.deepEqual(seen.early, [3, 4, 5, 6, 7, 8]);
    assert.deepEqual(seen.late, []);
    assert.equal(seen.marks, 1 + 9);
    assert.ok(seen.shown > 500);
  });

  test("the same seed gives the same picture, bit for bit, whatever pace the frames come at", async (t) => {
    const size = { width: 240, height: 150 }, p = await page(t, size), q = await page(t, size);
    const make = (steps) => {
      effects.blast([0, 4, 0], 9); effects.steam([12, 0, 0], 6); effects.mushroom([0, 0, -30], 40);
      for (let i = 0; i < 120 / steps; i++) { for (let k = 0; k < steps; k++) world.advance(1 / 60); show(); }
      let sum = 0; const rgba = shot();
      for (let i = 0; i < rgba.length; i++) sum = (sum * 31 + rgba[i]) % 4294967291;
      return { t: world.t, sum };
    };
    assert.deepEqual(await p.run(make, 1), await q.run(make, 3));
  });

  test("a rotor turns to face the wind and spins with it; pointAlong turns the front of an object the way it flies", async (t) => {
    const p = await page(t);
    const seen = await p.run(() => {
      const o = new THREE.Object3D(); stage.scene.add(o); effects.rotor(o, [0, 10, 0], 9);
      go(40); show();
      const front = new THREE.Vector3(0, 0, 1).applyQuaternion(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), o.rotation.y)), turn = o.rotation.z;
      go(1); show();
      const way = new THREE.Vector3(0, 0, 1).applyQuaternion(effects.pointAlong(new THREE.Object3D(), [3, 4, 0]).quaternion);
      return { along: Math.abs(front.x * 4 + front.z * 1) / Math.hypot(4, 1), spun: Math.abs(o.rotation.z - turn), way: way.toArray() };
    });
    assert.ok(seen.along > 0.98, `${seen.along} of the way into the wind`);
    assert.ok(seen.spun > 0.3, `${seen.spun} rad in a second`);
    [0.6, 0.8, 0].forEach((v, k) => assert.ok(Math.abs(seen.way[k] - v) < 1e-9));
  });
});
