// What hands say to a headset's wearer's world, and how that moves them, in Node with nothing worn.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { makeHands } from "../xr.mjs";
import { makeCameras } from "../view.mjs";
import { makeStandIn } from "./stand-in.mjs";

const HEAD = [0, 1.7, 0, -Math.PI / 2];                    // looking along -z
const hand = (x, y, z, gap = 0.08) => ({ wrist: [x, y, z], index: [x, y + 0.1, z - 0.1], thumb: [x + gap, y + 0.1, z - 0.1] });
const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a}, not ${b}`);

describe("hands", () => {
  test("a pinch is a stick: it steers by how far the hand has moved since, until it opens", () => {
    const read = makeHands();
    assert.deepEqual(read({ left: hand(-0.2, 1.3, -0.3) }, HEAD, 0.01), { move: [0, 0], turn: 0, up: 0, leave: false });
    read({ left: hand(-0.2, 1.3, -0.3, 0.01) }, HEAD, 0.01);
    let s = read({ left: hand(-0.2, 1.3, -0.32, 0.01) }, HEAD, 0.01);
    near(Math.hypot(...s.move), 0);                        // a hand trembles
    s = read({ left: hand(-0.2, 1.3, -0.415, 0.03) }, HEAD, 0.01);   // not quite so tight, but held
    near(s.move[0], 0); near(s.move[1], -0.5);
    s = read({ left: hand(0.1, 1.3, -0.3, 0.01) }, [...HEAD.slice(0, 3), 0], 0.01);   // a glance aside does not change where ahead is
    near(s.move[0], 1); near(s.move[1], 0);
    s = read({ left: hand(0.1, 1.3, -0.3, 0.05) }, HEAD, 0.01);
    near(Math.hypot(...s.move), 0);
    read({ right: hand(0.2, 1.3, -0.3, 0.01) }, HEAD, 0.01);
    s = read({ right: hand(0.5, 1.0, -0.3, 0.01) }, HEAD, 0.01);
    assert.deepEqual([s.turn, s.up], [1, -1]);
  });

  test("two hands held up before you are wings, but not when they only go by", () => {
    const read = makeHands(), both = (l, r) => ({ left: hand(-0.25, ...l), right: hand(0.25, ...r) });
    for (let i = 0; i < 30; i++) near(Math.hypot(...read(both([1.4, -0.3], [1.4, -0.3]), HEAD, 0.01).move), 0);
    near(Math.hypot(...read(both([1.4, -0.6], [1.4, -0.6]), HEAD, 0.01).move), 0);
    for (let i = 0; i < 30; i++) read(both([1.4, -0.3], [1.4, -0.3]), HEAD, 0.01);
    let s = read(both([1.4, -0.55], [1.4, -0.55]), HEAD, 0.01);
    near(s.move[1], -1); near(s.turn, 0);
    s = read(both([1.55, -0.3], [1.25, -0.3]), HEAD, 0.01);  // the left one higher: to the right
    assert.ok(s.move[0] > 0.9 && Math.abs(s.move[1]) < 1e-9 && Math.abs(s.up) < 1e-9);
    s = read(both([1.4, -0.5], [1.4, -0.1 - 0.06]), HEAD, 0.01);   // the left one ahead: round to the right
    assert.ok(s.turn > 0.9);
    near(read(both([1.65, -0.3], [1.65, -0.3]), HEAD, 0.01).up, 1);
    s = read(both([0.8, -0.3], [0.8, -0.3]), HEAD, 0.01);  // hands down
    assert.deepEqual([...s.move, s.turn, s.up], [0, 0, 0, 0]);
  });

  test("index fingertips that touch for half a second mean to leave, and nothing less does", () => {
    const read = makeHands(), touch = { left: hand(-0.01, 1.3, -0.3), right: hand(0.01, 1.3, -0.3) }, off = { left: hand(-0.1, 1.3, -0.3), right: hand(0.1, 1.3, -0.3) };
    for (let i = 0; i < 49; i++) assert.equal(read(touch, HEAD, 0.01).leave, false);
    read(off, HEAD, 0.01);
    let n = 0;
    while (!read(touch, HEAD, 0.01).leave) n++;
    assert.ok(n >= 48 && n <= 50);
  });
});

/** Wear something that says what steer(t) does, for so many seconds; gives where the eyes were at each step. */
function wear(steer, { seconds = 10, ground = { height: () => 0 }, water, from = [0, 30, 0], calm = false } = {}) {
  const had = globalThis.matchMedia;
  if (calm) globalThis.matchMedia = () => ({ matches: true });
  try {
    const stage = makeStandIn(), cameras = makeCameras(stage, { ground, water, shake: (out) => { out.fill(0.2, 0, 3); return out; } }), dt = 1 / 60, shots = [];
    stage.camera.position.set(...from); stage.controls.target.set(from[0] + 10, from[1], from[2]);
    cameras.draw({ t: 0, blend: 1 });
    let t = 0;
    cameras.wear({ read: () => ({ head: [0.3, 1.7, -0.2, -Math.PI / 2, 0], move: [0, 0], turn: 0, up: 0, ...steer(t) }), place: (x, y, z, way) => shots.push({ x, y, z, way }) });
    for (; t < seconds; t += dt) { cameras.step(t, dt); cameras.draw({ t: t + dt, blend: 1 }); const { x, y, z } = stage.camera.position; Object.assign(shots.at(-1), { eye: [x, y, z], t }); }
    const worn = [stage.camera.position.x, stage.camera.position.y, stage.camera.position.z];
    cameras.wear(null);
    const { x, y, z } = stage.camera.position;
    return { shots, worn, after: [x, y, z] };
  } finally { globalThis.matchMedia = had; }
}
const rates = (shots, of) => shots.slice(1).map((s, i) => 60 * (of(s) - of(shots[i])));

describe("being carried", () => {
  test("it starts and stops slowly, turns round the head, and gives the camera back", () => {
    const { shots, after } = wear((t) => (t < 5 ? { move: [0, -1], turn: 1 } : {})), speed = shots.slice(1).map((s, i) => 60 * Math.hypot(...s.eye.map((v, k) => v - shots[i].eye[k])));
    shots[0].eye.forEach((v, i) => near(v, [0, 30, 0][i]));
    near(Math.max(...speed), 15, 0.5);                     // half of its height a second
    assert.ok(Math.max(...speed.slice(1).map((v, i) => 60 * Math.abs(v - speed[i]))) < 50 && speed.at(-1) < 0.01);
    const turn = rates(shots, (s) => s.way);
    assert.ok(Math.max(...turn) <= 0.6 && Math.max(...turn) > 0.59 && Math.max(...turn.slice(1).map((v, i) => 60 * Math.abs(v - turn[i]))) < 2.6);
    after.forEach((v, i) => near(v, [0, 30, 0][i] + 0.25 / Math.sqrt(3)));    // and only then is it shaken
    const spun = wear(() => ({ turn: 1 })).shots;
    for (const { eye } of spun) assert.ok(Math.hypot(eye[0], eye[1] - 30, eye[2]) < 1e-9);
  });

  test("with reduced motion it goes at less than half the speed, and turns by twelfths of a circle a second apart", () => {
    const { shots } = wear(() => ({ move: [0, -1], turn: -1 }), { calm: true }), speed = rates(shots, (s) => s.eye[0]), turns = shots.slice(1).flatMap((s, i) => (s.way === shots[i].way ? [] : [[s.t, s.way - shots[i].way]]));
    assert.ok(Math.max(...speed.map(Math.abs)) <= 6.01);
    assert.ok(turns.length >= 9 && turns.length <= 10);
    turns.forEach(([t, by], i) => { near(by, -Math.PI / 6); if (i) assert.ok(t - turns[i - 1][0] > 0.98); });
  });

  test("it is never under the ground, into a wall or rocked by waves", () => {
    let t = 0;
    const water = { surface: (x) => 0.8 * Math.sin(1.1 * t + x / 9) }, sea = wear((now) => { t = now; return { up: -1 }; }, { water, ground: { height: () => -20 }, seconds: 40 }).shots;
    for (const s of sea) assert.ok(s.eye[1] > 1.4 + 0.8 * Math.sin(1.1 * s.t) - 0.05);
    const falls = rates(sea.slice(1500), (s) => s.eye[1]);
    assert.ok(Math.min(...falls) > -0.31, `it falls at ${Math.min(...falls)} m/s, ${falls.indexOf(Math.min(...falls))}`);
    const hill = wear(() => ({ move: [0, -1], up: -1 }), { ground: { height: (x) => 12 * Math.sin(x / 15) }, seconds: 20 }).shots;
    for (const { eye } of hill) assert.ok(eye[1] - 12 * Math.sin(eye[0] / 15) > 1.44, `${eye}`);
    const wall = wear(() => ({ move: [0, -1] }), { ground: { height: (x) => (x > 40 ? 60 : 0) }, seconds: 20 }).shots;
    for (const { eye } of wall) assert.ok(eye[0] < 40.1 && eye[1] < 31);
    assert.ok(wall.at(-1).eye[0] > 38);
  });
});
