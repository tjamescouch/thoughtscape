// Checks the kite's browser solver against kite.sel itself, read together with the engine's field.sel.
// A case passes only when both answers are inside the string and clear of the hill, and the browser's
// wind is at least as good as sel's.
import { writeFileSync, mkdtempSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { kite, CLEAR } from "./kite.mjs";
import { wmag, ground } from "../../engine/field.mjs";

const ASK = fileURLToPath(new URL("../../engine/eval_sel.py", import.meta.url));   // it says where sel is looked for
const py = process.argv[2] || "python3";
const dir = mkdtempSync(join(tmpdir(), "kite3d-"));
const field = readFileSync(new URL("../../engine/sel/field.sel", import.meta.url), "utf8");
// the choice as kite.sel writes it, with its parameters given values: only the solver line is ours
const [, params, choice] = readFileSync(new URL("./kite.sel", import.meta.url), "utf8").match(/^kite\((.*?)\) = ([^]*)$/m);
const LIMIT = 1e-6;                                  // metres outside the string or under the floor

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
  const given = { hx: h[0], hy: h[1], hz: h[2], len, t, want };
  writeFileSync(f, `${field}
${params.split(", ").map((k) => `${k} = ${given[k]}`).join("\n")}
pick = ${choice.trimEnd()}
pick via lbfgs seeds 0..9
`);
  const { values, says: out } = JSON.parse(execFileSync(py, [ASK, "--solve", "pick", f], {
    encoding: "utf8", maxBuffer: 1 << 24, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  }));
  const note = (out.match(/converged in [^\n]+|DISAGREE|did not converge[^\n]*/) || ["?"])[0];
  const s = values.p, j = kite(h, len, t, want);
  const ws = wmag(s[0], s[1], s[2], t), wj = wmag(j[0], j[1], j[2], t);
  const faults = [];
  for (const [who, p] of [["sel", s], ["js", j]]) {
    const over = Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]) - len, low = CLEAR - (p[1] - ground(p[0], p[2]));
    if (!(over <= LIMIT)) faults.push(`${who} stretches the string by ${over.toPrecision(3)} m`);
    if (!(low <= LIMIT)) faults.push(`${who} is ${low.toPrecision(3)} m under the floor`);
  }
  // the browser must find wind at least as good as sel did. better is fine and does happen:
  // both are local searches over the same field, and sel's witness says when its own seeds disagree.
  if (!(want > 0 ? wj >= ws - 1e-3 : wj <= ws + 1e-3)) faults.push("js finds worse wind than sel");
  const ok = !faults.length;
  if (!ok) bad++;
  console.log(`${ok ? "ok  " : "FAIL"} hand ${hand} len ${len} t ${t} ${want > 0 ? "strongest" : "calmest "}  sel ${ws.toFixed(4)} m/s at ${s.map(v => v.toFixed(1))}  js ${wj.toFixed(4)} m/s at ${j.map(v => v.toFixed(1))}  [sel: ${note.includes("DISAGREE") ? "its own seeds disagree" : note}]${faults.map((x) => `\n       ${x}`).join("")}`);
}
console.log(bad ? `\n${bad} of ${cases.length} fail` : `\nall ${cases.length} agree with kite.sel`);
process.exit(bad ? 1 : 0);
