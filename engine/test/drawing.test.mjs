// The parts of the world contract that need a page: gpu.mjs, stage.mjs and settings-panel.mjs, in a real Chrome.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser, sleep } from "./browser.mjs";

let browser;
describe("in a browser", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  async function page(t, options) {
    const p = await browser.open(options);
    t.after(() => p.close());
    return p;
  }

  // ---- browser.mjs, which every test here leans on ----
  test("if Chrome stops in the middle of a test, the test fails instead of waiting for ever", { timeout: 20000 }, async () => {
    const other = await openBrowser(), p = await other.open(), waits = p.run(() => new Promise(() => {}));
    process.kill(other.pid, "SIGKILL");
    await assert.rejects(waits, /Chrome stopped/);
    await assert.rejects(p.run(() => 1), /Chrome stopped/);
    await assert.rejects(other.open(), /Chrome stopped/);
    await other.close();
  });

  test("if only the page crashes, its test fails at once too, and the browser goes on", { timeout: 20000 }, async () => {
    const p = await browser.open(), waits = p.run(() => new Promise(() => {}));
    await Promise.all([assert.rejects(waits, /the page crashed/), assert.rejects(p.call("Page.crash"), /the page crashed/)]);
    await assert.rejects(p.run(() => 1), /the page crashed/);
    await p.close();
    const q = await browser.open();
    assert.equal(await q.run(() => 1 + 1), 2);
    await q.close();
  });

  // ---- gpu.mjs ----
  const withGpu = async (t) => {
    const p = await page(t);
    await p.run(async () => {
      const { createGpu } = await import("/engine/gpu.mjs");
      window.gl = document.querySelector("canvas").getContext("webgl2");
      window.gpu = createGpu(gl);
    });
    return p;
  };

  test("gpu: numbers go in, through a shader and out whole, whatever the upload settings were", async (t) => {
    const p = await withGpu(t);
    const { wrong, error, linear } = await p.run(() => {
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const from = gpu.target(5, 3), to = gpu.target(5, 3), data = Float32Array.from({ length: 60 }, (_, i) => Math.fround(i * 0.37 - 9));
      from.write(data);
      const add = gpu.program("uniform sampler2D u; uniform vec3 k; uniform bool on; void main() { result = texelFetch(u, ivec2(gl_FragCoord.xy), 0); if (on) result.xyz += k; }");
      gpu.run(add, to, { u: from, k: [1, 2, 4], on: true });
      const out = to.read(), smooth = gpu.target(2, 1, { linear: true }), one = gpu.target(1, 1);
      smooth.write(new Float32Array([0, 0, 0, 0, 1, 1, 1, 1]));
      gpu.run(gpu.program("uniform sampler2D u; void main() { result = texture(u, vec2(0.5)); }"), one, { u: smooth });
      return {
        wrong: [...out].filter((x, i) => Math.abs(x - (data[i] + [1, 2, 4, 0][i % 4])) > 1e-6).length, error: gl.getError(),
        linear: smooth.linear ? one.read()[0] : 0.5,
      };
    });
    assert.deepEqual({ wrong, error, linear }, { wrong: 0, error: 0, linear: 0.5 });
    assert.deepEqual(p.problems, []);
  });

  test("gpu: the context is left as it was found", async (t) => {
    const p = await withGpu(t);
    const { before: was, after: is, error } = await p.run(() => {
      const names = ["CURRENT_PROGRAM", "VERTEX_ARRAY_BINDING", "DRAW_FRAMEBUFFER_BINDING", "READ_FRAMEBUFFER_BINDING", "ACTIVE_TEXTURE",
        "UNPACK_FLIP_Y_WEBGL", "UNPACK_PREMULTIPLY_ALPHA_WEBGL", "BLEND", "CULL_FACE", "DEPTH_TEST", "SCISSOR_TEST", "STENCIL_TEST", "RASTERIZER_DISCARD", "SAMPLE_ALPHA_TO_COVERAGE"];
      const things = [], label = (x) => (x && typeof x === "object" ? (things.includes(x) ? things.indexOf(x) : things.push(x) - 1) : x);
      const look = () => {
        const unit = gl.getParameter(gl.ACTIVE_TEXTURE), out = names.map((n) => [n, label(gl.getParameter(gl[n]))]);
        for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE0 + i); out.push([`texture ${i}`, label(gl.getParameter(gl.TEXTURE_BINDING_2D))]); }
        gl.activeTexture(unit);
        return [...out, ["viewport", [...gl.getParameter(gl.VIEWPORT)]]];
      };
      const a = gpu.target(4, 4), b = gpu.target(4, 4);
      const copy = gpu.program("uniform sampler2D u, v; void main() { result = texelFetch(u, ivec2(0), 0) + texelFetch(v, ivec2(0), 0); }");
      gl.useProgram(copy.program); gl.bindVertexArray(gl.createVertexArray()); gl.viewport(1, 2, 3, 4);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, gl.createFramebuffer()); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, gl.createFramebuffer());
      for (let i = 0; i < 3; i++) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); }
      gl.activeTexture(gl.TEXTURE2);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      for (const n of ["BLEND", "CULL_FACE", "DEPTH_TEST", "SCISSOR_TEST", "STENCIL_TEST"]) gl.enable(gl[n]);
      const before = look();
      a.write(new Float32Array(64)); gpu.run(copy, b, { u: a, v: a }); b.read(); gpu.target(2, 2);
      return { before, after: look(), error: gl.getError() };
    });
    assert.deepEqual(is, was);
    assert.equal(error, 0);
    assert.deepEqual(p.problems, []);
  });

  test("gpu: a program thrown away while it was the current one is no trouble", async (t) => {
    const p = await withGpu(t);
    const errors = await p.run(() => {
      const other = gpu.program("void main() { result = vec4(1.0); }"), mine = gpu.program("void main() { result = vec4(2.0); }"), to = gpu.target(1, 1);
      gl.useProgram(other.program);
      other.dispose();
      gpu.run(mine, to);
      const errors = [gl.getError()];
      gpu.run(mine, to); to.read();
      return [...errors, gl.getError(), gl.getParameter(gl.CURRENT_PROGRAM)];
    });
    assert.deepEqual(errors, [0, 0, null]);
    assert.deepEqual(p.problems, []);
  });

  test("gpu: mistakes are named", async (t) => {
    const p = await withGpu(t);
    const said = await p.run(() => {
      const a = gpu.target(1, 1), f = gpu.program("uniform sampler2D u; void main() { result = texelFetch(u, ivec2(0), 0); }");
      return [() => gpu.run(f, a), () => gpu.run(f, a, { u: a }), () => gpu.program("void main() { oops }"), () => a.write([1, 2, 3, 4])]
        .map((g) => { try { g(); return "nothing"; } catch (e) { return e.message; } });
    });
    for (const [i, say] of [/needs the input u/, /use two and swap/, /does not compile.*oops/, /filled by a Float32Array of 4/].entries()) assert.match(said[i], say);
  });

  // ---- stage.mjs ----
  const withStage = async (t, options) => {
    const p = await page(t, options);
    await p.run(async () => {
      const { createStage } = await import("/engine/stage.mjs");
      window.THREE = await import("three");
      window.stage = createStage(document.querySelector("canvas"));
      window.frames = [];
      stage.frame((s) => frames.push(s));
      window.where = () => [...stage.camera.position.toArray(), ...stage.controls.target.toArray()];
    });
    await pictures(p, 2);
    return p;
  };
  /** Wait for so many more frames, however slow this machine is. */
  const pictures = (p, n) => p.run(async (n) => { const upTo = frames.length + n; while (frames.length < upTo) await new Promise((done) => { setTimeout(done, 5); }); }, n);
  const where = (p) => p.run(() => where());
  const moved = (a, b) => Math.hypot(...a.map((x, i) => x - b[i])) > 0.01;

  test("stage: keys fly, a drag turns, and letting go stops", async (t) => {
    const p = await withStage(t);
    const start = await where(p);
    await p.down("w", "KeyW"); await pictures(p, 10); await p.up("w", "KeyW"); await pictures(p, 1);
    const flown = await where(p);
    assert.ok(moved(start, flown) && flown[2] < start[2], "W goes ahead");
    await pictures(p, 5);
    assert.deepEqual(await where(p), flown);
    await p.drag([600, 400], [700, 380]); await pictures(p, 1);
    const turned = await where(p);
    assert.ok(moved(flown, turned));
    assert.ok(!moved(turned.slice(3), flown.slice(3)), "a drag keeps what is looked at");
    await p.run(() => { stage.controls.enabled = false; });
    await p.down("w", "KeyW"); await pictures(p, 5); await p.up("w", "KeyW");
    assert.deepEqual(await where(p), turned, "another camera has taken over");
    assert.deepEqual(p.problems, []);
  });

  test("stage: a key let go while Cmd is down does not stick", async (t) => {
    const p = await withStage(t);
    await p.down("w", "KeyW"); await pictures(p, 3);
    await p.down("Meta", "MetaLeft", 4);                    // a Mac never tells of the W let go after this
    await p.up("Meta", "MetaLeft"); await pictures(p, 1);
    const there = await where(p);
    await pictures(p, 8);
    assert.deepEqual(await where(p), there);
  });

  test("stage: a new size is taken up at the start of a frame, in the same go as its picture", async (t) => {
    const p = await withStage(t, { width: 800, height: 600 });
    await p.run(() => {
      window.log = [];
      const { renderer } = stage, size = renderer.setSize.bind(renderer), render = renderer.render.bind(renderer);
      renderer.setSize = (...a) => { log.push("size"); size(...a); };
      renderer.render = (...a) => { log.push("draw"); render(...a); };
      new ResizeObserver(() => log.push("told")).observe(document.querySelector("canvas"));
    });
    await pictures(p, 3); await p.run(() => { log.length = 0; });
    await p.size(500, 400); await pictures(p, 5);
    const { log, size, aspect } = await p.run(() => ({ log, size: [stage.renderer.domElement.width, stage.renderer.domElement.height], aspect: stage.camera.aspect }));
    assert.deepEqual(size, [500, 400]);
    assert.equal(aspect, 1.25);
    const at = log.indexOf("size");
    assert.ok(log.lastIndexOf("told", at) >= 0, "after the page said so");
    assert.match(log.slice(at).join(" "), /^size( size)* draw( draw)*$/);      // setPixelRatio sets the size too
  });

  test("stage: time in a hidden tab is not counted", async (t) => {
    const p = await withStage(t), other = await page(t);
    await p.call("Page.bringToFront"); await pictures(p, 2);
    await p.run(() => { frames.length = 0; });
    await other.call("Page.bringToFront"); await sleep(1000);
    assert.equal(await p.run(() => document.visibilityState), "hidden");
    await p.call("Page.bringToFront"); await pictures(p, 5);
    const seen = await p.run(() => frames);
    assert.ok(seen.length > 2);
    assert.ok(Math.max(...seen) < 0.7, `one frame said ${Math.max(...seen)} s`);
  });

  test("stage: when the card lets go of the page it says so once, plainly, even if the card comes back", async (t) => {
    const p = await page(t, { width: 375, height: 667 });
    const seen = await p.run(async () => {
      const { createStage } = await import("/engine/stage.mjs"), { createGpu } = await import("/engine/gpu.mjs");
      const stage = createStage(document.querySelector("canvas")), card = stage.gl.getExtension("WEBGL_lose_context"), wait = (ms) => new Promise((done) => setTimeout(done, ms));
      let frames = 0;
      // the kind of thing a part does: a shader and a target made in a frame, which may be the first after the loss
      stage.frame(() => { frames++; const gpu = createGpu(stage.gl), to = gpu.floatTargets && gpu.target(2, 2); if (to) gpu.run(gpu.program("void main() { result = vec4(1); }"), to); gpu.dispose(); });
      while (frames < 3) await wait(20);
      const before = document.querySelector("[role=alert]");
      card.loseContext(); await wait(200);
      const then = frames;
      card.restoreContext(); await wait(200);
      stage.frame(() => frames++); await wait(100);
      const all = [...document.querySelectorAll("[role=alert]")], box = all[0].getBoundingClientRect();
      const out = { before, went: frames - then, count: all.length, text: all[0].textContent, left: box.left, right: innerWidth - box.right };
      stage.dispose();
      return { ...out, after: document.querySelector("[role=alert]") };
    });
    assert.equal(seen.before, null);
    assert.equal(seen.count, 1);
    assert.match(seen.text, /Reload the page/);
    assert.ok(seen.left >= 0 && seen.right >= 0);
    assert.equal(seen.went, 0, "nothing is drawn after it");
    assert.equal(seen.after, null);
    assert.deepEqual(p.problems, []);
  });

  test("stage: a three.js material shows a target, and freeing it does not upset the card's sums", async (t) => {
    const p = await withStage(t, { width: 64, height: 64 });
    const { seen, error } = await p.run(async () => {
      stage.frame(null);
      const { createGpu } = await import("/engine/gpu.mjs");
      const gpu = createGpu(stage.gl), { gl, scene, camera, renderer } = stage, target = gpu.target(1, 1);
      target.write(new Float32Array([0.2, 0.4, 0.8, 1]));
      const material = new THREE.ShaderMaterial({ depthTest: false, uniforms: { u: { value: stage.texture(target) } },
        vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }", fragmentShader: "uniform sampler2D u; void main() { gl_FragColor = texture2D(u, vec2(0.5)); }" });
      const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
      sheet.frustumCulled = false;
      scene.add(sheet);
      const look = () => { const out = new Uint8Array(4); renderer.render(scene, camera); gl.readPixels(32, 32, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, out); return [...out]; };
      const seen = [look()], twice = gpu.program("uniform vec4 k; void main() { result = k; }");
      gpu.run(twice, target, { k: [1, 0, 0, 1] });
      seen.push(look());
      sheet.removeFromParent(); material.dispose();          // as a part does when it is switched off
      gpu.run(twice, target, { k: [0, 1, 0, 1] });
      look();
      return { seen, error: gl.getError() };
    });
    assert.deepEqual(seen, [[51, 102, 204, 255], [255, 0, 0, 255]]);
    assert.equal(error, 0);
    assert.deepEqual(p.problems, []);
  });

  test("stage: a sky and a camera part take over, and give back what they found when off and on dispose", async (t) => {
    const p = await withStage(t);
    const { looks, errors } = await p.run(async () => {
      const { createWorld } = await import("/engine/world.mjs");
      const { scene, controls, sunLight, skyLight } = stage;
      const look = () => JSON.stringify([scene.background.getHex(), sunLight.color.getHex(), sunLight.intensity, sunLight.position.toArray(), skyLight.intensity, controls.enabled]);
      /** What the contract asks of a part that takes over: take() changes things and gives back the way to undo it. */
      const taker = (phase, take) => {
        let giveBack = take();
        const setOn = (on) => { giveBack?.(); giveBack = on ? take() : null; };
        return { phase, step() {}, draw() {}, setDrawn() {}, setOn, dispose: () => setOn(false) };
      };
      const sky = () => taker("air", () => {
        const was = [scene.background, sunLight.color.clone(), sunLight.intensity, sunLight.position.clone(), skyLight.intensity];
        scene.background = new THREE.Color(0x000010); sunLight.color.set(0x8899ff); sunLight.intensity = 0.1; sunLight.position.set(1, 2, 3); skyLight.intensity = 0.2;
        return () => { scene.background = was[0]; sunLight.color.copy(was[1]); sunLight.intensity = was[2]; sunLight.position.copy(was[3]); skyLight.intensity = was[4]; };
      });
      const cameras = () => taker("view", () => { const was = controls.enabled; controls.enabled = false; return () => { controls.enabled = was; }; });
      const w = window.world = createWorld(), looks = [look()], set = (on) => { w.set("sky", on); w.set("cameras", on); looks.push(look()); };
      w.add("sky", sky()); w.add("cameras", cameras()); looks.push(look());
      set(false); set(true); set(false);
      sunLight.intensity = 3; looks.push(look());            // the page's own change, while they are off
      w.dispose(); looks.push(look());
      const again = createWorld();
      again.add("sky", sky()); again.add("cameras", cameras()); again.dispose(); looks.push(look());
      return { looks, errors: stage.gl.getError() };
    });
    const [bare, taken, off, on, off2, changed, disposed, disposedOn] = looks;
    assert.notEqual(taken, bare);
    assert.deepEqual([off, on, off2], [bare, taken, bare]);
    assert.deepEqual([disposed, disposedOn], [changed, changed], "given back once, and also when disposed of while on");
    assert.equal(errors, 0);
    const start = await where(p);
    await p.down("w", "KeyW"); await pictures(p, 5); await p.up("w", "KeyW");
    assert.ok(moved(start, await where(p)), "the page's own camera flies again");
    assert.deepEqual(p.problems, []);
  });

  test("gpu: a part that steps on the card holds none of it while off, and goes on from its kept state", async (t) => {
    const p = await withGpu(t);
    const { ran, kept, held, shown, error } = await p.run(async () => {
      const { createWorld } = await import("/engine/world.mjs");
      let live = 0;
      const target = () => { const made = gpu.target(2, 2), free = made.dispose; live++; made.dispose = () => { live--; free(); }; return made; };
      const add = gpu.program("uniform sampler2D u; uniform float dt; void main() { result = texelFetch(u, ivec2(gl_FragCoord.xy), 0) + dt * 0.3; }");
      const mix = gpu.program("uniform sampler2D a, b; uniform float blend; void main() { result = mix(texelFetch(a, ivec2(0), 0), texelFetch(b, ivec2(0), 0), blend); }");
      const picture = gpu.target(1, 1);
      let before = target(), after = target(), kept = null;
      const part = {
        phase: "water",
        step(t, dt) { [before, after] = [after, before]; gpu.run(add, after, { u: before, dt }); },
        draw({ blend }) { gpu.run(mix, picture, { a: before, b: after, blend }); },
        setDrawn() {},
        setOn(on) {
          if (on) { before = target(); after = target(); before.write(kept[0]); after.write(kept[1]); kept = null; }
          else { kept = [before.read(), after.read()]; before.dispose(); after.dispose(); }
        },
        dispose() {},
      };
      const run = (pause) => {
        const w = createWorld({ dt: 0.25 });
        w.add("waves", part, { visual: true });
        const start = after.read()[0];
        w.advance(0.875);
        w.draw({});
        const drawn = picture.read()[0];
        let held = null, same = true;
        if (pause) {
          w.set("waves", false); held = live; w.advance(1); w.set("waves", true); w.draw({});
          same = picture.read()[0] === drawn;
        }
        w.advance(0.25); w.draw({});
        return { grew: after.read()[0] - start, held, same };
      };
      const plain = run(false), paused = run(true);
      return { ran: [plain.grew, paused.grew], kept: paused.same, held: paused.held, shown: live, error: gl.getError() };
    });
    assert.ok(Math.abs(ran[0] - 0.3) < 1e-6 && Math.abs(ran[1] - 0.3) < 1e-6, `four steps grew it by ${ran}`);
    assert.deepEqual({ kept, held, shown, error }, { kept: true, held: 0, shown: 2, error: 0 });
    assert.deepEqual(p.problems, []);
  });

  // ---- settings-panel.mjs ----
  test("settings: one button at the bottom left, worked by keyboard alone, at desktop and phone width", async (t) => {
    for (const options of [{ width: 1280, height: 800 }, { width: 375, height: 700, calm: true }]) {
      const p = await page(t, options);
      await p.run(async () => {
        const { createSettingsPanel } = await import("/engine/settings-panel.mjs");
        window.said = [];
        createSettingsPanel([]);
        window.none = document.querySelectorAll("button").length;
        window.panel = createSettingsPanel([["water", "ripples", true], ["ground", "hill", false], ["water", "foam", true]]
          .map(([group, name, on]) => ({ group, name, on, change: (to) => said.push([name, to]) })));
      });
      const now = () => p.run(() => {
        const dialog = document.querySelector("[role=dialog]"), button = document.querySelector("[aria-haspopup=dialog]"), on = document.activeElement;
        return { open: !dialog.hidden, told: button.getAttribute("aria-expanded"), focus: on === button ? "button" : on.type === "checkbox" ? on.closest("label").textContent : on.tagName };
      });
      assert.equal(await p.run(() => none), 0, "no switches, no button");
      const box = await p.run(() => { const r = document.querySelector("[aria-haspopup=dialog]").getBoundingClientRect(); return [r.left, innerHeight - r.bottom]; });
      assert.deepEqual(box, [12, 12]);
      await p.press("Tab");
      assert.deepEqual(await now(), { open: false, told: "false", focus: "button" });
      await p.press("Enter");
      assert.deepEqual(await now(), { open: true, told: "true", focus: "ripples" });
      const fits = await p.run(() => { const r = document.querySelector("[role=dialog]").getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && document.documentElement.scrollWidth <= innerWidth; });
      assert.ok(fits);
      await p.press(" ", "Space"); await p.press("Tab"); await p.press(" ", "Space");
      assert.deepEqual(await p.run(() => said), [["ripples", false], ["foam", false]]);
      assert.deepEqual(await p.run(() => [...document.querySelectorAll("legend")].map((l) => l.textContent)), ["water", "ground"]);
      await p.press("Escape");
      assert.deepEqual(await now(), { open: false, told: "false", focus: "button" });
      await p.press("Enter");
      await p.drag([options.width - 20, 20], [options.width - 20, 20]);
      assert.equal((await now()).open, false, "a click outside closes it");
      await p.run(() => panel.dispose());
      assert.equal(await p.run(() => document.querySelectorAll("button, style ~ button, .ts-settings").length), 0);
      assert.deepEqual(p.problems, []);
    }
  });
});
