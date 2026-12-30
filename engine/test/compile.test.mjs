// What compile_sel.py refuses, each in a line that says what to do. It needs both compilers. Without them it is skipped,
// but not in CI, which has them: there a missing one fails.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const tool = fileURLToPath(new URL("../tools/compile_sel.py", import.meta.url));

function compile(text, part = "try") {
  const root = mkdtempSync(join(tmpdir(), "compile-sel-"));
  try {
    mkdirSync(join(root, "sel")); mkdirSync(join(root, "gen"));
    writeFileSync(join(root, "sel", `${part}.sel`), text);
    const run = spawnSync("python3", [tool, part, "--root", root], { encoding: "utf8" });
    const files = Object.fromEntries(readdirSync(join(root, "gen")).map((f) => [f, readFileSync(join(root, "gen", f), "utf8")]));
    return { said: `${run.error ?? ""}${run.stderr}`, ok: run.status === 0, files };
  } finally { rmSync(root, { recursive: true }); }
}

const first = compile("f(x) = x");
const skip = !process.env.CI && !first.ok && /ENOENT|not found/.test(first.said) && "sel, sel2metal or python3 is not on this machine";

for (const [what, text, says, part] of [
  ["a slip in the sel", "f(x) = (x", /try\.sel: line 1, col 10: expected '\)'/],
  ["a function without its parameters", "f = \\x. x^2", /f is a function without its parameters; write {2}f\(x\) =/],
  ["a function that chooses", "f(x) = @[p] (p - x)^2", /f makes a choice with @/],
  ["a whole power above 64", "f(x) = x^70", /it takes the power 70/],
  ["a function with no value where it is tried", "f(x) = log(x - 5000)", /f has no value at any point.*-- compile: range x from to/],
  ["a range the wrong way round", "-- compile: range x 9 1\nf(x) = x", /is not a range/],
  ["a range of nothing", "-- compile: range y 1 9\nf(x) = x", /names no parameter/],
  ["a name shaders keep", "f(x) = x", /names that start with gl_/, "gl_sea"],
  ["the other name shaders keep", "f(x) = x", /names that start with gl_/, "webgl"],
]) {
  test(`compile_sel refuses ${what}`, { skip }, () => {
    const { said, ok, files } = compile(text, part);
    assert.ok(!ok);
    assert.match(said, says);
    assert.match(said, /Nothing was written\.\n$/);
    assert.doesNotMatch(said, /Traceback/);
    assert.deepEqual(files, {});
  });
}

test("compile_sel takes a range, a power of nought, and a part called glider", { skip }, () => {
  assert.ok(first.ok, first.said);
  assert.ok(compile("-- compile: range x 5001 9000\nf(x) = log(x - 5000)").ok);
  assert.match(compile("f(x) = 3 + x^0", "glider").files["glider.mjs"], /return 4;/);
});
