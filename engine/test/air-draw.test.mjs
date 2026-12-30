// What owl/components/air-and-sky.md says of what is drawn, in a real Chrome.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { noChrome, openBrowser, sleep } from "./browser.mjs";

let browser;
describe("sky, clouds, grass and streamers, drawn", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); });
  after(() => browser?.close());

  async function bare(t) {
    const p = await browser.open({ width: 320, height: 200 });
    t.after(() => p.close());
    await p.run(async () => {
      window.THREE = await import("three");
      for (const m of ["stage", "air", "clouds", "sky-draw", "grass", "biomes", "random", "world"]) Object.assign(window, await import(`/engine/${m}.mjs`));
      window.stage = createStage(document.querySelector("canvas"));
      const hill = (x, z) => 80 * Math.exp(-(x * x + z * z) / 90000);
      window.ground = { height: hill, gradX: (x, z) => -x / 45000 * hill(x, z), gradZ: (x, z) => -z / 45000 * hill(x, z), version: 0 };
      stage.camera.position.set(-420, 110, 560); stage.controls.target.set(0, 180, 0); stage.controls.update();
      window.photo = (t, ...parts) => {
        for (const part of parts) part.draw({ t, blend: 1, camera: stage.camera });
        stage.renderer.render(stage.scene, stage.camera);
        const { width, height } = stage.renderer.domElement, out = new Uint8Array(width * height * 4);
        stage.gl.readPixels(0, 0, width, height, stage.gl.RGBA, stage.gl.UNSIGNED_BYTE, out);
        return out;
      };
      window.differ = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
      window.held = () => ({ ...stage.renderer.info.memory });
      window.lights = () => { const { sunLight: a, skyLight: b, scene } = stage; return JSON.stringify([a.position, a.color, a.intensity, b.color, b.groundColor, b.intensity, scene.background, scene.fog, scene.children.length]); };
    });
    return p;
  }

  test("sky: it takes over the stage's light and gives every value back, off and disposed of", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const was = lights(), sky = makeSky(stage, { biome: biome("beach"), hour: 17 }), taken = lights();
      sky.setOn(false); const off = lights();
      sky.setOn(true); const again = lights();
      sky.setDrawn(false); const hidden = lights();
      sky.dispose();
      return { changed: was !== taken, off: off === was, again: again === taken, hidden: hidden === taken, gone: lights() === was };
    });
    assert.deepEqual(r, { changed: true, off: true, again: true, hidden: true, gone: true });
    assert.deepEqual(p.problems, []);
  });

  test("sky and air agree on an hour set while the sky is on, off or hidden, or before the first step", async (t) => {
    const p = await bare(t);
    const rows = await p.run(() => {
      const out = [];
      for (const how of ["on", "off", "hidden"]) for (const before of [0, 150]) {
        const world = createWorld({ ground, maxSteps: Infinity }), day = { hour: 3, dayLength: 600 };
        const air = world.add("air", makeAir({ ground, w0: 0, wz0: 0, swirl: 0, ...day })), sky = world.add("sky", makeSky(stage, { biome: biome("beach"), ...day }), { visual: true });
        const put = (on) => { if (how === "off") world.set("sky", on); if (how === "hidden") world.setDrawn("sky", on); };
        put(false);
        world.advance(before); air.setHour(12); sky.setHour(12); world.advance(50);                            // two hours
        put(true);
        const s = sky.sun(world.t, []), high = ground.height(80, 0) + 90, should = makeAir({ ground, w0: 0, wz0: 0, swirl: 0, hour: 14 });
        out.push({ how, before, sky: Math.hypot(...s.map((v, i) => v - sunAt(14, [])[i])), air: Math.abs(air.rise(80, high, 0, world.t) - should.rise(80, high, 0, world.t)) });
        world.dispose();
      }
      return out;
    });
    for (const r of rows) assert.ok(r.sky < 1e-9 && r.air < 1e-9, JSON.stringify(r));
  });

  test("sky: the light comes from where the sun is, none of it from below, and the moon has the night", async (t) => {
    const p = await bare(t);
    const rows = await p.run(() => {
      const sky = makeSky(stage, { biome: biome("beach"), hour: 0, dayLength: 240 }), out = [];
      const see = (time) => {
        sky.draw({ t: time, camera: stage.camera });
        const s = sky.sun(time, []), d = stage.sunLight.position.clone().sub(stage.sunLight.target.position).normalize(), moon = stage.scene.children.find((o) => o.isDirectionalLight && o !== stage.sunLight);
        out.push({ hour: time / 10, dot: d.x * s[0] + d.y * s[1] + d.z * s[2], up: s[1], sun: stage.sunLight.intensity, moon: moon.intensity, sky: stage.skyLight.intensity });
      };
      for (let time = 0; time < 240; time += 5) see(time);
      sky.setEffect("day", false);
      see(0);
      return { rows: out, fixed: Math.hypot(...sky.sun(0, []).map((v, i) => v - DAYLIGHT[i])) };
    });
    assert.equal(rows.fixed, 0, "without day and night it is the daylight of a bare stage");
    for (const r of rows.rows) {
      assert.ok(r.dot > 0.999999, `hour ${r.hour}`);
      if (r.up <= 0) assert.equal(r.sun, 0, `hour ${r.hour}`);
      assert.ok(r.sky > 0.25);
    }
    assert.ok(rows.rows[24].sun > 4 && rows.rows[24].moon === 0 && rows.rows[0].moon > 0.9);
    assert.ok(rows.rows.at(-1).sun > 4);
  });

  test("sky: the hour can be set, and the six biomes, the hours and every effect each look different", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const out = { biomes: [], hours: [], effects: {} };
      const pictures = BIOME_NAMES.map((name) => { const sky = makeSky(stage, { biome: biome(name), hour: 11 }), shot = photo(0, sky); sky.dispose(); return shot; });
      pictures.forEach((a, i) => pictures.slice(i + 1).forEach((b) => out.biomes.push(differ(a, b))));
      const sky = makeSky(stage, { biome: biome("arctic"), hour: 11 });
      const at = [2, 6.2, 11, 17.7].map((h) => { sky.setHour(h); return photo(0, sky); });
      at.forEach((a, i) => at.slice(i + 1).forEach((b) => out.hours.push(differ(a, b))));
      sky.setHour(0);
      const all = photo(0, sky);
      for (const name of ["day", "stars", "aurora", "haze"]) {
        sky.setEffect(name, false); const without = differ(all, photo(0, sky));
        sky.setEffect(name, true); out.effects[name] = [without, differ(all, photo(0, sky))];
      }
      let refused = false; try { sky.setEffect("rain", true); } catch { refused = true; }
      sky.dispose();
      return { ...out, refused };
    });
    for (const d of r.biomes) assert.ok(d > 3, `two biomes differ by ${d}`);
    for (const d of r.hours) assert.ok(d > 3, `two hours differ by ${d}`);
    for (const [name, [without, back]] of Object.entries(r.effects)) assert.ok(without > 0.004 && back === 0, `${name}: ${without}, then ${back}`);
    assert.ok(r.refused);
    assert.deepEqual(p.problems, []);
  });

  test("sky: in all six biomes the ground dims evenly from noon to night, and no hour is darker than midnight", async (t) => {
    const p = await bare(t);
    const days = await p.run(() => {
      // a hill in the colours the terrain part gives its ground: black sand lightened to 0.34, and some leaf. it is one colour, so that only light shows its shape
      const land = new THREE.PlaneGeometry(1600, 1600, 120, 120).rotateX(-Math.PI / 2), at = land.attributes.position, out = {};
      for (let i = 0; i < at.count; i++) at.setY(i, ground.height(at.getX(i), at.getZ(i)) + 12 * Math.sin(at.getX(i) / 25) * Math.cos(at.getZ(i) / 30));
      land.computeVertexNormals();
      stage.camera.position.set(-260, 210, 420); stage.controls.target.set(0, 30, 0); stage.controls.update();
      for (const name of BIOME_NAMES) {
        const colours = biome(name), light = Math.max(1, 0.34 / Math.max(...colours.sand));
        const sand = new THREE.Color().setRGB(...colours.sand.map((v) => v * light), THREE.SRGBColorSpace), leaf = new THREE.Color().setRGB(...colours.leaf, THREE.SRGBColorSpace);
        const mesh = new THREE.Mesh(land, new THREE.MeshStandardMaterial({ color: sand.lerp(leaf, 0.3), roughness: 0.95 })), sky = makeSky(stage, { biome: colours, hour: 0 });
        stage.scene.add(mesh);
        out[name] = [];
        for (let hour = 0; hour <= 24; hour += 0.25) {
          sky.setHour(hour);
          const shot = photo(0, sky), n = 320 * 66 * 4;      // the lower third, which is all ground
          let sum = 0, square = 0;
          for (let i = 0; i < n; i += 4) { const v = (shot[i] + shot[i + 1] + shot[i + 2]) / 3; sum += v; square += v * v; }
          const mean = sum / (n / 4);
          out[name].push([hour, mean, Math.sqrt(square / (n / 4) - mean * mean)]);
        }
        sky.dispose(); stage.scene.remove(mesh); mesh.material.dispose();
      }
      return out;
    });
    for (const [name, day] of Object.entries(days)) {
      const midnight = day[0][1];
      let lowest = Infinity;
      for (const [hour, mean, spread] of day) {
        assert.ok(mean > midnight - 2, `${name} at ${hour}: ${mean} of 255, against ${midnight} at midnight`);
        assert.ok(mean > 15 && spread > 1, `${name} at ${hour}: ${mean}, give or take ${spread}, is too dark to see shapes in`);
        if (hour < 12) continue;
        assert.ok(mean < lowest + 4, `${name} grows lighter again at ${hour}: ${mean} after ${lowest}`);
        lowest = Math.min(lowest, mean);
      }
      day.slice(1).forEach(([hour, mean], i) => assert.ok(Math.abs(mean - day[i][1]) < 12, `${name} jumps from ${day[i][1]} to ${mean} at ${hour}`));
    }
    assert.deepEqual(p.problems, []);
  });

  test("clouds: a picture drawn after every step is the one drawn once at the end", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground, w0: 12 }).wind, sun = (t, out) => sunAt(12, out), make = () => makeClouds(stage, { wind, ground, sun, random: makeRandom(4) });
      stage.scene.background = new THREE.Color(0.05, 0.12, 0.3);
      const often = make();
      for (let n = 0; n < 60 * 7; n++) { often.step(n / 60, 1 / 60); often.draw({ t: (n + 1) / 60, blend: 1, camera: stage.camera }); }
      const a = photo(7, often);
      often.dispose();
      const once = make();
      for (let n = 0; n < 60 * 7; n++) once.step(n / 60, 1 / 60);
      const b = photo(7, once);
      once.dispose();
      return { apart: differ(a, b), there: differ(b, photo(7)) };
    });
    assert.ok(r.there > 1 && r.apart === 0, JSON.stringify(r));
  });

  test("clouds: drawn, with depth and without, and their shade is on the ground under them", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground }).wind, sun = (t, out) => sunAt(12, out);
      stage.scene.background = new THREE.Color(0.05, 0.12, 0.3);
      const clear = photo(0), clouds = makeClouds(stage, { wind, ground, sun, random: makeRandom(4) });
      for (let i = 0; i < 180; i++) clouds.step(i / 60, 1 / 60);
      const deep = photo(3, clouds);
      clouds.setEffect("depth", false); const flat = photo(3, clouds);
      clouds.setEffect("layers", false); const none = photo(3, clouds), noShade = clouds.shade(0, 0);
      clouds.setEffect("layers", true); clouds.setEffect("depth", true); const back = photo(3, clouds);
      const shades = [], over = [], s = sunAt(12, []);
      for (let x = -4000; x <= 4000; x += 400) for (let z = -4000; z <= 4000; z += 400) {
        const far = (390 - ground.height(x, z)) / s[1];
        shades.push(clouds.shade(x, z)); over.push(clouds.grid.water(0, x + s[0] * far, z + s[2] * far));
      }
      clouds.setEffect("shadows", false); const lit = clouds.shade(0, 800);
      const n = shades.length, a = shades.reduce((x, y) => x + y) / n, b = over.reduce((x, y) => x + y) / n;
      let ab = 0, aa = 0, bb = 0; shades.forEach((v, i) => { ab += (v - a) * (over[i] - b); aa += (v - a) ** 2; bb += (over[i] - b) ** 2; });
      return { deep: differ(clear, deep), flat: differ(deep, flat), none: differ(clear, none), back: differ(deep, back), noShade, lit, least: Math.min(...shades), most: Math.max(...shades), together: ab / Math.sqrt(aa * bb) };
    });
    assert.ok(r.deep > 2 && r.flat > 1 && r.none === 0 && r.back === 0, JSON.stringify(r));
    assert.ok(r.noShade === 0 && r.lit === 0 && r.least === 0 && r.most > 0.9 && r.most <= 1 && r.together > 0.85, JSON.stringify(r));
    assert.deepEqual(p.problems, []);
  });

  test("grass: each tuft bends by the wind at that tuft", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground, w0: 6 }).wind, grass = makeGrass(stage, { ground, wind, biome: biome("jungle"), count: 1500, random: makeRandom(4) });
      let worst = 0; const leans = [];
      for (let n = 0; n < 200; n++) {
        grass.step(n / 60, 1 / 60);
        if (n % 40 !== 39) continue;
        for (let i = 0; i < grass.count; i++) {
          const a = grass.tuft(i, (n + 1) / 60), b = wind(a.x, ground.height(a.x, a.z) + 1, a.z, (n + 1) / 60, []);
          worst = Math.max(worst, Math.hypot(a.wind[0] - b[0], a.wind[1] - b[2])); leans.push(a.lean);
        }
      }
      const gone = [], still = photo(2, grass);
      const calm = makeGrass(stage, { ground, wind: (x, y, z, t, out) => { out[0] = out[1] = out[2] = 0; return out; }, biome: biome("jungle"), count: 1500, random: makeRandom(4) });
      calm.step(0, 1 / 60); grass.dispose();
      return { count: grass.count, worst, least: Math.min(...leans), most: Math.max(...leans), bent: differ(still, photo(2, calm)) };
    });
    assert.ok(r.count > 700);
    assert.ok(r.worst < 0.05, `a tuft's wind is off by ${r.worst} m/s`);
    assert.ok(r.most > 2 * r.least && r.most < 1.2, `leans from ${r.least} to ${r.most} rad`);
    assert.ok(r.bent > 0.02, `${r.bent}`);
    assert.deepEqual(p.problems, []);
  });

  test("grass: none where leaves would be red, half as much in the cold as in the green", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground }).wind, count = {}, level = { ...ground, height: () => 20, gradX: () => 0, gradZ: () => 0 }, clear = photo(0);
      for (const name of BIOME_NAMES) {
        const grass = makeGrass(stage, { ground: level, wind, biome: biome(name), count: 1000, random: makeRandom(4) });
        for (let n = 0; n < 30; n++) grass.step(n / 60, 1 / 60);
        count[name] = [grass.count, differ(clear, photo(0.5, grass)) > 0];
        grass.setOn(false); grass.setOn(true); grass.dispose();
      }
      return count;
    });
    assert.deepEqual(r, { beach: [1000, true], desert: [300, true], jungle: [1000, true], volcanic: [r.volcanic[0], true], arctic: [520, true], martian: [0, false] });
    assert.ok(r.volcanic[0] >= 300);
    assert.deepEqual(p.problems, []);
  });

  test("grass: it stands on the ground after an edit, and after a time off it asks the wind anew", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground, w0: 6 }).wind, dug = { ...ground, version: 0 }, grass = makeGrass(stage, { ground: dug, wind, biome: biome("jungle"), count: 600, random: makeRandom(4) });
      const m = new THREE.Matrix4(), off = () => { let most = 0; const mesh = stage.scene.getObjectByName("grass"); for (let i = 0; i < grass.count; i++) { mesh.getMatrixAt(i, m); most = Math.max(most, Math.abs(m.elements[13] + 0.08 - dug.height(m.elements[12], m.elements[14]))); } return most; };
      const run = (from, steps) => { for (let n = 0; n < steps; n++) grass.step(from + n / 60, 1 / 60); };
      run(0, 30);
      const before = off();
      dug.height = (x, z) => ground.height(x, z) - 5; dug.version++;
      const unmoved = off();
      run(0.5, 1);
      const after = off();
      grass.setOn(false);
      dug.height = (x, z) => ground.height(x, z) + 3; dug.version++;
      grass.setOn(true);
      run(100, 24);
      let worst = 0, changed = 0;
      for (let i = 0; i < grass.count; i++) {
        const a = grass.tuft(i, 100.4), w = (t) => wind(a.x, dug.height(a.x, a.z) + 1, a.z, t, []), b = w(100.4), old = w(0.5);
        worst = Math.max(worst, Math.hypot(a.wind[0] - b[0], a.wind[1] - b[2])); changed = Math.max(changed, Math.hypot(old[0] - b[0], old[2] - b[2]));
      }
      return { before, unmoved, after, again: off(), worst, changed };
    });
    assert.ok(r.before < 1e-3 && r.unmoved > 4 && r.after < 1e-3 && r.again < 1e-3, JSON.stringify(r));
    assert.ok(r.worst < 0.05 && r.changed > 0.5, JSON.stringify(r));
  });

  test("streamers: they move at the speed of the air", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground, w0: 6 }).wind, streamers = makeStreamers(stage, { wind, ground, count: 400, random: makeRandom(4) });
      let worst = 0, ratio = 0, n = 0;
      for (let k = 0; k < 600; k++) {
        streamers.step(k / 60, 1 / 60);
        for (let i = 0; i < 400; i++) {
          const v = [0, 1, 2].map((j) => (streamers.head[3 * i + j] - streamers.was[3 * i + j]) * 60);
          if (v.every((x) => x === 0) || Math.hypot(...v) > 100) continue;                                  // it has just begun again
          const w = wind(...streamers.was.subarray(3 * i, 3 * i + 3), k / 60, []);
          worst = Math.max(worst, Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2])); ratio += Math.hypot(...v) / Math.hypot(...w); n++;
        }
      }
      return { worst, ratio: ratio / n, seen: differ(photo(10), photo(10, streamers)), below: [...Array(400).keys()].filter((i) => streamers.head[3 * i + 1] < ground.height(streamers.head[3 * i], streamers.head[3 * i + 2])).length };
    });
    assert.ok(Math.abs(r.ratio - 1) < 0.002, `they go ${r.ratio} times as fast as the air`);
    assert.ok(r.worst < 0.25, `one is off by ${r.worst} m/s`);
    assert.equal(r.below, 0, "none is in the ground");
    assert.deepEqual(p.problems, []);
  });

  test("while they are off they draw nothing and hold no card memory, and they come back as they were", async (t) => {
    const p = await bare(t);
    const r = await p.run(() => {
      const wind = makeAir({ seed: 2, ground }).wind, sun = (t, out) => sunAt(15, out), clear = photo(0), out = {};
      const made = {
        sky: () => makeSky(stage, { biome: biome("beach"), hour: 15 }), clouds: () => makeClouds(stage, { wind, ground, sun, random: makeRandom(4) }),
        grass: () => makeGrass(stage, { ground, wind, biome: biome("beach"), count: 900, random: makeRandom(4) }), streamers: () => makeStreamers(stage, { wind, ground, random: makeRandom(4) }),
      };
      for (const [name, make] of Object.entries(made)) {
        const none = held(), part = make();
        for (let i = 0; i < 150; i++) part.step(i / 60, 1 / 60);
        const on = photo(2.5, part), holds = held();
        part.setDrawn(false); const hidden = differ(clear, photo(2.5)); part.setDrawn(true);
        part.setOn(false); const off = photo(2.5), free = held();
        part.setOn(true); const back = photo(2.5, part);
        part.dispose();
        out[name] = { shows: differ(clear, on), hidden, off: differ(clear, off), back: differ(on, back), held: holds.geometries + holds.textures - none.geometries - none.textures, left: free.geometries + free.textures - none.geometries - none.textures, end: held().geometries + held().textures - none.geometries - none.textures };
      }
      return out;
    });
    for (const [name, is] of Object.entries(r)) {
      assert.ok(is.shows > 0.005 && is.held > 0, `${name}: ${JSON.stringify(is)}`);
      assert.deepEqual([is.off, is.back, is.left, is.end], [0, 0, 0, 0], name);
      if (name !== "sky") assert.equal(is.hidden, 0, name);        // a hidden sky keeps its light
    }
    assert.deepEqual(p.problems, []);
  });

  test("nothing flashes: over ten seconds of night with aurora the picture never jumps", async (t) => {
    const p = await bare(t);
    const most = await p.run(() => {
      const sky = makeSky(stage, { biome: biome("arctic"), hour: 0, dayLength: 600 }), clouds = makeClouds(stage, { wind: makeAir({ seed: 2, ground }).wind, ground, sun: sky.sun, random: makeRandom(4) });
      stage.controls.target.set(-900, 700, 0); stage.controls.update();
      let last = null, most = 0;
      for (let n = 0; n < 600; n++) {
        clouds.step(n / 60, 1 / 60); sky.step(n / 60, 1 / 60);
        if (n % 12) continue;                                // five pictures a second
        const now = photo(n / 60, clouds, sky);
        if (last) most = Math.max(most, differ(now, last));
        last = now;
      }
      return most;
    });
    assert.ok(most < 1.5, `${most} of 255 between two pictures a fifth of a second apart`);
  });

  for (const [width, height, calm] of [[1280, 800, false], [375, 700, true]]) {
    test(`the example page at ${width} px${calm ? ", for less motion" : ""}: by keyboard, and its console stays clean`, async (t) => {
      const p = await browser.open({ width, height, calm });
      t.after(() => p.close());
      const origin = await p.run(() => location.origin);
      await p.call("Page.navigate", { url: `${origin}/examples/wind-and-cloud/index.html?hour=9` });
      for (let i = 0; i < 300 && !(await p.run(() => Boolean(window.clouds && window.world?.t > 0)).catch(() => false)); i++) await sleep(100);
      assert.deepEqual(await p.run(() => [...document.body.querySelectorAll("*")].filter((e) => !e.closest(".ts-settings") && e.textContent.trim() && !["SCRIPT", "STYLE"].includes(e.tagName)).length), 0, "no text but the settings");
      const hour = () => p.run(() => sky.sun(1000, [])[0] === sky.sun(0, [])[0]);
      assert.equal(await hour(), calm, "the day stands still only for whoever asks for less motion");
      await p.press("Tab"); await p.press("Enter");
      const box = await p.run(() => { const r = document.querySelector(".ts-settings-panel").getBoundingClientRect(); return [r.left, r.right, document.activeElement.type, document.documentElement.scrollWidth]; });
      assert.ok(box[0] >= 0 && box[1] <= width && box[2] === "checkbox" && box[3] <= width, `${box}`);
      await p.press(" ");
      assert.deepEqual(await p.run(() => [world.isOn("air"), ...air.wind(0, 90, 0, 1, [])]), [false, 0, 0, 0]);
      await p.press(" ");
      assert.equal(await p.run(() => world.isOn("air")), true);
      const boxes = await p.run(() => document.querySelectorAll(".ts-settings-panel input").length);
      for (let i = 0; i < boxes; i++) { await p.press(" "); await p.press(" "); await p.press("Tab"); }
      await p.press("Escape");
      assert.equal(await p.run(() => document.querySelector(".ts-settings-panel").hidden), true);
      const was = await p.run(() => stage.camera.position.toArray());
      await p.down("w", "KeyW");
      let moved = false;                                     // a frame takes a second where there is no card
      for (let i = 0; i < 300 && !moved; i++) { await sleep(100); moved = await p.run((was) => stage.camera.position.toArray().some((v, i) => v !== was[i]), was); }
      await p.up("w", "KeyW");
      assert.ok(moved, "W flies");
      assert.deepEqual(p.problems, []);
    });
  }
});
