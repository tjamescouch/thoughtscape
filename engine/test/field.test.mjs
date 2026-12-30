// What owl/components/physical-field-engine.md says of the browser's copy that needs no sel to check.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as F from "../field.mjs";

test("the clouds drift with the prevailing wind, as it freshens, drops and veers", () => {
  // far from the hill there is only the carried pattern: the same air must hold the same water later on
  const at = [2000, 100, 2000], STEP = 0.01;
  let [x, y, z] = at, seen = 0;
  for (let i = 0; i < 6000; i++) {
    const t = i * STEP, was = F.cloud(...at, 0);
    if (i % 500 === 0) {
      assert.ok(Math.abs(F.cloud(x, y, z, t) - was) < 1e-4, `after ${t} s the air held ${F.cloud(x, y, z, t)}, not ${was}`);
      seen = Math.max(seen, was);
    }
    x += F.u0(t + STEP / 2) * STEP; z += F.v0(t + STEP / 2) * STEP;     // carried by the wind, step by step
  }
  assert.ok(seen > 0.05, "there was no cloud to follow");
});

test("every function names the exact sel line it came from", () => {
  const sel = readFileSync(new URL("../sel/field.sel", import.meta.url), "utf8").split("\n");
  const js = readFileSync(new URL("../field.mjs", import.meta.url), "utf8").split("\n");
  const named = new Set();
  js.forEach((line, i) => {
    const name = line.match(/^export const (\w+)/)?.[1];
    if (!name || name === "windVec") return;                 // three sel lines together, and says so
    const note = js[i - 1].match(/^\/\*\* sel: (.*?)(  -- .*)? \*\/$/)?.[1];
    assert.ok(sel.includes(note), `${name} names a line that is not in field.sel: ${note}`);
    assert.match(note, new RegExp(`^${name}\\b`, "i"));
    named.add(note);
  });
  for (const line of sel.filter((l) => /^\w+(\(.*?\))? = /.test(l))) assert.ok(named.has(line), `no browser copy of: ${line}`);
});
