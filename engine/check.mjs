// Checks field.mjs against sel/field.sel itself: every value, at many points, from the sel.
// Usage: node check.mjs [path-to-python]. eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as F from "./field.mjs";

const py = process.argv[2] || "python3";
const here = fileURLToPath(new URL(".", import.meta.url));
const fns = [
  ["ground", (p) => F.ground(p[0], p[2]), (p) => `ground(${p[0]}, ${p[2]})`],
  ["ground_gx", (p) => F.ground_gx(p[0], p[2]), (p) => `ground_gx(${p[0]}, ${p[2]})`],
  ["ground_gz", (p) => F.ground_gz(p[0], p[2]), (p) => `ground_gz(${p[0]}, ${p[2]})`],
  ["wx", (p) => F.wx(...p), (p) => `wx(${p.join(", ")})`],
  ["wy", (p) => F.wy(...p), (p) => `wy(${p.join(", ")})`],
  ["wz", (p) => F.wz(...p), (p) => `wz(${p.join(", ")})`],
  ["wmag", (p) => F.wmag(...p), (p) => `wmag(${p.join(", ")})`],
  ["drift_x", (p) => F.drift_x(p[3]), (p) => `drift_x(${p[3]})`],
  ["drift_z", (p) => F.drift_z(p[3]), (p) => `drift_z(${p[3]})`],
  ["cloud", (p) => F.cloud(...p), (p) => `cloud(${p.join(", ")})`],
];
const pts = [];
let s = 7;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
for (let i = 0; i < 14; i++) pts.push([+(rnd() * 100).toFixed(2), +(rnd() * 160).toFixed(2), +(rnd() * 100).toFixed(2), +(rnd() * 30).toFixed(2)]);
pts.push([40, 0, 30, 0], [40, 60, 30, 5], [0, 150, 0, 12]);

const exprs = [], mine = [], names = [];
for (const [name, js, sel] of fns) for (const p of pts) { exprs.push(sel(p)); mine.push(js(p)); names.push(`${name}(${p.join(", ")})`); }
const out = execFileSync(py, ["eval_sel.py", "sel/field.sel"], {
  cwd: here, input: exprs.join("\n"), encoding: "utf8", maxBuffer: 1 << 24,
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
}).trim().split("\n").map(Number);

if (out.length !== mine.length) { console.log(`FAIL asked sel for ${mine.length} values, got ${out.length}`); process.exit(1); }

let worst = 0, worstAt = "", bad = 0;
for (let i = 0; i < out.length; i++) {
  const d = out[i] === mine[i] ? 0 : Math.abs(out[i] - mine[i]) / Math.abs(out[i]);   // relative, however small the value
  if (d > worst) { worst = d; worstAt = names[i]; }
  if (!(d <= 1e-9)) { bad++; if (bad < 6) console.log(`FAIL ${names[i]}: sel ${out[i]} js ${mine[i]}`); }
}
console.log(`${out.length} values from sel/field.sel, ${pts.length} points per function`);
console.log(bad ? `${bad} differ (worst ${worst.toExponential(2)} at ${worstAt})`
                : `all agree with sel; worst relative difference ${worst.toExponential(2)} at ${worstAt}`);
process.exit(bad ? 1 : 0);
