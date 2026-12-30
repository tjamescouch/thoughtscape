// The two pages that show flight and effects, as a person meets them: they play by themselves, on a desktop and on a
// phone, by keyboard and with reduced motion, and never flash.
import assert from "node:assert/strict";
import { after, before, describe, test } from "node:test";
import { noChrome, openBrowser, sleep } from "./browser.mjs";

let browser;
describe("the pages of flight and effects", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  async function visit(t, name, options = {}) {
    const p = await browser.open(options);
    t.after(() => p.close());
    if (options.script) await p.call("Page.addScriptToEvaluateOnNewDocument", { source: options.script });
    await p.call("Page.navigate", { url: `${await p.run(() => location.origin)}/examples/${name}/index.html` });
    for (let i = 0; i < 100 && !(await p.run(() => Boolean(window.world || document.querySelector("p")))); i++) await sleep(100);
    return p;
  }
  /**
   * Every picture of the page for some seconds of its world, stepped by hand, through the flash meter, from when there
   * have been so many shots. The aim comes from a worker, so the page waits for it. The picture is drawn at half its size,
   * and the squares and the area that count are smaller to match, since a machine with no card draws slowly.
   */
  const film = (p, seconds, shots = 0) => p.run(async (seconds, shots) => {
    const { makeFlashMeter } = await import("/engine/test/flashes.mjs"), { gl } = stage;
    stage.renderer.setPixelRatio(0.5);
    const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, rgba = new Uint8Array(4 * w * h), meter = makeFlashMeter({ width: w, height: h, block: 8, notice: 256 });
    const rest = () => new Promise((done) => setTimeout(done, 0));
    stage.frame(null);
    for (let i = 0; window.cannon?.shots < shots; i++) { if (i > 60 * 300) throw new Error("the cannon does not fire"); world.advance(1 / 60); if (i % 10 === 0) await rest(); }
    for (let i = 0; i < 60 * seconds; i++) {
      world.advance(1 / 60);
      if (window.picture) picture(); else world.draw({ camera: stage.camera });
      stage.renderer.render(stage.scene, stage.camera);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      meter.see(rgba);
      if (i % 10 === 0) await rest();
    }
    return { ...meter.report(), shots: window.cannon?.shots };
  }, seconds, shots);

  const SIZES = { "on a desktop": { width: 960, height: 600 }, "on a phone": { width: 375, height: 700 }, "with reduced motion": { width: 960, height: 600, calm: true } };
  for (const name of ["shell-and-blast", "glide"]) for (const [where, size] of Object.entries(SIZES)) {
    test(`${name} plays by itself ${where}, fits, and flashes at most twice a second`, async (t) => {
      const p = await visit(t, name, size);
      const t0 = await p.run(() => world.t);
      await sleep(700);
      assert.ok(await p.run(() => world.t) > t0, "it runs without a click");
      const seen = await film(p, name === "glide" ? 5 : 8, 4);    // the fourth shot is the big one
      console.log(name, where, JSON.stringify(seen));
      if (name === "shell-and-blast") assert.ok(seen.shots >= 4, `${seen.shots} shots`);
      assert.ok(seen.rate <= 2 && seen.red <= 2, `${seen.rate} flashes a second`);
      assert.ok(seen.whole < 0.1, `the whole picture changes by ${seen.whole}`);
      assert.ok(await p.run(() => document.documentElement.scrollWidth <= innerWidth && document.documentElement.scrollHeight <= innerHeight));
      assert.deepEqual(p.problems, []);
    });
  }

  for (const [name, switches] of [["shell-and-blast", 13], ["glide", 3]]) test(`${name}: the settings open, switch and close by keyboard, and are all there is on the page`, async (t) => {
    const p = await visit(t, name, { width: 375, height: 700 });
    assert.equal(await p.run(() => document.body.innerText.trim().length < 20), true, "no other text");
    let found = false;
    for (let i = 0; i < 6 && !found; i++) { await p.press("Tab"); found = await p.run(() => document.activeElement.tagName === "BUTTON"); }
    assert.ok(found, "Tab comes to the button");
    const box = await p.run(() => { const b = document.activeElement.getBoundingClientRect(); return { left: b.left, below: innerHeight - b.bottom }; });
    assert.ok(box.left < 40 && box.below < 40, "bottom left");
    await p.press("Enter");
    const boxes = () => p.run(() => [...document.querySelectorAll("input[type=checkbox], [role=switch]")].map((e) => e.checked ?? e.getAttribute("aria-checked") === "true"));
    assert.deepEqual(await boxes(), Array(switches).fill(true));
    await p.run(() => document.querySelector("input[type=checkbox], [role=switch]").focus());
    await p.press(" ", "Space");
    assert.equal((await boxes())[0], false);
    await sleep(300);
    assert.deepEqual(p.problems, []);
  });

  test("where there is no WebGL 2 each page says so in words", async (t) => {
    for (const name of ["shell-and-blast", "glide"]) {
      const p = await visit(t, name, { width: 375, height: 700, script: "HTMLCanvasElement.prototype.getContext = () => null;" });
      assert.match(await p.run(() => document.body.innerText), /needs WebGL 2/);
    }
  });

  test("each crater is where its shell came down, and the shell is drawn on its path at the time of the picture", async (t) => {
    const p = await visit(t, "shell-and-blast", { width: 480, height: 300 });
    const seen = await p.run(async () => {
      const { shellAt } = await import("/engine/flight.mjs");
      stage.frame(null);
      let off = 0, looked = 0, flight = null, mesh, astray = 0;
      for (let i = 0; i < 60 * 40; i++) {
        world.advance(0.01);                                 // not the length of a step, so that pictures fall between steps
        world.draw({ camera: stage.camera });
        if (flight && !cannon.flight) { const d = cannon.dug.at(-1); astray = Math.max(astray, Math.hypot(d.x - flight.hit[0], d.z - flight.hit[2])); flight = null; }
        if (cannon.flight) {
          flight = cannon.flight; mesh ??= stage.scene.children.find((o) => o.visible && o.geometry?.type === "SphereGeometry" && o.material.metalness === 0.4);
          const at = shellAt(flight.path, world.t, []);
          if (mesh) { let best = Infinity; for (let s = -1; s <= 1; s += 0.05) { shellAt(flight.path, world.t + s * world.dt, at); best = Math.min(best, Math.hypot(at[0] - mesh.position.x, at[1] - mesh.position.y, at[2] - mesh.position.z)); } off = Math.max(off, best); looked++; }
        }
        if (i % 10 === 0) await new Promise((done) => setTimeout(done, 0));
      }
      return { off, looked, shots: cannon.shots, astray };
    });
    console.log(JSON.stringify(seen));
    assert.ok(seen.shots >= 1 && seen.looked > 100);
    assert.equal(seen.astray, 0);
    assert.ok(seen.off < 0.1, `drawn ${seen.off} m off its path`);
  });
});
