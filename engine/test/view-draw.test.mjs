// What owl/components/view.md says of the cameras in a real Chrome: the example page, its keys, how one picture melts
// into the next, that the camera stays above what is really drawn, and that nothing flashes while it moves.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser, sleep } from "./browser.mjs";

let browser;
describe("the cameras, on their page", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  /**
   * The page with a clock of the test's own: tick(seconds) shows one more picture, and pass(n, seconds) lets n go by of which
   * only the last is drawn, as nobody looks at the rest and software takes a second over each.
   */
  async function page(t, query = "", { width = 640, height = 400, calm = false } = {}) {
    const p = await browser.open({ width, height, calm });
    t.after(() => p.close());
    const at = await p.run(() => location.origin);
    await p.call("Page.addScriptToEvaluateOnNewDocument", { source: `{
      let now = 0, due = [];
      window.requestAnimationFrame = (f) => due.push(f);
      window.cancelAnimationFrame = () => { due = []; };
      window.tick = (seconds = 1 / 60) => { now += 1000 * seconds; const all = due; due = []; for (const f of all) f(now); };
      window.pass = (n, seconds) => {
        const { renderer } = stage, own = Object.hasOwn(renderer, "render"), { render } = renderer;
        renderer.render = () => {};
        for (let i = 1; i < n; i++) tick(seconds);
        if (own) renderer.render = render; else delete renderer.render;
        tick(seconds);
      };
      window.photo = () => {
        const { gl } = stage, { drawingBufferWidth: w, drawingBufferHeight: h } = gl, out = new Uint8Array(4 * w * h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, out);
        return out;
      };
      window.differ = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
    }` });
    await p.call("Page.navigate", { url: `${at}/examples/cameras/index.html${query}` });
    for (let i = 0; i < 400 && !(await p.run(() => Boolean(window.cameras)).catch(() => false)); i++) await sleep(100);
    return p;
  }

  test("what is drawn under the camera is as far down as it takes it to be, on foot, over craters and at sea", async (t) => {
    const p = await page(t, "?camera=orbit", { width: 64, height: 64 });
    const seen = await p.run(async () => {
      const THREE = await import("three"), { renderer, scene, camera, controls } = stage, out = [];
      for (let i = 0; i < 6; i++) island.addCrater(150 * Math.cos(i), 150 * Math.sin(i), 20 + 3 * i, 5 + i);
      pass(60);
      const target = new THREE.WebGLRenderTarget(9, 9, { depthTexture: new THREE.DepthTexture(9, 9, THREE.FloatType) });
      const eye = new THREE.PerspectiveCamera(2, 1, 0.05, 400), flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), sheet = new THREE.Scene();
      const read = new THREE.WebGLRenderTarget(9, 9, { type: THREE.FloatType });
      sheet.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { d: { value: target.depthTexture } }, vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform highp sampler2D d; void main() { gl_FragColor = vec4(texelFetch(d, ivec2(4), 0).r); }" })));
      const down = () => {
        eye.position.copy(camera.position); eye.up.set(1, 0, 0); eye.lookAt(eye.position.x, eye.position.y - 1, eye.position.z); eye.updateMatrixWorld();
        renderer.setRenderTarget(target); renderer.render(scene, eye); renderer.setRenderTarget(read); renderer.render(sheet, flat);
        const v = new Float32Array(4); renderer.readRenderTargetPixels(read, 4, 4, 1, 1, v); renderer.setRenderTarget(null);
        return 0.05 * 400 / (400 - v[0] * (400 - 0.05));
      };
      const places = [];
      for (let i = 0; i < 40; i++) places.push([150 * Math.cos(i * 0.9) + (i % 7) * 4, 150 * Math.sin(i * 0.9) - (i % 5) * 5], [(i * 97) % 900 - 450, (i * 61) % 900 - 450]);
      for (let i = 0; i < 10; i++) places.push([1200 + 40 * i, 900 - 70 * i]);
      for (const which of ["orbit", "walk"]) for (const [x, z] of places) {
        if (which === "walk") { cameras.mode("walk", [x, 0, z]); pass(75); for (let i = 0; i < 15 && (cameras.name !== "walk" || Math.hypot(camera.position.x - x, camera.position.z - z) > 1); i++) tick(); }
        else { camera.position.set(x, -20, z); controls.target.set(x + 5, 0, z); tick(); }
        const { position: at } = camera;
        out.push({ which, x: at.x, z: at.z, drawn: down(), meant: at.y - Math.max(solid.height(at.x, at.z), sea.surface(at.x, at.z)), sea: island.height(at.x, at.z) < 0 });
        if (out.length % 9 === 0 && which === "walk") break;
      }
      return out;
    });
    assert.ok(seen.filter((s) => s.sea).length > 8 && seen.length > 95);
    // what grows and lies about is drawn too, and is nearer; so a few may be off, but none may be below
    const off = seen.filter((s) => Math.abs(s.drawn - s.meant) > 0.5);
    t.diagnostic(`nearest ${Math.min(...seen.map((s) => s.drawn))} m; off ${JSON.stringify(off)}`);
    for (const s of seen) assert.ok(s.drawn > 0.4 && s.drawn < s.meant + 0.5, JSON.stringify(s));
    assert.ok(off.length < 5, JSON.stringify(off));
    assert.deepEqual(p.problems, []);
  });

  test("a cut melts: the first picture after it is the one before, and each next one is nearer the new view", async (t) => {
    const p = await page(t, "?camera=orbit", { width: 320, height: 200 });
    const seen = await p.run(() => {
      pass(90);
      const was = photo();
      tick();
      const usual = differ(was, photo()), before = photo();
      cameras.mode("walk");
      const shots = [before];
      for (let i = 0; i < 80; i++) { tick(); shots.push(photo()); }
      const last = shots.at(-1), gone = shots.map((s) => differ(s, last)), steps = shots.slice(1).map((s, i) => differ(s, shots[i]));
      return { usual, whole: gone[0], steps, sheets: stage.scene.children.filter((c) => c.renderOrder === Infinity).length };
    });
    t.diagnostic(seen.steps.map((s) => s.toFixed(1)).join(" "));
    assert.ok(seen.whole > 15, `the two views differ by ${seen.whole}`);
    assert.ok(Math.max(...seen.steps) < 0.08 * seen.whole + 2 * seen.usual, `one picture changes ${Math.max(...seen.steps)} of ${seen.whole}`);
    assert.ok(seen.steps.slice(0, 4).every((s) => s < 0.03 * seen.whole + 2 * seen.usual), `it begins ${seen.steps.slice(0, 5)}`);
    assert.equal(seen.sheets, 0, "and what it took is given back");
    assert.deepEqual(p.problems, []);
  });

  test("nothing flashes while the camera moves and cuts: at most twice a second, and once with reduced motion", async (t) => {
    for (const [query, calm, most] of [["?camera=director&seed=7", false, 2], ["?camera=chase", false, 2], ["?camera=director", true, 1]]) {
      const p = await page(t, query, { width: 320, height: 200, calm });
      const seen = await p.run(async () => {
        const { filmFlashes } = await import("/engine/test/flashes.mjs");
        pass(45, 1 / 15);
        // an area that matters is a hundredth of the picture
        return filmFlashes(stage.gl, tick, { seconds: 14, fps: 20, block: 8, notice: 640, most: 2 });
      });
      t.diagnostic(`${query}${calm ? " calm" : ""}: ${JSON.stringify(seen)}`);
      assert.ok(seen.rate <= most && seen.red <= most, `${query}: ${JSON.stringify(seen)}`);
      assert.deepEqual(p.problems, []);
    }
  });

  test("keys 1 to 7 choose a camera, the settings panel turns the director off and on, and there is nothing else on the page", async (t) => {
    for (const size of [{ width: 1280, height: 800 }, { width: 375, height: 667 }]) {
      const p = await page(t, "", size), name = () => p.run(() => { pass(80); return cameras.name; });
      assert.equal(await name(), "director");
      for (const [i, which] of ["director", "orbit", "follow", "chase", "drone", "walk", "side"].entries()) {
        await p.press(String(i + 1), `Digit${i + 1}`);
        assert.equal(await name(), which);
      }
      // on foot, by keys alone
      await p.press("6", "Digit6"); await name();
      const at = () => p.run(() => { pass(60); return stage.camera.position.toArray(); });
      const from = await at();
      await p.down("w", "KeyW"); const to = await at(); await p.up("w", "KeyW");
      assert.ok(Math.hypot(to[0] - from[0], to[2] - from[2]) > 1.5, "W walks");
      const look = () => p.run(() => { pass(30); return stage.controls.target.toArray().map((v, k) => v - stage.camera.position.toArray()[k]); });
      const ahead = await look();
      await p.drag([size.width / 2, 200], [size.width / 2 - 100, 200]);
      const turned = await look();
      assert.ok(ahead[0] * turned[2] - ahead[2] * turned[0] > 3, "a drag to the left looks right");
      assert.deepEqual(await p.run(() => [...document.body.querySelectorAll("*")].filter((e) => e.checkVisibility() && !e.closest(".ts-settings") && !["CANVAS", "SCRIPT", "STYLE"].includes(e.tagName)).length), 0);
      const boxes = await p.run(() => { document.querySelector(".ts-settings-open").click(); return [...document.querySelectorAll(".ts-settings input")].map((b) => [b.parentElement.textContent, b.checked]); });
      assert.deepEqual(boxes, [["a director films", false], ["clouds", true]]);
      for (const which of ["director", "orbit"]) {
        await p.run(() => document.querySelector(".ts-settings input").click());
        assert.equal(await name(), which);
      }
      assert.deepEqual(p.problems, []);
    }
  });
});
