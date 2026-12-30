// Checks what is in the middle of the view against the ground itself: the range against a line walked 10 cm at a time,
// and the bearing and crosswind against the definition. There is no sel in it: a camera is no field.
// Usage: node engine/check-view.mjs
import { makeRandom } from "./random.mjs";
import { makeIsland } from "./terrain.mjs";
import { makeCameras } from "./view.mjs";
import { makeBreeze } from "../examples/hills.mjs";
import { makeStandIn } from "./test/stand-in.mjs";

const random = makeRandom(5), dt = 1 / 60;
let bad = 0, worst = 0, hits = 0, sky = 0, inCrater = 0, longest = 0, slowest = 0;
const fail = (what) => { bad++; console.log(`FAIL ${what}`); };

for (let n = 0; n < 120; n++) {
  const craters = Array.from({ length: 12 }, () => ({ x: random.range(-600, 600), z: random.range(-600, 600), radius: random.range(8, 34), depth: random.range(3, 12) }));
  const ground = makeIsland({ seed: 1 + n % 5, craters }), swell = (x, z) => 0.4 * Math.sin(x / 9) * Math.cos(z / 14), { wind } = makeBreeze({ ground, w0: random.range(-12, 12), wz0: random.range(-12, 12) });
  const water = { surface: (x, z) => Math.max(ground.height(x, z), swell(x, z)) }, stage = makeStandIn(), t = random.range(0, 300);
  const cameras = makeCameras(stage, { ground, water, wind });
  // a third look into a crater, a third across the land, and a third from far out at sea
  const far = n % 3 === 2 ? random.range(1500, 5000) : random.range(20, 900), way = random.range(-Math.PI, Math.PI), hole = craters[n % 12];
  const aim = n % 3 ? [random.range(-500, 500), 0, random.range(-500, 500)] : [hole.x, 0, hole.z];
  aim[1] = water.surface(aim[0], aim[2]) + (n % 3 ? random.range(-2, 12) : 0);
  const x = aim[0] + far * Math.cos(way), z = aim[2] + far * Math.sin(way);
  stage.camera.position.set(x, Math.max(water.surface(x, z) + 3, aim[1] + far * random.range(0, n % 3 ? 0.12 : 0.5)), z);
  stage.controls.target.set(...aim);
  cameras.step(t, dt); cameras.draw({ t, blend: 1 });

  const { x: ex, y: ey, z: ez } = stage.camera.position, to = [stage.controls.target.x - ex, stage.controls.target.y - ey, stage.controls.target.z - ez], long = Math.hypot(...to), d = to.map((v) => v / long);
  const over = (s) => { const X = ex + d[0] * s, Z = ez + d[2] * s; return ey + d[1] * s - Math.max(ground.height(X, Z), water.surface(X, Z)); };
  let s = 0;
  while (s < 5000 && over(s) > 0) s += 0.1;
  const began = performance.now(), sight = cameras.sight(t);
  slowest = Math.max(slowest, performance.now() - began);
  if (!sight || sight.range > 5000) {
    sky++;
    if (s < 5000) fail(`line ${n}: the ground is ${s.toFixed(1)} m off and the sight says ${sight?.range ?? "sky"}`);
    if (!sight) continue;
  } else {
    hits++; longest = Math.max(longest, sight.range);
    if (!(n % 3)) inCrater++;
    // where the line only just touches, the walk above can step over what the sight has found, so look there itself
    let off = Math.abs(sight.range - s);
    if (off > 1 && sight.range < s && Math.abs(over(sight.range)) < 1e-3) off = 0;
    worst = Math.max(worst, off);
    if (!(off <= 1)) fail(`line ${n}: ${sight.range} m, and the ground is ${s} m off`);
  }
  const half = sight.range / 2, w = wind(ex + d[0] * half, ey + d[1] * half, ez + d[2] * half, t, []), flat = Math.hypot(d[0], d[2]);
  // the right of somebody who looks along +x is +z, and along +z it is -x
  const right = [-d[2] / flat, d[0] / flat], blows = w[0] * right[0] + w[2] * right[1];
  if (!(Math.abs(blows - sight.crosswind) < 1e-9)) fail(`line ${n}: crosswind ${sight.crosswind}, not ${blows}`);
  if (!(Math.abs(Math.cos(sight.bearing) - d[0] / flat) + Math.abs(Math.sin(sight.bearing) - d[2] / flat) < 1e-9)) fail(`line ${n}: bearing ${sight.bearing}`);
}
if (hits < 60 || inCrater < 20 || longest < 3000) fail("too few lines met the ground to show anything");
console.log(`${hits} lines met ground or water, ${inCrater} of them aimed into a crater, the longest ${longest.toFixed(0)} m; ${sky} met none within 5 km. ${bad || "none"} wrong, the worst range ${worst.toFixed(3)} m out. The slowest took ${slowest.toFixed(1)} ms`);
process.exit(bad ? 1 : 0);
