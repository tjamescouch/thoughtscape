// Finds what compile_sel.py has made, and points to try it at. For check-sample.mjs and the tests.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { makeRandom } from "../random.mjs";

/** Every compiled part: { part, root }, the sample first. */
export function generated() {
  return [new URL("sample/", import.meta.url), new URL("../", import.meta.url)].flatMap((root) => {
    const gen = new URL("gen/", root);
    return (existsSync(gen) ? readdirSync(gen) : []).filter((f) => /^\w+\.mjs$/.test(f)).sort().map((f) => ({ part: f.slice(0, -4), root }));
  });
}

/** Its functions and numbers, each [name, value, points], in the ranges its .sel states and else at several sizes. */
export async function trial({ part, root }, count, fix = (x) => +x.toPrecision(6)) {
  const made = await import(new URL(`gen/${part}.mjs`, root)), text = readFileSync(new URL(`gen/${part}.mjs`, root), "utf8");
  const ranges = Object.fromEntries([...readFileSync(new URL(`sel/${part}.sel`, root), "utf8").matchAll(/^\s*--\s*compile:\s*range\s+(\S+)\s+(\S+)\s+(\S+)\s*$/gm)]
    .map(([, name, from, to]) => [name, [Number(from), Number(to)]]));
  const r = makeRandom(1, part);
  return Object.entries(made).map(([name, value]) => {
    if (typeof value !== "function") return [name, value, null];
    const names = text.match(new RegExp(`^export function ${name.replace(/\$/g, "\\$")}\\((.*?)\\)`, "m"))[1].split(", ");
    return [name, value, Array.from({ length: count }, (_, i) => names.map((n) => {
      const [from, to] = ranges[n] ?? [-100, 100];
      return fix(r.range(from, to) * (from < 0 && to > 0 ? [1, 0.1, 0.01, 0.00001][i % 4] : 1));     // small ones too
    }))];
  });
}
