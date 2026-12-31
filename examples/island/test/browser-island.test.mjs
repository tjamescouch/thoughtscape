// Headless Chrome WebGL2 / GPU Smoke, Instant-Boot (< 300 ms), 60 FPS Frame Budget,
// Interactive Gameplay, Crater-Flood Conservation & Live .sel Law Bar Test for examples/island/.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser, sleep } from "../../../engine/test/browser.mjs";

let browser;
describe("examples/island playable flagship showcase in headless Chrome", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  test("instant boot (< 300 ms), zero console/WebGL errors, rich rendered pixels, 60 FPS budget, and full coupled gameplay", async (t) => {
    const p = await browser.open({ width: 1280, height: 800 });
    t.after(() => p.close());

    const origin = await p.run(() => location.origin);
    await p.call("Page.navigate", { url: `${origin}/examples/island/index.html` });

    for (let i = 0; i < 120; i++) {
      if (await p.run(() => Boolean(window.__island)).catch(() => false)) break;
      await sleep(50);
    }

    const boot = await p.run(() => {
      const isl = window.__island;
      if (!isl) return null;
      const { gl } = isl.stage;
      const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight;
      const rgba = new Uint8Array(w * h * 4);
      isl.stage.renderer.render(isl.stage.scene, isl.stage.camera);
      gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
      // Sample distinct colour buckets across the rendered frame to prove sky, sunlit terrain, and turquoise lagoon render
      const buckets = new Set();
      let nonDark = 0;
      for (let i = 0; i < rgba.length; i += 64) {
        const r = rgba[i], g = rgba[i + 1], b = rgba[i + 2];
        if (r + g + b > 45) nonDark++;
        buckets.add(`${r >> 5}-${g >> 5}-${b >> 5}`);
      }
      return {
        bootMs: isl.bootMs,
        glError: gl.getError(),
        buckets: buckets.size,
        nonDarkShare: nonDark / (rgba.length / 64),
        mathHtml: document.getElementById("hud-math-html")?.innerHTML ?? "",
        mathTex: document.getElementById("hud-math-html")?.dataset.tex ?? "",
        selExpr: document.getElementById("hud-sel-expr")?.textContent ?? "",
        buoyCount: isl.buoys.length,
        calderaDryOnBoot: !isl.flow.isWet(-55, 0),
        lagoonWetOnBoot: isl.flow.isWet(120, 0),
      };
    });

    assert.ok(boot, "window.__island failed to initialize");
    t.diagnostic(`bootMs=${boot.bootMs.toFixed(1)} ms, colourBuckets=${boot.buckets}, nonDark=${(boot.nonDarkShare * 100).toFixed(1)}%`);
    assert.ok(boot.bootMs < 300, `expected zero-wait boot < 300 ms, took ${boot.bootMs.toFixed(1)} ms`);
    assert.equal(boot.glError, 0, "expected zero WebGL errors");
    assert.ok(boot.buckets >= 18 && boot.nonDarkShare > 0.7, `expected rich 3D world pixels, got ${boot.buckets} colour buckets`);
    assert.ok(boot.mathHtml.length > 20 && boot.mathTex.length > 20 && boot.selExpr.includes("="), "HUD must show both rendered math equation and .sel expression");
    assert.equal(boot.calderaDryOnBoot, true, "inner sunken caldera starts dry behind barrier sandbar");
    assert.equal(boot.lagoonWetOnBoot, true, "coastal lagoon starts wet");
    assert.equal(boot.buoyCount, 10, "initial buoyant buoys & skiffs deployed");
    assert.deepEqual(p.problems, []);

    // 1. Test interactive flight controls (WASD banking & pitching, G @ Auto-Soar, C camera mode cycle)
    await p.down("d", "KeyD");
    await p.down("w", "KeyW");
    const flightRes = await p.run(() => {
      const isl = window.__island;
      const bank0 = isl.craft.bank, speed0 = isl.craft.airspeed, h0 = isl.craft.heading;
      for (let i = 0; i < 30; i++) isl.world.advance(1 / 60);
      return { bank0, bank1: isl.craft.bank, speed0, speed1: isl.craft.airspeed, dHeading: isl.craft.heading - h0 };
    });
    await p.up("d", "KeyD");
    await p.up("w", "KeyW");
    assert.ok(flightRes.bank1 > flightRes.bank0 + 0.15, "KeyD banks the ridge-soaring craft right");
    assert.ok(flightRes.speed1 > flightRes.speed0 + 0.5, "KeyW pitches forward to gain airspeed");
    assert.ok(flightRes.dHeading > 0.02, "banked craft turns cleanly");

    await p.press("g", "KeyG");
    assert.equal(await p.run(() => window.__island.craft.autoSoar), true, "KeyG toggles @ Selection Auto-Soar");
    await p.press("c", "KeyC");
    assert.match(await p.run(() => document.getElementById("btn-camera").textContent), /Orbit/, "KeyC cycles to Orbit camera");
    await p.press("c", "KeyC");
    assert.match(await p.run(() => document.getElementById("btn-camera").textContent), /Free/, "KeyC cycles to Free camera");
    await p.press("c", "KeyC");
    assert.match(await p.run(() => document.getElementById("btn-camera").textContent), /Chase/, "KeyC returns to Chase camera");

    // 2. Test Terrain-Carving Meteor Cannon breaching the coastal barrier sandbar & shallow-water flooding + volume conservation!
    const breachRes = await p.run(() => {
      const isl = window.__island;
      const spitBefore = isl.ground.height(38, 0);
      isl.breachBarrierSandbar();
      // Step 2.5 seconds for meteor impact + shallow-water surge through the newly carved channel
      for (let i = 0; i < 150; i++) isl.world.advance(1 / 60);
      const spitAfter = isl.ground.height(38, 0);
      // Step further so water pours across the breach into the inner caldera
      for (let i = 0; i < 960; i++) isl.world.advance(1 / 60);
      const led = isl.flow.ledger();
      const expected = led.start + led.tideIn - led.tideOut + led.added - led.removed;
      const volRelErr = Math.abs(led.now - expected) / led.now;
      return {
        spitBefore,
        spitAfter,
        breachWet: isl.flow.isWet(38, 0),
        calderaFloodDepth: isl.flow.depth(-15, 0),
        volRelErr,
      };
    });
    t.diagnostic(`breach: spit ${breachRes.spitBefore.toFixed(2)}m -> ${breachRes.spitAfter.toFixed(2)}m, calderaDepth=${breachRes.calderaFloodDepth.toFixed(2)}m, volErr=${breachRes.volRelErr.toExponential(2)}`);
    assert.ok(breachRes.spitBefore > 1.0 && breachRes.spitAfter < -3.0, "meteor carved barrier sandbar below sea level");
    assert.equal(breachRes.breachWet, true, "carved crater channel flooded with shallow water");
    assert.ok(breachRes.calderaFloodDepth > 0.3, "shallow water poured through breach into sunken caldera");
    assert.ok(breachRes.volRelErr < 1e-9, `shallow-water volume conservation error ${breachRes.volRelErr} >= 1e-9`);

    // 3. Test dropping a buoyant body (KeyB) & switching all 4 Live Physics Law Bar presets + live .sel parameter edit
    await p.press("b", "KeyB");
    const lawRes = await p.run(() => {
      const isl = window.__island;
      const buoyCountAfterDrop = isl.buoys.length;
      const seenPresets = [];
      for (const id of ["titan", "tsunami", "storm", "earth"]) {
        isl.selectPreset(id);
        for (let i = 0; i < 10; i++) isl.world.advance(1 / 60);
        seenPresets.push({
          id,
          g: isl.law.g,
          rho: isl.law.rhoRel,
          tex: document.getElementById("hud-math-html").dataset.tex,
          sel: document.getElementById("hud-sel-expr").textContent,
        });
      }
      isl.applySel("g = 3.711; rho_rel = 1.85; w0 = -16.0");
      return { buoyCountAfterDrop, seenPresets, editedG: isl.law.g, editedRho: isl.law.rhoRel, editedW0: isl.law.w0 };
    });
    assert.equal(lawRes.buoyCountAfterDrop, 11, "KeyB dropped a new buoyant craft");
    assert.equal(lawRes.seenPresets[0].g, 1.352, "Titan preset sets g = 1.352 m/s^2");
    assert.equal(lawRes.seenPresets[0].rho, 4.4, "Titan preset sets rho_rel = 4.4");
    assert.ok(lawRes.seenPresets.every((s) => s.tex.length > 15 && s.sel.includes("=")), "all presets display live math + .sel");
    assert.equal(lawRes.editedG, 3.711, "live .sel bar updated gravity g");
    assert.equal(lawRes.editedRho, 1.85, "live .sel bar updated rho_rel");
    assert.equal(lawRes.editedW0, -16.0, "live .sel bar updated wind w0");

    // 4. Measure 180 full physics + WebGL2 render frames to verify 60 FPS frame budget (< 16.7 ms median)
    const bench = await p.run(() => {
      const isl = window.__island;
      isl.selectPreset("earth");
      isl.stage.frame(null); // measure synchronous step + draw + WebGL2 render directly without background timer throttling
      const times = [];
      for (let i = 0; i < 180; i++) {
        const t0 = performance.now();
        isl.world.advance(1 / 60);
        isl.world.draw({ camera: isl.stage.camera });
        isl.stage.renderer.render(isl.stage.scene, isl.stage.camera);
        times.push(performance.now() - t0);
      }
      times.sort((a, b) => a - b);
      return {
        medianMs: times[Math.floor(times.length * 0.5)],
        p95Ms: times[Math.floor(times.length * 0.95)],
        glError: isl.stage.gl.getError(),
      };
    });
    t.diagnostic(`180-frame step+render benchmark: median=${bench.medianMs.toFixed(2)} ms (${Math.round(1000 / Math.max(0.1, bench.medianMs))} potential FPS), p95=${bench.p95Ms.toFixed(2)} ms`);
    assert.ok(bench.medianMs < 16.7, `expected median frame work < 16.7 ms (60 FPS), took ${bench.medianMs.toFixed(2)} ms`);
    assert.equal(bench.glError, 0);
    assert.deepEqual(p.problems, []);

    // 5. Verify responsive mobile layout (390 x 844) has no horizontal overflow and clean console
    await p.size(390, 844);
    await sleep(60);
    const mobileFits = await p.run(() => document.documentElement.scrollWidth <= innerWidth);
    assert.equal(mobileFits, true, "HUD fits mobile 390px viewport with zero horizontal overflow");
    assert.deepEqual(p.problems, []);
  });
});
