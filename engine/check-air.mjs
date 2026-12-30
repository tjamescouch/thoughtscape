// Checks the wind and the sun against sel/air.sel itself: the whole wind over a hill and its shore, against sel's own
// functions put together inside sel. check-sample.mjs checks each function alone.
// Usage: node engine/check-air.mjs [path-to-python]. eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeAir, plainWind, sunAt } from "./air.mjs";
import { makeRandom } from "./random.mjs";

const python = process.argv[2] || "python3", random = makeRandom(12), seed = 77, w0 = 5.1, wz0 = -3.3, swirl = 2.8, hour = 15.5;
const hill = (x, z) => 90 * Math.exp(-(x * x + z * z) / 40000);
const ground = { height: (x, z) => hill(x, z) - 8, gradX: (x, z) => -x / 20000 * hill(x, z), gradZ: (x, z) => -z / 20000 * hill(x, z) };
const air = makeAir({ seed, ground, w0, wz0, swirl, hour }), angles = makeRandom(seed, "wind"), p = angles.range(0, 2 * Math.PI), q = angles.range(0, 2 * Math.PI);

const asked = [], mine = [];
const ask = (values, ...texts) => { mine.push(...values); asked.push(...texts); };
for (let i = 0; i < 60; i++) {
  const x = random.range(-420, 420), z = random.range(-420, 420), t = random.range(0, 4000), g = ground.height(x, z);
  const y = i % 4 ? g + random.range(-2, 350) : Math.max(g, 0) + 0.05, h = `max(0, ${y} - max(${g}, 0))`, wet = `shore(${g}, 0)`;
  const at = `${x}, ${z}, ${h}, ${t}`, level = `${w0}, ${wz0}, ${swirl}, ${p}, ${q}`, u = `wind_x(${at}, ${level})`, v = `wind_z(${at}, ${level})`;
  const up = `wind_y(${at}, ${u}, ${v}, ${ground.gradX(x, z)} * ${wet}, ${ground.gradZ(x, z)} * ${wet}, ${swirl}, ${p}, ${q}, sun_x(${hour}), sun_y(${hour}), sun_z(${hour}))`;
  ask(air.wind(x, y, z, t), u, up, v);
  const plain = [x, y, z, w0, wz0, swirl];
  ask(plainWind(...plain), ...["x", "y", "z"].map((k) => `plain_${k}(${plain.join(", ")})`));
}
for (let h = 0.3; h < 24; h += 1.7) ask(sunAt(h), ...["x", "y", "z"].map((k) => `sun_${k}(${h})`));

const sel = execFileSync(python, ["eval_sel.py", "sel/air.sel"], {
  cwd: fileURLToPath(new URL(".", import.meta.url)), input: asked.join("\n"), encoding: "utf8", maxBuffer: 1 << 24,
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
}).trim().split("\n").map(Number);

let bad = sel.length === mine.length ? 0 : 1, worst = 0;
if (bad) console.log(`FAIL asked sel for ${mine.length} values, got ${sel.length}`);
sel.forEach((s, i) => {
  const d = Math.abs(s - mine[i]) / Math.max(Math.abs(s), 1e-3);        // m/s; a wind that crosses 0 has no relative error
  if (!(d <= 1e-9)) { bad++; console.log(`FAIL ${asked[i]}: sel ${s} js ${mine[i]}`); } else worst = Math.max(worst, d);
});
console.log(`${mine.length} values of the wind over a hill, ${bad || "none"} wrong, worst relative difference of the rest ${worst.toExponential(2)}`);
process.exit(bad ? 1 : 0);
