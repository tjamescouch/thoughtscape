// What owl/components/view.md says of binoculars, building surfaces, soft shadows, sharper pixels and vr, in a real
// Chrome. The headset is engine/test/headset.mjs, which is not there: nothing here can ask a real one for anything.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser } from "./browser.mjs";
import { camerasPage } from "./cameras-page.mjs";
import { standInHeadset } from "./headset.mjs";

const NO_HEADSET = `Object.defineProperty(navigator, "xr", { configurable: true, value: { isSessionSupported: async () => HAS, requestSession: async () => { window.askedReal = true; throw new Error("nothing may ask"); } } });`;

let browser;
describe("binoculars, surfaces, shadows and a headset", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());
  const page = (t, query, how = {}) => camerasPage(browser, t, query, { width: 320, height: 200, before: NO_HEADSET.replace("HAS", String(Boolean(how.has))), ...how });

  test("binoculars bring what is in the middle four times nearer by a melting cut, and say what it is", async (t) => {
    const p = await page(t, "?camera=orbit", { width: 375, height: 667 });
    const state = () => p.run(() => { pass(90); const s = cameras.sight(world.t); return { fov: stage.camera.fov, power: cameras.power, says: document.querySelector(".ts-binoculars p").textContent, up: document.querySelector(".ts-binoculars").classList.contains("up"), sight: s, box: document.querySelector(".ts-binoculars p").getBoundingClientRect().toJSON() }; });
    const was = await state();
    assert.equal(was.up, false);
    await p.press("b", "KeyB");
    const step = await p.run(() => { cameras.magnify(1); tick(); const a = photo(); cameras.magnify(4); tick(); const b = photo(); return differ(a, b); });
    assert.ok(step < 2, `the first picture differs by ${step}`);
    const near = await state(), tan = (d) => Math.tan(d * Math.PI / 360);
    assert.ok(near.up && near.power === 4 && Math.abs(tan(was.fov) / tan(near.fov) - 4) < 1e-6, JSON.stringify(near));
    assert.match(near.says, new RegExp(`^${Math.round(near.sight.range)} m · bearing \\d+° · (no wind across|wind [\\d.]+ m/s to the (left|right))$`));
    assert.ok(near.box.left >= 0 && near.box.right <= 375);
    for (const key of ["3", "4"]) {
      await p.press(key, `Digit${key}`);
      assert.equal((await state()).power, 1, "a camera that goes along with something has none, or it flashes");
    }
    await p.press("2", "Digit2");
    assert.equal((await state()).power, 4);
    const fly = async () => { const at = () => p.run(() => { pass(30); return stage.camera.position.toArray(); }), a = await at(); await p.down("d", "KeyD"); const b = await at(); await p.up("d", "KeyD"); return Math.hypot(...a.map((v, i) => v - b[i])); };
    const slow = await fly();
    await p.press("Escape", "Escape");
    const back = await state();
    assert.ok(!back.up && back.fov === was.fov);
    const quick = await fly();
    assert.ok(slow > 0.01 && slow < quick / 12, `${slow} m, and ${quick} m without: what goes by would flash`);
    assert.deepEqual(p.problems, []);
  });

  test("a surface is drawn in metres on a wall of any size, meets itself without a seam, and gives its pictures back", async (t) => {
    const p = await page(t, "?camera=orbit");
    const seen = await p.run(async () => {
      const THREE = await import("three"), { buildingSurface, SURFACES } = await import("/engine/materials.mjs"), { renderer } = stage;
      const target = new THREE.WebGLRenderTarget(256, 256), camera = new THREE.OrthographicCamera(-4, 4, 4, -4, 0.1, 50), out = {};
      camera.position.z = 20;
      const shoot = (mesh) => {
        const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(0xffffff, 3), px = new Uint8Array(4 * 256 * 256);
        sun.position.set(-1, 1, 1); scene.add(mesh, sun, new THREE.AmbientLight(0xffffff, 1));
        renderer.setRenderTarget(target); renderer.render(scene, camera); renderer.readRenderTargetPixels(target, 0, 0, 256, 256, px); renderer.setRenderTarget(null);
        return px;
      };
      const before = renderer.info.memory.textures;
      for (const kind of SURFACES) {
        const material = buildingSurface(stage, kind, 9), twin = buildingSurface(stage, kind, 9), textures = renderer.info.memory.textures;
        const whole = new THREE.Mesh(new THREE.BoxGeometry(8, 8, 2), material), scaled = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), twin), instanced = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), twin, 1);
        scaled.scale.set(8, 8, 2); instanced.setMatrixAt(0, new THREE.Matrix4().makeScale(8, 8, 2));
        const a = shoot(whole), b = shoot(scaled), c = shoot(instanced), third = buildingSurface(stage, kind, 10), other = shoot(new THREE.Mesh(whole.geometry, third));
        const plain = shoot(new THREE.Mesh(whole.geometry, new THREE.MeshStandardMaterial()));
        let light = 0, spread = 0;
        for (let i = 0; i < a.length; i += 4) light += a[i + 1]; light /= a.length / 4;
        for (let i = 0; i < a.length; i += 4) spread += (a[i + 1] - light) ** 2;
        out[kind] = { scaled: differ(a, b), instanced: differ(a, c), other: differ(a, other), plain: differ(a, plain), light, spread: Math.sqrt(spread / a.length * 4), textures };
        material.dispose(); material.dispose();
        out[kind].shared = differ(b, shoot(scaled));        // the other one still has its pictures
        twin.dispose(); third.dispose(); instanced.dispose();
      }
      let unknown; try { buildingSurface(stage, "straw"); } catch (e) { unknown = e.message; }
      // side by side at the edge of a tile and in its middle: a seam would stand out there
      const { glsl } = await import("/engine/gen/materials.glsl.mjs"), js = await import("/engine/gen/materials.mjs"), seams = [];
      for (const kind of SURFACES) for (const part of ["height", "du", "dv"]) for (let i = 0; i < 40; i++) { const a = i / 6, f = js[`${kind}_${part}`]; seams.push(Math.abs(f(0, a, 1) - f(2 * Math.PI, a, 1)), Math.abs(f(a, 0, 1) - f(a, 2 * Math.PI, 1))); }
      return { out, unknown, seam: Math.max(...seams), kept: renderer.info.memory.textures - before };
    });
    t.diagnostic(JSON.stringify(seen));
    for (const [kind, s] of Object.entries(seen.out)) {
      assert.ok(s.scaled < 0.05 && s.instanced < 0.05, `${kind}: a scaled wall differs by ${s.scaled}, one of many by ${s.instanced}`);
      assert.ok(s.other > 0.05 && s.plain > 5 && s.spread > 3, `${kind}: ${JSON.stringify(s)}`);
    }
    for (const [kind, s] of Object.entries(seen.out)) assert.equal(s.shared, 0, kind);
    assert.equal(seen.kept, 1, "only the picture this test draws into is left");
    assert.ok(seen.seam < 1e-6, `${seen.seam}`);
    assert.match(seen.unknown, /no surface called straw; there are concrete, block/);
    assert.deepEqual(p.problems, []);
  });

  test("soft shadows and sharper pixels are there on request, and leave no trace after", async (t) => {
    const p = await page(t, "?camera=orbit");
    const seen = await p.run(() => {
      pass(100);
      world.advance = () => {};                            // so that only the shadows change
      const { stage: s } = window, light = (a) => a.reduce((x, y) => x + y, 0) / a.length, size = () => [s.gl.drawingBufferWidth, s.gl.drawingBufferHeight];
      const shot = () => { tick(); tick(); return photo(); };
      const plain = shot(), textures = s.renderer.info.memory.textures, sun = s.sunLight.position.toArray();
      s.setEffect("softShadows", true);
      const shaded = shot(), during = s.sunLight.position.toArray();
      let darker = 0, lighter = 0;
      for (let i = 0; i < plain.length; i += 4) { const d = shaded[i + 1] - plain[i + 1]; if (d < -12) darker++; if (d > 12) lighter++; }
      const was = s.setEffect("softShadows", false), again = shot(), small = size();
      s.setEffect("sharp", true); tick(); const large = size();
      s.setEffect("sharp", false); tick();
      let unknown; try { s.setEffect("rain", true); } catch (e) { unknown = e.message; }
      return { darker: darker / plain.length * 4, lighter: lighter / plain.length * 4, back: differ(plain, again), was, moved: differ(sun, during), kept: s.renderer.info.memory.textures - textures, small, large, end: size(), unknown };
    });
    t.diagnostic(JSON.stringify(seen));
    assert.ok(seen.darker > 0.01 && seen.darker < 0.2 && seen.lighter < 0.001, JSON.stringify(seen));
    assert.ok(seen.back < 0.01 && seen.was === true && seen.moved === 0 && seen.kept <= 0, JSON.stringify(seen));
    assert.deepEqual(seen.large, seen.small.map((v) => 1.5 * v));
    assert.deepEqual(seen.end, seen.small);
    assert.match(seen.unknown, /no effect called rain/);
    assert.deepEqual(p.problems, []);
  });

  test("with no headset there is no switch for one, and nobody is asked", async (t) => {
    const p = await page(t, "");
    const seen = await p.run(async () => { tick(); return { supported: await vr.supported(), switches: [...document.querySelectorAll(".ts-settings label")].map((l) => l.textContent), asked: Boolean(window.askedReal) }; });
    assert.deepEqual(seen, { supported: false, asked: false, switches: ["a director films", "binoculars", "clouds", "soft shadows", "sharper pixels"] });
  });

  for (const floor of [true, false]) test(`a headset ${floor ? "that knows the floor" : "that does not"}: in by the switch, about by a pinch, out by two fingertips, and all is as it was`, async (t) => {
    const p = await page(t, "?camera=orbit", { has: true });
    await p.run(standInHeadset, { floor });
    const seen = await p.run(async () => {
      const wait = () => new Promise((f) => setTimeout(f, 20)), show = (n, seconds = 1 / 72) => pass(n, seconds, (dt) => headset.show(dt));
      const state = () => ({ at: stage.camera.position.toArray(), fov: stage.camera.fov, clouds: world.isDrawn("clouds"), on: world.isOn("clouds"), shadows: stage.sunLight.castShadow, size: [stage.gl.drawingBufferWidth, stage.gl.drawingBufferHeight], name: cameras.name });
      pass(100);
      stage.setEffect("softShadows", true); tick();
      const before = state(), box = [...document.querySelectorAll(".ts-settings label")].find((l) => l.textContent === "in a headset").querySelector("input");
      const supported = await vr.supported(), askedBefore = headset.asked;
      box.click(); await wait(); await wait();
      show(5);
      const inside = { ...state(), on: vr.on, asked: headset.asked }, eyes = headset.eyes(), spread = (a) => { const m = a.reduce((x, y) => x + y, 0) / a.length; return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / a.length); };
      const pictures = { left: spread(eyes[0]), right: spread(eyes[1]), apart: differ(eyes[0], eyes[1]) };
      // the head moves half a metre up and turns, and the camera with it, and nothing else does
      headset.head.y += 0.5; headset.turn = [0.4, -0.3]; show(4);
      const nod = { by: stage.camera.position.y - inside.at[1], up: stage.camera.up.toArray(), tilt: stage.camera.matrixWorld.elements[1] };
      headset.head.y -= 0.5; headset.turn = [0, 0]; show(4);
      // the left hand pinches, and goes 25 cm ahead
      const hand = (x, y, z, pinch) => ({ wrist: [x, y, z], "index-finger-tip": [x, y + 0.1, z - 0.1], "thumb-tip": [x + (pinch ? 0.01 : 0.08), y + 0.1, z - 0.1] });
      const h = headset.head.y - 0.4, from = stage.camera.position.clone(), way = stage.camera.getWorldDirection(from.clone());
      headset.hands = { left: hand(-0.2, h, -0.3, true) }; show(3);
      headset.hands = { left: hand(-0.2, h, -0.55, true) }; show(30, 1 / 15);
      const went = stage.camera.position.clone().sub(from), flat = way.clone().setY(0).normalize();
      const ahead = went.dot(flat), side = Math.abs(went.x * flat.z - went.z * flat.x), rose = Math.abs(went.y);
      // the right hand pinches and sinks, for long
      headset.hands = { right: hand(0.2, h, -0.3, true) }; show(3);
      headset.hands = { right: hand(0.2, h - 0.3, -0.3, true) };
      headset.head.y += 0.5;                               // so tall that their height decides, not what every camera keeps
      let low = Infinity, beneath = 0;
      pass(480, 1 / 15, (dt) => { headset.show(dt); const c = stage.camera.position, over = c.y - Math.max(solid.height(c.x, c.z), sea.surface(c.x, c.z)); low = Math.min(low, over); if (over < 0) beneath++; });
      headset.head.y -= 0.5; show(2);
      headset.lost = true; show(10); headset.lost = false;
      headset.hands = {}; show(80);
      const rest = stage.camera.position.clone(); show(72);
      const drift = rest.distanceTo(stage.camera.position);
      // fingertips together
      const tip = { ...hand(-0.05, h, -0.3, false), "index-finger-tip": [0, h, -0.4] }, other = { ...hand(0.05, h, -0.3, false), "index-finger-tip": [0.02, h, -0.4] };
      headset.hands = { left: tip, right: other }; show(30); const still = vr.on; show(10); await wait();
      const out = { on: vr.on, box: box.checked, session: headset.session };
      pass(100);
      return { supported, askedBefore, before, inside, pictures, nod, ahead, side, rose, low, beneath, drift, still, out, after: state() };
    });
    t.diagnostic(JSON.stringify({ ...seen, before: undefined, after: undefined }));
    assert.ok(seen.supported && seen.askedBefore === 0 && seen.inside.asked === 1 && seen.inside.on);
    assert.ok(Math.hypot(...seen.inside.at.map((v, i) => v - seen.before.at[i])) < 0.1, `it begins at ${seen.inside.at}, where the camera was at ${seen.before.at}`);
    assert.ok(!seen.inside.clouds && !seen.inside.shadows && seen.after.clouds && seen.after.shadows);
    assert.ok(seen.pictures.left > 10 && seen.pictures.right > 10 && seen.pictures.apart > 0.01 && seen.pictures.apart < 20, JSON.stringify(seen.pictures));
    assert.ok(Math.abs(seen.nod.by - 0.5) < 0.01 && Math.abs(seen.nod.tilt) < 1e-6, JSON.stringify(seen.nod));
    assert.ok(seen.ahead > 10 && seen.side < 0.05 * seen.ahead && seen.rose < 1, JSON.stringify([seen.ahead, seen.side, seen.rose]));
    assert.ok(seen.beneath === 0 && Math.abs(seen.low - (floor ? 2.2 : 2.1)) < 0.05, `at the lowest ${seen.low} m`);
    assert.ok(seen.drift < 0.05, `it drifts ${seen.drift} m`);
    assert.ok(seen.still && !seen.out.on && !seen.out.box && seen.out.session === null);
    for (const k of ["fov", "size", "name", "on"]) assert.deepEqual(seen.after[k], seen.before[k], k);
    assert.ok(Math.hypot(...seen.after.at.map((v, i) => v - seen.before.at[i])) < 1e-3);
    assert.equal(await p.run(() => Boolean(window.askedReal)), false);
    assert.deepEqual(p.problems, []);
  });

  test("somebody who says no stays where they are", async (t) => {
    const p = await page(t, "?camera=chase", { has: true });
    await p.run(standInHeadset, { refuse: true });
    const seen = await p.run(async () => {
      const no = await vr.enter().then(() => "yes", (e) => e.message);
      pass(90);
      return { no, on: vr.on, xr: stage.renderer.xr.enabled, clouds: world.isDrawn("clouds"), name: cameras.name };
    });
    assert.deepEqual(seen, { no: "they said no", on: false, xr: false, clouds: true, name: "chase" });
    assert.deepEqual(p.problems, []);
  });
});
