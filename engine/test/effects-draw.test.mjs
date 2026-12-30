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

  /** Everything at once and again and again, all in one place: a blast every quarter of a second, a burst and a beam as often. */
  const storm = (p) => p.run(() => {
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
    }, 8);
  });

  for (const [what, options] of Object.entries({ "from 60 m": {}, "from close by": { camera: [0, 5, 22], target: [0, 6, 0] }, "for less motion": { calm: true } })) {
    test(`a storm of every effect at once flashes at most twice a second, ${what}`, async (t) => {
      const p = await page(t, options), seen = await storm(p);
      console.log(what, JSON.stringify(seen));
      assert.equal(seen.frames, 480);
      assert.ok(seen.rate <= 2 && seen.red <= 2, `${seen.rate} flashes a second, ${seen.red} of red`);
      assert.ok(seen.whole < 0.15, `the whole picture changes by ${seen.whole}`);
      assert.deepEqual(p.problems, []);
    });
  }
  test("the same storm with every fire as bright as the first does flash, so the test above would tell", async (t) => {
    const seen = await storm(await page(t, { put: [["GAP = 1,", "GAP = 0,"], ["s.blast_light(", "abrupt("], ["const EMBERS", "const abrupt = (age) => (age < 0.1 ? 1 : 0);\nconst EMBERS"]] }));
    console.log(JSON.stringify(seen));
    assert.ok(seen.rate > 2, `${seen.rate} flashes a second`);
  });
});
