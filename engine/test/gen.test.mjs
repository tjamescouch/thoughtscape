// Generated files match their .sel, checked with neither compiler. New parts are found by themselves.
import { test } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";

for (const root of [new URL("../", import.meta.url), new URL("sample/", import.meta.url)]) {
  const gen = new URL("gen/", root);
  for (const file of existsSync(gen) ? readdirSync(gen).filter((f) => f.endsWith(".mjs")) : []) {
    test(`${file} was made from its .sel as it is now`, () => {
      const part = file.split(".")[0], text = readFileSync(new URL(file, gen), "utf8");
      const hash = createHash("sha256").update(readFileSync(new URL(`sel/${part}.sel`, root))).digest("hex");
      assert.equal(text.match(/^\/\/ sha256 of sel\/(\S+)\.sel: ([0-9a-f]{64})$/m)?.[2], hash,
        `run: python3 engine/tools/compile_sel.py ${part}`);
      assert.match(text, /^\/\/ sel \d\S*, sel2metal \d\S*$/m);
    });
  }
}

test("the sample's three languages hold the same functions, and its javascript is right", async () => {
  const js = await import("./sample/gen/sample.mjs");
  const { glsl } = await import("./sample/gen/sample.glsl.mjs");
  const { wgsl } = await import("./sample/gen/sample.wgsl.mjs");
  assert.deepEqual(Object.keys(glsl), Object.keys(wgsl));
  assert.deepEqual(Object.keys(glsl).sort(), Object.keys(js).sort());
  assert.equal(js.exact, 0.123456789012345);
  const hill = (x, z) => 60 * Math.exp(-((x - 40) ** 2 + (z - 30) ** 2) / 1800);
  assert.ok(Math.abs(js.hill(12, 7) - hill(12, 7)) < 1e-12);
  assert.ok(Math.abs(js.hill_gx(12, 7) - (hill(12.001, 7) - hill(11.999, 7)) / 0.002) < 1e-6);
});
