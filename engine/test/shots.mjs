// The shots that aimShell is held to, for flight.test.mjs and check-flight.mjs: all within its reach, on the level, over
// hills, into craters, and in still air, steady wind and gusts.
import { makeRandom } from "../random.mjs";
import { makeBreeze, makeHills } from "../../examples/hills.mjs";

export const SHOTS = [];
const random = makeRandom(41);
for (let i = 0; i < 48; i++) {
  const seed = 1 + i % 6, craters = i % 4 === 3 ? [{ x: random.range(-300, 300), z: random.range(-300, 300), radius: 20, depth: 7 }] : [];
  const land = { seed, tallest: [0, 60, 95][i % 3], craters }, air = { w0: i % 5 ? random.range(-14, 14) : 0, wz0: i % 5 ? random.range(-9, 9) : 0, gusts: i % 2 ? 0.25 : 0 };
  const ground = makeHills(land), { wind } = makeBreeze({ ground, ...air });
  const x = random.range(-500, 500), z = random.range(-500, 500), way = random.range(-Math.PI, Math.PI), far = random.range(60, 900);
  let tx = x + far * Math.cos(way), tz = z + far * Math.sin(way);
  if (craters.length) [tx, tz] = [craters[0].x + random.range(-12, 12), craters[0].z + random.range(-12, 12)];
  SHOTS.push({ land, air, ground, wind, start: [x, ground.height(x, z) + 3, z], t: random.range(0, 300), target: [tx, ground.height(tx, tz), tz] });
}
