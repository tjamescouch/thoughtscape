// Checks the javascript compile_sel.py makes against sel itself: the sample, and every part in gen/.
// A part needs no check of its own for this. Usage: node engine/check-sample.mjs [path-to-python] [part]
// eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { generated, trial } from "./test/generated.mjs";

const [python = "python3", only] = process.argv.slice(2);
const parts = generated().filter((g) => !only || g.part === only);
if (!parts.length) { console.log(`FAIL there is no gen/${only}.mjs`); process.exit(1); }

let bad = 0;
for (const g of parts) {
  const asked = [], mine = [], from = [];
  for (const [name, value, points] of await trial(g, 40)) {
    for (const p of points ?? [null]) {
      asked.push(p ? `${name}(${p.join(", ")})` : name);
      mine.push(p ? value(...p) : value);
      from.push(name);
    }
  }
  // sel says nan or a complex number where there is no value; there the javascript must say nan too
  const sel = execFileSync(python, ["eval_sel.py", fileURLToPath(new URL(`sel/${g.part}.sel`, g.root))], {
    cwd: fileURLToPath(new URL(".", import.meta.url)), input: asked.join("\n"), encoding: "utf8", maxBuffer: 1 << 26,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  }).trim().split("\n").map((s) => (s === "inf" ? Infinity : s === "-inf" ? -Infinity : Number(s)));

  let worst = 0;
  const shown = new Set(), wrong = [];
  if (sel.length !== mine.length) wrong.push(`asked sel for ${mine.length} values, got ${sel.length}`);
  sel.forEach((s, i) => {
    if (!Number.isFinite(s) && !Number.isFinite(mine[i])) return;
    shown.add(from[i]);
    const d = s === mine[i] ? 0 : Math.abs(s - mine[i]) / Math.abs(s);
    if (!(d <= 1e-9)) wrong.push(`${asked[i]}: sel ${s} js ${mine[i]}`);
    else worst = Math.max(worst, d);
  });
  for (const name of new Set(from)) if (!shown.has(name)) wrong.push(`${name} has no value at any point tried, so nothing was checked`);
  for (const w of wrong.slice(0, 6)) console.log(`FAIL ${g.part}: ${w}`);
  bad += wrong.length;
  console.log(`${g.part}: ${mine.length} values, ${wrong.length || "none"} wrong, worst relative difference of the rest ${worst.toExponential(2)}`);
}
process.exit(bad ? 1 : 0);
