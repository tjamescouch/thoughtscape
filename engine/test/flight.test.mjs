import test from "node:test";
import assert from "node:assert/strict";
import { aimShell, flyShell, shellAt, stepDrone, stepPieces } from "../flight.mjs";
import { makeRandom } from "../random.mjs";
import { makeBreeze, makeHills } from "../../examples/hills.mjs";
import { makeIsland } from "../terrain.mjs";
import { SHOTS } from "./shots.mjs";

const flat = { height: () => 0, gradX: () => 0, gradZ: () => 0, version: 0 };
const blow = (x, y, z) => (px, py, pz, t, out) => { out[0] = x; out[1] = y; out[2] = z; return out; };
const still = blow(0, 0, 0);
const near = (a, b, by, what) => assert.ok(Math.abs(a - b) <= by, `${what}: ${a} and ${b} are more than ${by} apart`);

// integratePureSel3dArc of hair trigger's src/web/browser-arena.mjs, MIT, less its rounding and with the ground and wind
// handed in. through says where, looking every 5 cm, its path went into the ground before the step it lands in, or came
// out of it again in that step. In the first 10 m of its first six steps, less than 1 m under the ground is still the muzzle.
function hairTrigger(sx, sy, sz, elDeg, azDeg, speed, wind, hAt) {
  const el = (elDeg * Math.PI) / 180, az = (azDeg * Math.PI) / 180, H = 440, dt = 0.058, drag = 0.036, g = 9.81;
  let px = sx, py = sy, pz = sz, vx = speed * Math.cos(el) * Math.cos(az), vy = speed * Math.sin(el), vz = speed * Math.cos(el) * Math.sin(az), through = null, gone = 0;
  for (let t = 1; t <= H; t++) {
    const [wx, wy, wz] = wind(px, py, pz, 0, []), from = [px, py, pz];
    px += vx * dt; py += vy * dt; pz += vz * dt;
    const long = Math.hypot(px - from[0], py - from[1], pz - from[2]);
    let into = null;
    for (let n = Math.ceil(long / 0.05), i = 1; i <= n; i++) {
      const at = [px, py, pz].map((v, k) => from[k] + (v - from[k]) * i / n), under = at[1] <= hAt(at[0], at[2]) - (t <= 6 && gone + long * i / n < 10 ? 1 : 0);
      if (under) into ??= [at[0], hAt(at[0], at[2]), at[2]];
      if (into && (!under || (i === n && t <= 6))) through ??= into;
    }
    gone += long;
    vx += drag * (wx - vx) * dt; vy += (-g + drag * (wy - vy)) * dt; vz += drag * (wz - vz) * dt;
    const gh = hAt(px, pz);
    if (t > 6 && py <= gh) return { hit: [px, gh, pz], through };
  }
  return { hit: null, through };
}
const degrees = Math.PI / 180, apart = (a, b) => Math.hypot(...a.map((v, k) => v - b[k]));

test("the shell lands within a millimetre of hair trigger's own, over hills, craters and wind, and stops where hair trigger's goes through ground", () => {
  const random = makeRandom(3);
  let same = 0, stopped = 0;
  for (let i = 0; i < 240; i++) {
    const ground = makeHills({ seed: i % 8, craters: i % 2 ? [{ x: 0, z: 0, radius: 20, depth: 8 }] : [] }), { wind } = makeBreeze({ ground, w0: random.range(-15, 15), wz0: random.range(-9, 9), gusts: 0 });
    const x = random.range(-400, 400), z = random.range(-400, 400), start = [x, ground.height(x, z) + 3, z], el = random.range(i % 3 ? 12 : 1, 70), az = random.range(-180, 180), speed = random.range(35, 170);
    const { hit, through } = hairTrigger(...start, el, az, speed, wind, ground.height), mine = flyShell(start, 0, { elevation: el * degrees, bearing: az * degrees, speed }, wind, ground);
    if (through) { stopped++; assert.ok(apart(through, mine.hit) < 0.5, `shot ${i} meets the ground at ${through} and stops at ${mine.hit}`); }
    else if (hit) { same++; assert.ok(apart(hit, mine.hit) < 0.001, `shot ${i}: ${hit} and ${mine.hit}`); }
  }
  assert.ok(same > 180 && stopped >= 5, `${same} the same and ${stopped} stopped`);
});

// ---- ground in the way ----
/** A straight ridge 40 m high, 5 m to either side of x = 300: a tent, whose sides rise 8 m a metre. */
const ridge = { height: (x) => Math.max(0, 40 * (1 - Math.abs(x - 300) / 5)), gradX: (x) => (Math.abs(x - 300) < 5 ? (x < 300 ? 8 : -8) : 0), gradZ: () => 0, version: 0 };

test("no shell goes through a ridge narrower than one of its steps", () => {
  let hits = 0;
  for (let i = 0; i < 200; i++) {
    const elevation = 0.02 + 0.0009 * i, { hit, hitTime, path } = flyShell([0, 3, 0], 7, { elevation, bearing: 0, speed: 200 }, still, ridge);
    // where the path of the same shell over bare ground is at the ridge's middle
    const bare = flyShell([0, 3, 0], 7, { elevation, bearing: 0, speed: 200 }, still, flat).path;
    let over = -1;
    for (let k = 4; k < bare.length; k += 4) if (bare[k - 3] < 300 && bare[k + 1] >= 300) over = bare[k - 2] + (300 - bare[k - 3]) / (bare[k + 1] - bare[k - 3]) * (bare[k + 2] - bare[k - 2]);
    if (over >= 0 && over < 38) {
      hits++;
      // it meets the near side, or lands where its step ends inside the ridge, as hair trigger's does; never beyond
      assert.ok(hit[0] >= 294.9 && hit[0] <= 305, `at ${elevation} it passes ${over} m up and lands at x = ${hit[0]}`);
      near(hit[1], ridge.height(hit[0]), 1e-9, "it lies on the ridge");
      assert.deepEqual([...path.slice(-4)], [hitTime, ...hit]);
      assert.deepEqual(shellAt(path, hitTime), hit);
      const step = path.slice(-8);
      assert.deepEqual(shellAt(path, (step[0] + step[4]) / 2).map((v) => v.toFixed(6)), [1, 2, 3].map((k) => ((step[k] + step[k + 4]) / 2).toFixed(6)));
    }
  }
  assert.ok(hits > 100, `${hits} shots reach the ridge`);
});

test("a shell stops at a hill in its first steps, on the island", () => {
  const island = makeIsland({ seed: 31337 }), start = [-268.57, 22.71, 568.28], shot = { elevation: 0.3512, bearing: 2.2816, speed: 234.2 };
  const { hit, hitTime } = flyShell(start, 0, shot, still, island), { through } = hairTrigger(...start, shot.elevation / degrees, shot.bearing / degrees, shot.speed, still, island.height);
  assert.ok(through && apart(through, start) < 100);
  assert.ok(hitTime < 0.4, `it lands after ${hitTime} s`);
  assert.ok(apart(through, hit) < 0.5, `it meets the ground at ${through} and stops at ${hit}`);
});

test("a muzzle just above or slightly in a slope lets its shell out, and one aimed into the hill does not", () => {
  const slope = { height: (x) => 0.5 * x, gradX: () => 0.5, gradZ: () => 0, version: 0 }, uphill = Math.atan(0.5);
  for (const speed of [30, 90, 240]) for (const up of [0.3, 0.01, 0, -0.3, -0.8]) {
    const fired = (elevation) => flyShell([20, 10 + up, 5], 2, { elevation, bearing: 0, speed }, still, slope);
    const out = fired(uphill + 0.25), into = fired(uphill - 0.3);
    assert.ok(out.hitTime - 2 > 0.4 && apart(out.hit, [20, 10, 5]) > 20, `${up} m from the slope at ${speed} m/s it lands after ${out.hitTime - 2} s at ${out.hit}`);
    assert.ok(apart(into.hit, [20, 10, 5]) < 12, `aimed into the hill at ${speed} m/s it gets to ${into.hit}`);
  }
  const deep = flyShell([20, 5, 5], 2, { elevation: 1, bearing: 0, speed: 90 }, still, slope);
  assert.deepEqual([deep.hit, deep.hitTime], [[20, 10, 5], 2]);
});

test("aimShell goes over what is in the way", () => {
  const start = [0, 3, 0], target = [420, 0, 0], aim = aimShell(start, 0, target, still, ridge), { hit } = flyShell(start, 0, aim, still, ridge);
  assert.ok(aim.miss <= 0.01 && apart(hit, target) <= 0.01, `it misses by ${aim.miss} m`);
});

test("a shell's path starts at the start, ends at the hit, and is read by world time", () => {
  const ground = makeHills({ seed: 2 }), { wind } = makeBreeze({ ground }), start = [10, ground.height(10, 20) + 3, 20];
  const { hit, hitTime, path } = flyShell(start, 50, { elevation: 0.7, bearing: 1, speed: 90 }, wind, ground), last = path.length - 4;
  assert.ok(path instanceof Float64Array);
  assert.deepEqual([...path.subarray(0, 4)], [50, ...start]);
  assert.deepEqual([...path.subarray(last)], [hitTime, ...hit]);
  assert.deepEqual(shellAt(path, 0), start);
  assert.deepEqual(shellAt(path, hitTime + 9), hit);
  const half = shellAt(path, (path[40] + path[44]) / 2);
  for (let k = 0; k < 3; k++) near(half[k], (path[41 + k] + path[45 + k]) / 2, 1e-9, "halfway through a step");
});

test("a shell that never comes down gives no hit after 120 s", () => {
  const { hit, hitTime, path } = flyShell([0, 5, 0], 3, { elevation: 1, bearing: 0, speed: 60 }, blow(0, 400, 0), flat);
  assert.equal(hit, null);
  assert.equal(hitTime, null);
  near(path.at(-4), 123, 0.06, "the end of the path");
});

test("aimShell lands every shot of the set within a centimetre, and says truly where it lands", () => {
  SHOTS.forEach(({ start, t, target, wind, ground }, i) => {
    const aim = aimShell(start, t, target, wind, ground), { hit } = flyShell(start, t, aim, wind, ground), miss = Math.hypot(hit[0] - target[0], hit[2] - target[2]);
    assert.ok(miss <= 0.01, `shot ${i} misses by ${miss} m`);
    near(aim.miss, miss, 1e-9, `the miss of shot ${i}`);
  });
});

test("aimShell comes as close as it can to what is out of reach", () => {
  const aim = aimShell([0, 3, 0], 0, [9000, 0, 0], still, flat);
  near(aim.speed, 240, 1, "the speed");
  let furthest = 0;
  for (let e = 0.2; e < 1.2; e += 0.01) furthest = Math.max(furthest, flyShell([0, 3, 0], 0, { elevation: e, bearing: 0, speed: 240 }, still, flat).hit[0]);
  assert.ok(aim.miss <= 9000 - furthest + 15, `it falls ${aim.miss} m short, and ${9000 - furthest} m is possible`);
});

const pieces = (count, more = {}) => ({ count, position: new Float64Array(3 * count), velocity: new Float64Array(3 * count), dragPerMass: new Float64Array(count).fill(0.02), bounce: new Float64Array(count).fill(0.4), landed: new Uint8Array(count), ...more });

test("in steady wind a piece ends up going level at the wind's speed, and falls at the speed drag allows", () => {
  for (const drag of [0.005, 0.02, 0.15]) {
    const p = pieces(1, { position: new Float64Array([0, 1e6, 0]), velocity: new Float64Array([40, 30, -20]), dragPerMass: new Float64Array([drag]) });
    for (let i = 0; i < 60 * 90; i++) stepPieces(p, i / 60, 1 / 60, blow(6, 0, -3), flat);
    near(p.velocity[0], 6, 0.01, "along x"); near(p.velocity[2], -3, 0.01, "along z"); near(p.velocity[1], -Math.sqrt(9.81 / drag), 0.01, "its fall");
  }
});

test("every piece falls under 9.81 m/s2", () => {
  const p = pieces(3, { position: new Float64Array([0, 500, 0, 0, 500, 0, 0, 500, 0]), dragPerMass: new Float64Array([0, 1e-9, 1e-7]) });
  for (let i = 0; i < 120; i++) stepPieces(p, i / 60, 1 / 60, still, flat);
  for (let i = 0; i < 3; i++) { near(p.velocity[3 * i + 1], -9.81 * 2, 1e-3, "the speed after 2 s"); near(500 - p.position[3 * i + 1], 0.5 * 9.81 * 4, 1e-3, "the fall in 2 s"); }
});

test("pieces bounce, come to rest on the ground and stay there", () => {
  const ground = makeHills({ seed: 4 }), { wind } = makeBreeze({ ground }), random = makeRandom(6), p = pieces(40);
  for (let i = 0; i < 40; i++) { p.position.set([random.range(-50, 50), 0, random.range(-50, 50)], 3 * i); p.position[3 * i + 1] = ground.height(p.position[3 * i], p.position[3 * i + 2]) + 1; p.velocity.set([random.range(-20, 20), random.range(5, 30), random.range(-20, 20)], 3 * i); }
  let bounced = 0;
  for (let i = 0; i < 60 * 40; i++) {
    const before = p.velocity.slice();
    stepPieces(p, i / 60, 1 / 60, wind, ground);
    for (let k = 0; k < 40; k++) {
      assert.ok(p.position[3 * k + 1] >= ground.height(p.position[3 * k], p.position[3 * k + 2]) - 1e-9, "a piece is under the ground");
      if (before[3 * k + 1] < -1 && p.velocity[3 * k + 1] > 0) bounced++;
    }
  }
  assert.ok(bounced > 20);
  assert.equal(p.landed.reduce((a, b) => a + b), 40);
  const rest = p.position.slice();
  stepPieces(p, 99, 1 / 60, wind, ground);
  assert.deepEqual(p.position, rest);
});

test("a piece comes off a slope mirrored about its normal, whichever way the slope faces", () => {
  for (const [gx, gz] of [[0.6, 0], [-0.6, 0], [0, 0.6], [0.4, -0.7]]) {
    const slope = { height: (x, z) => gx * x + gz * z, gradX: () => gx, gradZ: () => gz, version: 0 }, long = Math.hypot(gx, 1, gz), up = [-gx / long, 1 / long, -gz / long];
    const p = pieces(1, { position: new Float64Array([0, 0.05, 0]), velocity: new Float64Array([1, -20, 2]), dragPerMass: new Float64Array(1), bounce: new Float64Array([0.5]) });
    stepPieces(p, 0, 1 / 60, still, slope);
    // gravity changes it by at most 0.17 m/s in the step
    const into = up[0] - 20 * up[1] + 2 * up[2], want = [1, -20, 2].map((v, k) => 0.58 * (v - into * up[k]) - 0.5 * into * up[k]);
    want.forEach((v, k) => near(p.velocity[k], v, 0.2, `slope ${gx}, ${gz}, axis ${k}`));
  }
});

test("a piece thrown up flies as it would with steps a hundred times finer", () => {
  const thrown = (dt) => {
    const p = pieces(1, { position: new Float64Array([0, 1, 0]), velocity: new Float64Array([3, 50, 0]), dragPerMass: new Float64Array([0.02]), bounce: new Float64Array([0.3]) });
    for (let k = 0; k < Math.round(5 / dt); k++) stepPieces(p, k * dt, dt, still, flat);
    return [...p.position];
  };
  const coarse = thrown(1 / 60), fine = thrown(1 / 6000);
  assert.ok(apart(coarse, fine) < 0.005, `${apart(coarse, fine)} m apart after 5 s`);
});

test("bouncing pieces never gain energy in still air, and all come to rest, however bouncy", () => {
  const hills = makeHills({ seed: 4 });
  for (const ground of [flat, hills]) for (const drag of [0, 0.02, 0.5]) {
    const n = 280, random = makeRandom(12), p = pieces(n, { dragPerMass: new Float64Array(n).fill(drag), bounce: Float64Array.from({ length: n }, (_, i) => 0.9 * (i % 10) / 9) });
    for (let i = 0; i < n; i++) {
      const x = ground === flat ? 0 : random.range(-300, 300), z = ground === flat ? 0 : random.range(-300, 300);
      p.position.set([x, ground.height(x, z) + 1 + 27 * Math.floor(i / 10) / 27, z], 3 * i);
      if (ground !== flat) p.velocity.set([random.range(-15, 15), random.range(-5, 20), random.range(-15, 15)], 3 * i);
    }
    const energy = (i) => 9.81 * p.position[3 * i + 1] + 0.5 * (p.velocity[3 * i] ** 2 + p.velocity[3 * i + 1] ** 2 + p.velocity[3 * i + 2] ** 2), before = Float64Array.from({ length: n }, (_, i) => energy(i));
    for (let k = 0; k < 60 * 90; k++) {
      stepPieces(p, k / 60, 1 / 60, still, ground);
      for (let i = 0; i < n; i++) { const e = energy(i); assert.ok(e <= before[i] + 1e-9, `piece ${i}, bounce ${p.bounce[i]}, gains ${e - before[i]} J/kg in step ${k}`); before[i] = e; }
    }
    for (let i = 0; i < n; i++) assert.ok(p.landed[i], `piece ${i}, bounce ${p.bounce[i]}, still moves after 90 s`);
  }
});

// stepFpvDronePhysics of hair trigger's files/avatar/index.html, MIT, in a wind without gusts and with its thrust at the
// ground. Its yaw is measured from -z and grows to the left, and its stick turns it that way.
function hairTriggerDrone(d, dt, inPitch, inRoll, inYaw, inThrottle, [effWx, effWy, effWz]) {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, k) => a + (b - a) * k, thrustAccel = 68;
  d.yaw += (inYaw * 1.75 + (effWx * Math.cos(d.yaw) - effWz * Math.sin(d.yaw)) * 0.014) * dt;
  const sinY = Math.sin(d.yaw), cosY = Math.cos(d.yaw), fwdX = -sinY, fwdZ = -cosY, rightX = cosY, rightZ = -sinY;
  d.vel[0] += ((fwdX * -inPitch + rightX * inRoll) * thrustAccel + (effWx - d.vel[0]) * 1.45 - d.vel[0] * 1.35) * dt;
  d.vel[2] += ((fwdZ * -inPitch + rightZ * inRoll) * thrustAccel + (effWz - d.vel[2]) * 1.45 - d.vel[2] * 1.35) * dt;
  d.vel[1] += (inThrottle * thrustAccel * 0.72 + (effWy - d.vel[1]) * 1.25 - d.vel[1] * 1.35) * dt;
  for (let k = 0; k < 3; k++) d.pos[k] += d.vel[k] * dt;
  d.pitchTilt = lerp(d.pitchTilt, clamp(inPitch * 0.32, -0.42, 0.42), 1 - Math.exp(-dt * 8));
  d.rollTilt = lerp(d.rollTilt, clamp(-inRoll * 0.36, -0.46, 0.46), 1 - Math.exp(-dt * 8));
}

test("a drone flies as hair trigger's does, for the same sticks and a steady wind", () => {
  const random = makeRandom(5), wind = [4, 0.6, -7], heading = 0.4;
  const theirs = { pos: [0, 400, 0], vel: [0, 0, 0], yaw: -Math.PI / 2 - heading, pitchTilt: 0, rollTilt: 0 }, mine = { position: [0, 400, 0], velocity: [0, 0, 0], heading, pitch: 0, roll: 0 };
  let told;
  for (let i = 0; i < 1200; i++) {
    if (i % 40 === 0) told = { pitch: random.range(-1, 1), roll: random.range(-1, 1), yaw: random.range(-1, 1), throttle: random.range(-0.4, 0.5) };
    hairTriggerDrone(theirs, 1 / 60, told.pitch, told.roll, -told.yaw, told.throttle, wind);
    stepDrone(mine, i / 60, 1 / 60, told, blow(...wind), flat);
  }
  for (let k = 0; k < 3; k++) near(mine.position[k], theirs.pos[k], 1e-6, "where it is after 20 s");
  near(mine.heading, -Math.PI / 2 - theirs.yaw, 1e-9, "its heading"); near(mine.pitch, theirs.pitchTilt, 1e-9, "its pitch"); near(mine.roll, -theirs.rollTilt, 1e-9, "its roll");
});

test("a drone goes where it is told, at the speed thrust and drag allow", () => {
  const fly = (told, seconds = 12, wind = still) => {
    const d = { position: [0, 300, 0], velocity: [0, 0, 0], heading: 0, pitch: 0, roll: 0 };
    for (let i = 0; i < 60 * seconds; i++) stepDrone(d, i / 60, 1 / 60, { pitch: 0, roll: 0, yaw: 0, throttle: 0, ...told }, wind, flat);
    return d;
  };
  const top = 68 / (1.45 + 1.35);
  let d = fly({ pitch: -1 });
  near(d.velocity[0], top, 0.01, "ahead"); near(d.velocity[2], 0, 1e-9, "to the side"); assert.ok(d.pitch < 0);
  d = fly({ roll: 1 });
  near(d.velocity[2], top, 0.01, "to the right"); assert.ok(d.roll > 0);
  d = fly({ throttle: 1 });
  near(d.velocity[1], 68 * 0.72 / (1.25 + 1.35), 0.01, "up");
  d = fly({ yaw: 1 }, 1);
  near(d.heading, 1.75, 1e-9, "a second of turning right");
  d = fly({}, 12, blow(10, 0, 0));
  near(d.velocity[0], 10 * 1.45 / 2.8, 0.01, "drifting with the wind");
});

test("a gust tilts a drone, and it never goes under its floor", () => {
  const gust = (x, y, z, t, out) => { out[0] = t > 5 ? 8 : 0; out[1] = 0; out[2] = 0; return out; }, d = { position: [0, 50, 0], velocity: [0, 0, 0], heading: 0, pitch: 0, roll: 0 }, none = { pitch: 0, roll: 0, yaw: 0, throttle: 0 };
  let most = 0;
  for (let i = 0; i < 60 * 12; i++) { stepDrone(d, i / 60, 1 / 60, none, gust, flat); most = Math.max(most, Math.abs(d.pitch)); }
  assert.ok(most > 0.2);
  near(d.pitch, 0, 0.01, "its tilt once the gust is old");
  for (let i = 0; i < 600; i++) stepDrone(d, 20, 1 / 60, { ...none, throttle: -1 }, still, flat);
  near(d.position[1], 3.2, 1e-9, "its height at the floor");
});

test("numbers that are not numbers are refused by name", () => {
  assert.throws(() => flyShell([0, NaN, 0], 0, { elevation: 1, bearing: 0, speed: 50 }, still, flat), /start/);
  assert.throws(() => aimShell([0, 0, 0], 0, [1, 0, undefined], still, flat), /target/);
  assert.throws(() => stepDrone({ position: [0, 9, 0], velocity: [0, 0, 0], heading: 0, pitch: 0, roll: 0 }, 0, 1 / 60, { pitch: 0 }, still, flat), /drone/);
});
