// What owl/components/view.md says of the cameras and of what is in the middle of the view, without a page.
import { afterEach, describe, test } from "node:test";
import assert from "node:assert/strict";
import { makeRandom } from "../random.mjs";
import { makeIsland } from "../terrain.mjs";
import { makeCameras, meets } from "../view.mjs";
import { createWorld } from "../world.mjs";
import { makeStandIn } from "./stand-in.mjs";

const dt = 1 / 60, level = { version: 0, height: () => 0 };
/** Blocks on rolling land: [x, z, half its width, height]. */
const BLOCKS = [[0, 0, 8, 22], [30, 6, 6, 30], [-26, 14, 9, 12], [8, -34, 7, 40], [-14, -30, 5, 9]];
const roll = (x, z) => 6 * Math.sin(x / 40) * Math.cos(z / 55);
const land = { version: 0, height: roll };
const town = { version: 0, height: (x, z) => { let h = roll(x, z); for (const [a, b, w, tall] of BLOCKS) if (Math.abs(x - a) < w && Math.abs(z - b) < w) h = Math.max(h, roll(a, b) + tall); return h; } };
const inside = ([x, y, z], ground = town) => y < ground.height(x, z);
const at = ({ x, y, z }) => [x, y, z];
const apart = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));
const angle = (a, b) => Math.acos(Math.min(1, a.reduce((s, v, i) => s + v * b[i], 0) / Math.hypot(...a) / Math.hypot(...b)));

afterEach(() => { delete globalThis.matchMedia; });
const calmly = () => { globalThis.matchMedia = () => ({ matches: true }); };

/** Run a camera part for so many seconds at so many frames a second, and see every picture's camera. */
function film(options, { seconds = 10, fps = 60, stage = makeStandIn(), before = () => {}, seed = 3 } = {}) {
  const world = createWorld({ seed, ground: options.ground }), cameras = world.add("camera", (random) => makeCameras(stage, { random, ...options })), shots = [];
  let clock = 0;
  const run = (seconds, each = () => {}) => {
    for (let end = clock + seconds; clock < end - 1e-9; clock += 1 / fps) {
      each(clock, stage);
      const cuts = stage.cuts.length;
      world.advance(1 / fps); world.draw({ camera: stage.camera });
      const eye = at(stage.camera.position), aim = at(stage.controls.target);
      shots.push({ t: clock, eye, look: aim.map((v, i) => v - eye[i]), cut: stage.cuts.length > cuts, fov: stage.camera.fov });
    }
  };
  before(cameras);
  run(seconds);
  return { world, cameras, stage, shots, run };
}
/** The most the camera turns and moves from one picture to the next, in a second, but at a cut. */
function restless(shots) {
  let turn = 0, speed = 0;
  for (let i = 1; i < shots.length; i++) if (!shots[i].cut) {
    const each = shots[i].t - shots[i - 1].t;
    turn = Math.max(turn, angle(shots[i].look, shots[i - 1].look) / each); speed = Math.max(speed, apart(shots[i].eye, shots[i - 1].eye) / each);
  }
  return { turn, speed };
}
const car = (t, out) => { const a = 0.35 * t; out[0] = 60 * Math.cos(a); out[2] = 60 * Math.sin(a); out[1] = roll(out[0], out[2]) + 1; };
const shell = (t, out) => { const s = t % 9; out[0] = -900 + 200 * s; out[1] = 5 + 45 * s - 4.9 * s * s; out[2] = 100; };

describe("the cameras", () => {
  test("no camera is ever below the ground, the water or a roof it stands in, at any frame rate, shaken or not", () => {
    const random = makeRandom(8);
    const island = makeIsland({ seed: 4, craters: [{ x: 20, z: 30, radius: 30, depth: 10 }] });
    for (const [name, ground] of [["town", town], ["island", island]]) {
      let now = 0;
      const wave = (x, z) => 3 * Math.sin(x / 11 + now) * Math.cos(z / 17) + 1, water = { surface: (x, z) => Math.max(ground.height(x, z), wave(x, z)) };
      const shake = (out) => { for (let k = 0; k < 3; k++) out[k] = random.range(-4, 4); return out; };
      for (const [which, target] of [["orbit", [0, 5, 0]], ["follow", car], ["chase", car], ["chase", shell], ["drone", car], ["walk", undefined], ["side", car], ["side", { at: [0, 8, 0], size: 12 }], ["director", [car, shell, { at: [30, 9, 6], size: 9 }]]]) for (const [fps, shaken] of [[23, true], [60, false], [60, true], [144, false]]) {
        const stage = makeStandIn(), { camera, controls } = stage;
        controls.update = () => {                              // somebody who drags as they please, mostly down
          const by = [0, 1, 2].map(() => random.range(-3, 3));
          camera.position.set(camera.position.x + by[0], camera.position.y + by[1] - 1.5, camera.position.z + by[2]);
          if (random.next() < 0.3) controls.target.set(controls.target.x + by[2], controls.target.y - 1, controls.target.z + by[0]);
        };
        const run = film({ ground, water, shake: shaken ? shake : undefined }, { fps, seconds: 0, stage, before: (c) => c.mode(which, target) });
        run.run(8, (t) => {
          now = t;
          if (!run.shots.length) return;
          const [x, y, z] = run.shots.at(-1).eye;
          assert.ok(y - water.surface(x, z) > 0.5, `${name}, ${which} at ${fps}: ${y - water.surface(x, z)} m above what is under it at ${t}`);
        });
      }
    }
  });

  test("between cuts nothing jumps: a camera turns no faster than it may and goes no faster than what it films", () => {
    for (const [which, target, fastest] of [["chase", car, 40], ["chase", shell, 260], ["drone", car, 40], ["side", car, 24], ["director", [car, { at: [0, 8, 0], size: 12 }, { at: [30, 9, 6], size: 9 }], 40]]) {
      const { shots, stage } = film({ ground: land }, { seconds: 60, before: (c) => c.mode(which, target) }), { turn, speed } = restless(shots);
      assert.ok(turn < 1.5, `${which} turns ${turn} radians a second`);
      assert.ok(speed < fastest, `${which} goes ${speed} m/s`);
      assert.ok(stage.cuts.every((s) => s >= 0.5), "every cut melts");
    }
  });

  test("cuts are over a second apart, however often somebody asks", () => {
    const all = film({ ground: town }, { seconds: 0 });
    let n = 0;
    all.run(20, () => all.cameras.mode(["side", "chase", "drone", "walk", "director"][n % 5], n++ % 5 === 4 ? [car, shell] : car));
    const cuts = all.shots.filter((s) => s.cut).map((s) => s.t);
    assert.ok(cuts.length > 8, `${cuts.length} cuts`);
    for (let i = 1; i < cuts.length; i++) assert.ok(cuts[i] - cuts[i - 1] > 1, `cuts ${cuts[i] - cuts[i - 1]} s apart`);
  });

  test("with less motion nothing shakes, a camera stands still between cuts, and those are seldom", () => {
    calmly();
    let n = 0;
    const shake = (out) => { out[0] = out[1] = out[2] = n++ % 2; return out; };
    for (const [which, target] of [["follow", car], ["chase", car], ["chase", shell], ["drone", car], ["side", car], ["director", [car, shell, { at: [0, 8, 0], size: 12 }]]]) {
      const { shots } = film({ ground: town, shake }, { seconds: 60, before: (c) => c.mode(which, target) }), { turn, speed } = restless(shots);
      assert.ok(speed < 1e-6, `${which} moves at ${speed} m/s`);
      assert.ok(turn < 1e-5, `${which} turns ${turn} radians a second`);
      const cuts = shots.filter((s) => s.cut).length;
      assert.ok(cuts <= 20, `${which} cuts ${cuts} times in a minute`);
    }
  });

  test("what a shake adds is gone from the next picture, is never far, and is not in the sight", () => {
    const by = [0, 0, 0], { shots, cameras, stage, run } = film({ ground: level, shake: (out) => by.forEach((v, k) => { out[k] = v; }) }, { seconds: 0.5 });
    const still = shots.at(-1).eye, seen = cameras.sight(0);
    by[0] = 3; by[2] = -1;
    run(0.5);
    const far = apart(shots.at(-1).eye, still);
    assert.ok(far > 0.2 && far < 0.2501, `${far} m`);
    assert.deepEqual(cameras.sight(0), seen);
    by.fill(0);
    run(0.1);
    assert.ok(apart(shots.at(-1).eye, still) < 1e-9 && apart(at(stage.controls.target), [0, 0, 0]) < 1e-9);
  });

  test("chase is behind, drone is on the nose, walk is at eye height, side sees it, follow goes along", () => {
    const east = (t, out) => { out[0] = 20 * t; out[1] = 50; out[2] = 0; }, end = (which, target, ground = level) => film({ ground }, { seconds: 4, before: (c) => c.mode(which, target) }).shots.at(-1);
    const chase = end("chase", east), drone = end("drone", east), walk = end("walk", [10, 0, 10]), x = 80;
    assert.ok(chase.eye[0] < x - 5 && chase.eye[0] > x - 9 && chase.eye[1] > 50 && chase.look[0] > 20, JSON.stringify(chase));
    assert.ok(drone.eye[0] > x && drone.eye[0] < x + 1.5 && drone.look[0] > 40, JSON.stringify(drone));
    assert.deepEqual(walk.eye.map((v) => Math.round(v * 1000) / 1000), [10, 1.6, 10]);
    const { shots } = film({ ground: level }, { seconds: 4, before: (c) => c.mode("follow", east) }), a = shots.at(-61), b = shots.at(-1);
    assert.ok(Math.abs(b.eye[0] - a.eye[0] - 20) < 1e-6 && Math.abs(angle(a.look, b.look)) < 1e-6);
  });

  test("a side view has a clear line of sight among blocks, and finds another when it is lost", () => {
    const clear = ({ eye, look }, short) => { for (let s = 0; s < 1; s += 0.002) if ((1 - s) * Math.hypot(...look) > short && inside(eye.map((v, i) => v + s * look[i]))) return false; return true; };
    for (const [x, z, w, tall] of BLOCKS) {
      const { shots } = film({ ground: town }, { seconds: 1, before: (c) => c.mode("side", { at: [x, roll(x, z) + tall / 2, z], size: w * 1.5 }) });
      assert.ok(clear(shots.at(-1), w * 1.5 * 1.2), `the block at ${x}, ${z}`);
    }
    const lane = (t, out) => { out[0] = -60 + 3 * t; out[2] = -16 + Math.sin(t / 3); out[1] = roll(out[0], out[2]) + 1.2; };
    const { shots } = film({ ground: town }, { seconds: 40, before: (c) => c.mode("side", lane) });
    let hidden = 0, most = 0;
    for (const s of shots.slice(5)) { hidden = clear(s, 1.3) ? 0 : hidden + dt; most = Math.max(most, hidden); }
    assert.ok(most > 0.9 && most < 2.3, `out of sight for ${most} s`);
    // out of a gateway: what is behind it is wall, so the camera keeps close until there is room
    const out = (t, at) => { at[0] = 9.5 + 4 * t; at[2] = 1; at[1] = roll(at[0], at[2]) + 1; }, chased = film({ ground: town }, { seconds: 1.5, before: (c) => c.mode("chase", out) }).shots.slice(5);
    for (const { eye } of chased) assert.ok(!inside(eye) && eye[1] < 9, `${eye}`);
    assert.ok(restless(chased).speed < 12);
  });

  test("someone on foot climbs a slope, and a wall stops them", () => {
    const heard = {};
    globalThis.window = { addEventListener: (what, does) => { heard[what] = does; }, removeEventListener() {} };
    try {
      const wall = { version: 0, height: (x) => (x > 20 ? 15 : x > 0 ? 0.5 * x : 0) };
      const { shots, run, stage } = film({ ground: wall }, { seconds: 0, before: (c) => c.mode("walk", [-10, 0, 0]) });
      stage.camera.position.set(-10, 5, 0); stage.controls.target.set(10, 5, 0);
      run(1);
      heard.keydown({ code: "KeyW", key: "w", target: {}, preventDefault() {} });
      run(20);
      const [x, y] = shots.at(-1).eye;
      assert.ok(x > 19 && x < 20 && Math.abs(y - 0.5 * x - 1.6) < 0.01, `at ${x}, ${y} high`);
      assert.ok(restless(shots).speed < 3.6);
    } finally { delete globalThis.window; }
  });

  test("a camera that flies at a wall stops there, and one that flies at a hill is lifted over it", () => {
    for (const [ground, check] of [[town, ([x, y]) => x < -7.9 && y < 8], [{ version: 0, height: (x) => 30 * Math.exp(-((x / 25) ** 2)) }, ([x, y]) => x > 60 && y > 31]]) {
      const stage = makeStandIn();
      stage.camera.position.set(-60, 5, 0); stage.controls.target.set(-50, 5, 0);
      const { run, shots } = film({ ground }, { seconds: 0.1, stage });
      run(8, () => { for (const v of [stage.camera.position, stage.controls.target]) v.x += 0.35; });
      assert.ok(check(shots.at(-1).eye), JSON.stringify(shots.at(-1).eye));
    }
  });

  test("the director films what moves first, stays 6 to 11 seconds, and gives way to a hand for 8", () => {
    const one = film({ ground: land }, { seconds: 120, before: (c) => c.mode("director", [{ at: [500, 5, 0], size: 5 }, { at: [-500, 5, 0], size: 5 }, car]) });
    const cuts = one.shots.filter((s) => s.cut).map((s) => s.t);
    for (let i = 1; i < cuts.length; i++) assert.ok(cuts[i] - cuts[i - 1] >= 5.9 && cuts[i] - cuts[i - 1] <= 12, `${cuts[i] - cuts[i - 1]} s`);
    const onCar = one.shots.filter(({ eye }) => Math.abs(eye[0]) < 200).length / one.shots.length;
    assert.ok(onCar > 0.5, `on what moves ${onCar} of the time`);
    const again = film({ ground: land }, { seconds: 120, before: (c) => c.mode("director", [{ at: [500, 5, 0], size: 5 }, { at: [-500, 5, 0], size: 5 }, car]) });
    assert.deepEqual(again.shots, one.shots, "the same seed films the same");
    one.stage.hold();
    const from = one.shots.length;
    one.run(7.9);
    assert.ok(one.shots.slice(from).every((s) => !s.cut) && restless(one.shots.slice(from)).speed < 1e-9);
    one.run(2);
    assert.ok(one.shots.slice(from).some((s) => s.cut), "it goes on after that");
  });

  test("off, it gives the controls and the zoom back; on again it goes on filming", () => {
    const stage = makeStandIn(), was = JSON.stringify(stage.controls), fov = stage.camera.fov;
    const { world, cameras, run, shots } = film({ ground: level, shake: (out) => { out[0] = 0.2; out[1] = out[2] = 0; } }, { stage, seconds: 3, before: (c) => c.mode("chase", car) });
    assert.notEqual(stage.camera.fov, fov);
    const aim = at(stage.controls.target);
    world.set("camera", false);
    assert.equal(stage.camera.fov, fov);
    assert.ok(Math.abs(apart(at(stage.controls.target), aim) - 0.2) < 1e-9, "without the shake");
    const plain = (json) => ({ ...JSON.parse(json), target: 0 });
    assert.deepEqual(plain(JSON.stringify(stage.controls)), plain(was));
    assert.equal(cameras.sight(0), null);
    world.set("camera", true);
    run(3);
    assert.equal(cameras.name, "chase");
    assert.ok(apart(shots.at(-1).eye, car(6, []) ?? [60 * Math.cos(2.1), 1, 60 * Math.sin(2.1)]) < 12);
    world.dispose();
    assert.deepEqual(plain(JSON.stringify(stage.controls)), plain(was));
  });

  test("nothing that is decided depends on the camera or the frame rate", () => {
    const end = (fps, which) => {
      const world = createWorld({ seed: 9, ground: town });
      let body;
      world.add("body", (random) => {
        const state = { x: 0, y: 40, z: 0, vx: 9, vz: 4 };
        body = state;
        return { phase: "flight", state, step(t, dt) { state.vx += random.range(-1, 1) * dt; state.vz += random.range(-1, 1) * dt; state.x += state.vx * dt; state.z += state.vz * dt; state.y = town.height(state.x, state.z); }, setOn() {}, dispose() {} };
      });
      const cameras = which && world.add("camera", (random) => makeCameras(makeStandIn(), { ground: town, random }));
      cameras?.mode(which, which === "director" ? [() => [body.x, body.y, body.z]] : () => [body.x, body.y, body.z]);
      const eyes = [];
      for (let i = 0; i < 12 * fps; i++) { world.advance(1 / fps); world.draw({}); cameras?.sight(world.t); }
      return { t: world.t, ...body, eyes };
    };
    const plain = end(60);
    for (const [fps, which] of [[20, "director"], [120, "chase"], [60, "side"], [240, "follow"], [30, "drone"]]) assert.deepEqual(end(fps, which), plain, `${which} at ${fps}`);
  });

  test("mistakes are named", () => {
    const cameras = makeCameras(makeStandIn(), { ground: level });
    assert.throws(() => cameras.mode("nose"), /no camera called nose.*orbit, follow/);
    assert.throws(() => cameras.mode("chase"), /needs a target/);
    assert.throws(() => cameras.mode("director", []), /list/);
    assert.throws(() => cameras.mode("side", [1, 2]), /a target is/);
    assert.throws(() => cameras.mode("side", { at: [1, 2, 3], size: -1 }), /size/);
    assert.throws(() => makeCameras(makeStandIn(), {}), /ground/);
  });
});

describe("what is in the middle of the view", () => {
  test("range, bearing and crosswind have the signs the world contract gives, and sky is null", () => {
    const stage = makeStandIn(), wind = (x, y, z, t, out) => { out[0] = y > 40 && y < 60 ? 3 : 100; out[1] = 7; out[2] = 5 + t; return out; }, cameras = makeCameras(stage, { ground: level, wind });
    const look = (from, to) => { stage.camera.position.set(...from); stage.controls.target.set(...to); cameras.draw({ t: 0, blend: 1 }); return cameras.sight(2); };
    const south = look([0, 100, 0], [0, 0, 100]);              // along +z, whose right is -x
    assert.ok(Math.abs(south.range - Math.hypot(100, 100)) < 1e-6 && Math.abs(south.bearing - Math.PI / 2) < 1e-9 && Math.abs(south.crosswind + 3) < 1e-9, JSON.stringify(south));
    const east = look([0, 100, 0], [100, 0, 0]);               // along +x, whose right is +z
    assert.ok(Math.abs(east.bearing) < 1e-9 && Math.abs(east.crosswind - 7) < 1e-9, JSON.stringify(east));
    assert.equal(look([0, 100, 0], [100, 101, 0]), null);
    const down = look([0, 100, 0], [0, 0, 0]);
    assert.ok(Math.abs(down.range - 100) < 1e-6 && Number.isFinite(down.bearing) && Number.isFinite(down.crosswind));
  });

  test("a wall a metre thick, a ridge the line only just meets, and ground beyond 5 km are found", () => {
    assert.ok(Math.abs(meets((x) => (x > 3000 && x < 3001.01 ? 20 : 0), [0, 10, 0], [1, 0, 0]) - 3000) < 1e-3);
    assert.ok(Math.abs(meets((x) => Math.max(0, 10.0001 - (x - 2000.5) ** 2 / 50), [0, 10, 0], [1, 0, 0]) - 2000.43) < 0.05);
    assert.ok(Math.abs(meets(() => 0, [0, 20, 0], [Math.sqrt(1 - 0.0025 ** 2), -0.0025, 0]) - 8000) < 1e-3);
    assert.equal(meets(() => 0, [0, 20, 0], [1, 0, 0]), null);
  });
});
