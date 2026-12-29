// Checks the kite's browser solver against kite.sel itself, read together with the engine's field.sel.
import { writeFileSync, mkdtempSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { kite } from "./kite.mjs";
import { wmag, ground } from "../../engine/field.mjs";

const SEL_SRC = "/Users/jamescouch/dev/selection-calculus/sel";
const py = process.argv[2] || "python3";
const dir = mkdtempSync(join(tmpdir(), "kite3d-"));
const field = readFileSync(new URL("../../engine/sel/field.sel", import.meta.url), "utf8");

const cases = [
  { hand: [20, 0, 10], len: 30, t: 0, want: 1 },
  { hand: [20, 0, 10], len: 30, t: 0, want: -1 },
  { hand: [40, 0, 30], len: 45, t: 3.5, want: 1 },
  { hand: [75, 0, 70], len: 35, t: 7.0, want: -1 },
  { hand: [10, 0, 80], len: 50, t: 12.0, want: 1 },
];
let bad = 0;
for (const { hand, len, t, want } of cases) {
  const h = [hand[0], ground(hand[0], hand[2]) + 1.6, hand[2]];
  const f = join(dir, "c.sel");
  writeFileSync(f, `${field}
pick = @[p: [3]] -(${want}) * wmag(p[0], p[1], p[2], ${t})
  st (p[0] - ${h[0]})^2 + (p[1] - ${h[1].toFixed(6)})^2 + (p[2] - ${h[2]})^2 <= ${len}^2, p[1] - ground(p[0], p[2]) >= 12
pick via lbfgs seeds 0..9
`);
  const out = execFileSync(py, ["-m", "sel", "run", f, "pick"], {
    cwd: SEL_SRC, encoding: "utf8", maxBuffer: 1 << 24,
    env: { ...process.env, PYTHONPATH: "src", PYTHONDONTWRITEBYTECODE: "1" },
  });
  const note = (out.match(/converged in [^\n]+|DISAGREE|did not converge[^\n]*/) || ["?"])[0];
  const m = out.match(/p = \[([-\d.e+]+), ([-\d.e+]+), ([-\d.e+]+)\]/);
  if (!m) { console.log(`no answer from sel:\n${out}`); bad++; continue; }
  const s = [+m[1], +m[2], +m[3]], j = kite(h, len, t, want);
  const inside = Math.hypot(s[0] - h[0], s[1] - h[1], s[2] - h[2]) <= len + 1e-6 && s[1] - ground(s[0], s[2]) >= 12 - 1e-6;
  const ws = wmag(s[0], s[1], s[2], t), wj = wmag(j[0], j[1], j[2], t);
  // the browser must find wind at least as good as sel did. better is fine and does happen:
  // both are local searches over the same field, and sel's witness says when its own seeds disagree.
  const ok = inside ? (want > 0 ? wj >= ws - 1e-3 : wj <= ws + 1e-3) : true;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} hand ${hand} len ${len} t ${t} ${want > 0 ? "strongest" : "calmest "}  sel ${ws.toFixed(4)} m/s at ${s.map(v => v.toFixed(1))}  js ${wj.toFixed(4)} m/s at ${j.map(v => v.toFixed(1))}  [sel: ${note.includes("DISAGREE") ? "its own seeds disagree" : note}]`);
}
console.log(bad ? `\n${bad} of ${cases.length} disagree` : `\nall ${cases.length} agree with kite.sel`);
process.exit(bad ? 1 : 0);
