// Checks the ground against sel/terrain.sel itself: an island with craters, height and both slopes, against what sel
// says of the bare island less each crater, with sel's own derivatives. check-sample.mjs checks each function alone.
// Usage: node engine/check-terrain.mjs [path-to-python]. eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { makeRandom } from "./random.mjs";
import { makeIsland } from "./terrain.mjs";

const python = process.argv[2] || "python3", random = makeRandom(12);
const shape = { seed: 4711, c0: 0.95, c1: 1.08, c2: 6.5 }, numbers = Object.values(shape).join(", ");
const craters = [[60, -40, 4.6, 2.4], [66, -37, 16, 5.5], [-300, 210, 8.5, 3.2], [55, -48, 3.2, 1.6]];
const ground = makeIsland({ ...shape, craters: craters.map(([x, z, radius, depth]) => ({ x, z, radius, depth })) });

const places = [];
for (let i = 0; i < 12; i++) places.push([random.range(-1700, 1700), random.range(-1700, 1700)]);
for (const [x, z, radius] of craters) for (let i = 0; i < 6; i++) places.push([x + random.range(-1.5, 1.5) * radius, z + random.range(-1.5, 1.5) * radius]);

const asked = [], mine = [];
for (const [x, z] of places) for (const [whole, part, js] of [["height", "crater", "height"], ["height_gx", "crater_gx", "gradX"], ["height_gz", "crater_gz", "gradZ"]]) {
  const less = craters.filter(([cx, cz, r]) => Math.hypot(x - cx, z - cz) < 2 * r).map(([cx, cz, r, d]) => ` - ${part}(${x - cx}, ${z - cz}, ${r}, ${d})`);
  asked.push(`${whole}(${x}, ${z}, ${numbers})${less.join("")}`);
  mine.push(ground[js](x, z));
}
const sel = execFileSync(python, ["eval_sel.py", "sel/terrain.sel"], {
  cwd: fileURLToPath(new URL(".", import.meta.url)), input: asked.join("\n"), encoding: "utf8", maxBuffer: 1 << 24,
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
}).trim().split("\n").map(Number);

let bad = sel.length === mine.length ? 0 : 1, worst = 0;
if (bad) console.log(`FAIL asked sel for ${mine.length} values, got ${sel.length}`);
sel.forEach((s, i) => {
  const d = s === mine[i] ? 0 : Math.abs(s - mine[i]) / Math.abs(s);
  if (!(d <= 1e-9)) { bad++; console.log(`FAIL ${asked[i]}: sel ${s} js ${mine[i]}`); } else worst = Math.max(worst, d);
});
console.log(`${mine.length} values of a cratered island, ${bad || "none"} wrong, worst relative difference of the rest ${worst.toExponential(2)}`);
process.exit(bad ? 1 : 0);
