// Checks sel.mjs against wind.sel itself: writes one .sel per case, runs `sel run`, compares.
// Usage: node check.mjs [path-to-python]
import { writeFileSync, mkdtempSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { kite, wind } from "./sel.mjs";

const SEL_SRC = "/Users/jamescouch/dev/selection-calculus/sel";
const py = process.argv[2] || "python3";
const dir = mkdtempSync(join(tmpdir(), "kite-"));
const cases = [
  [20, 10, 15, 0, 1], [20, 10, 15, 0, -1], [40, 30, 20, 0, 1], [40, 30, 20, 0, -1],
  [5, 5, 40, 1.5, 1], [70, 60, 25, 1.5, -1], [0, 60, 30, 3, 1], [55, 10, 12, 3, -1],
];
let worst = 0, fails = 0;
for (const [hx, hz, len, t, want] of cases) {
  const f = join(dir, `c.sel`);
  // the hill and the wind come from wind.sel itself, never from a copy kept here
  const field = readFileSync(new URL("./wind.sel", import.meta.url), "utf8")
    .split("\n").filter((l) => !l.startsWith("kite(")).join("\n");
  writeFileSync(f, `${field}
pick = @[p: [2]] -(${want}) * wind(p[0], p[1], ${t}) st (p[0] - ${hx})^2 + (p[1] - ${hz})^2 <= ${len}^2
pick via lbfgs seeds 0..7
`);
  const out = execFileSync(py, ["-m", "sel", "run", f, "pick"], {
    cwd: SEL_SRC, encoding: "utf8",
    env: { ...process.env, PYTHONPATH: "src", PYTHONDONTWRITEBYTECODE: "1" },
  });
  const m = out.match(/p = \[([-\d.e+]+), ([-\d.e+]+)\]/);
  if (!m) { console.log(`no answer from sel for ${hx},${hz},${len},${t},${want}\n${out}`); fails++; continue; }
  const s = [parseFloat(m[1]), parseFloat(m[2])], j = kite(hx, hz, len, t, want);
  // Compare the wind each one found: two points can tie on a flat ridge.
  const dw = Math.abs(wind(s[0], s[1], t) - wind(j[0], j[1], t));
  const dp = Math.hypot(s[0] - j[0], s[1] - j[1]);
  const ok = dp <= 0.01 || dw <= 1e-5; // a tie: both points sit in wind the same to 1e-5 m/s
  worst = Math.max(worst, ok ? dp : Infinity);
  if (!ok) fails++;
  console.log(`${ok ? "ok  " : "FAIL"} hand ${hx},${hz} len ${len} t ${t} ${want > 0 ? "strongest" : "calmest "}  sel ${s.map(v=>v.toFixed(3))}  js ${j.map(v=>v.toFixed(3))}  dist ${dp.toFixed(4)} m  wind diff ${dw.toExponential(1)}`);
}
console.log(fails ? `\n${fails} of ${cases.length} disagree` : `\nall ${cases.length} agree with sel`);
process.exit(fails ? 1 : 0);
