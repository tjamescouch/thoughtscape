// Checks the sea against sel/water.sel itself: swell, its slopes, and the current beside a shore, as the parts that
// swim and draw get them. check-sample.mjs checks each function alone, and engine/test/water-flow.test.mjs that the
// flow is made of those functions.
// Usage: node engine/check-water.mjs [path-to-python]. eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeRandom } from "./random.mjs";
import { drift, makeSwellSea, swell, swellGradX, swellGradZ } from "./water.mjs";

const python = process.argv[2] || "python3", random = makeRandom(21), asked = [], mine = [];
const ask = (expression, value) => { asked.push(expression); mine.push(value); };

for (let i = 0; i < 16; i++) {
  const [x, z, t, w0, wz0] = [random.range(-1700, 1700), random.range(-1700, 1700), random.range(0, 600), random.range(-14, 14), random.range(-14, 14)];
  const at = `${x}, ${z}, ${t}, ${w0}, ${wz0}`;
  ask(`swell(${at})`, swell(x, z, t, w0, wz0));
  ask(`swell_gx(${at})`, swellGradX(x, z, t, w0, wz0));
  ask(`swell_gz(${at})`, swellGradZ(x, z, t, w0, wz0));

  const deep = random.range(0.1, i % 2 ? 14 : 40), gx = random.range(-0.5, 0.5), gz = random.range(-0.5, 0.5);
  const ground = { height: () => -deep, gradX: () => gx, gradZ: () => gz }, sea = makeSwellSea({ ground, w0, wz0 });
  const u = `current_x(${x}, ${z}, ${t}, ${w0})`, w = `current_z(${x}, ${z}, ${t}, ${wz0})`, near = `${u}, ${w}, ${deep}, ${gx}, ${gz}`;
  const [mx, mz] = drift(x, z, t, sea);
  ask(`turned(${u}, ${gx}, ${near})`, mx);
  ask(`turned(${w}, ${gz}, ${near})`, mz);
  sea.step(t, 0);
  ask(`swell(${at}) * ${deep} / (${deep} + 3)`, sea.surface(x, z));
}
const sel = execFileSync(python, ["eval_sel.py", "sel/water.sel"], {
  cwd: fileURLToPath(new URL(".", import.meta.url)), input: asked.join("\n"), encoding: "utf8", maxBuffer: 1 << 24,
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
}).trim().split("\n").map(Number);

let bad = sel.length === mine.length ? 0 : 1, worst = 0;
if (bad) console.log(`FAIL asked sel for ${mine.length} values, got ${sel.length}`);
sel.forEach((s, i) => {
  const d = s === mine[i] ? 0 : Math.abs(s - mine[i]) / Math.abs(s);
  if (!(d <= 1e-9)) { bad++; console.log(`FAIL ${asked[i]}: sel ${s} js ${mine[i]}`); } else worst = Math.max(worst, d);
});
console.log(`${mine.length} values of the sea, ${bad || "none"} wrong, worst relative difference of the rest ${worst.toExponential(2)}`);
process.exit(bad ? 1 : 0);
