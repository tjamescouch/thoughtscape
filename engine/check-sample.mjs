// Checks what compile_sel.py makes against sel itself, on test/sample/sel/sample.sel.
// Usage: node engine/check-sample.mjs [path-to-python]. eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import * as made from "./test/sample/gen/sample.mjs";
import { makeRandom } from "./random.mjs";

const r = makeRandom(1), asked = [], mine = [];
for (const [name, f] of Object.entries(made)) {
  for (let i = 0; i < (typeof f === "function" ? 40 : 1); i++) {
    const p = typeof f === "function" ? Array.from({ length: f.length }, () => +r.range(-100, 100).toFixed(2)) : null;
    asked.push(p ? `${name}(${p.join(", ")})` : name);
    mine.push(p ? f(...p) : f);
  }
}
const sel = execFileSync(process.argv[2] || "python3", ["eval_sel.py", "test/sample/sel/sample.sel"], {
  cwd: fileURLToPath(new URL(".", import.meta.url)), input: asked.join("\n"), encoding: "utf8",
  env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1", SEL_SRC: process.env.SEL_SRC ?? process.env.SEL_PYTHON_SRC ?? "" },
}).trim().split("\n").map(Number);

let bad = sel.length === mine.length ? 0 : 1, worst = 0;
sel.forEach((s, i) => {
  const d = s === mine[i] ? 0 : Math.abs(s - mine[i]) / Math.abs(s);
  worst = Math.max(worst, d);
  if (!(d <= 1e-9)) { bad++; console.log(`FAIL ${asked[i]}: sel ${s} js ${mine[i]}`); }
});
console.log(`${sel.length} of ${mine.length} values from sample.sel, worst relative difference ${worst.toExponential(2)}`);
process.exit(bad ? 1 : 0);
