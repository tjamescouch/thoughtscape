// The shader text compile_sel.py makes, run on this machine's graphics card and compared with the same function's
// javascript: the sample, and every part in gen/. A part needs no shader check of its own.
//
// A shader counts in 32 bits. What that alone costs a function at a point is measured, by running its javascript with
// every step nudged by about as much as 32 bits round it. The shader may differ by 1e-5 of the value, plus four times that.
//
// Where the machine has no card, as in CI, Chrome counts in its place, and its own sin is wrong by up to 2e-4.
// That cannot show the 1e-5, only that the text compiles and is the right function: there the limit is 1e-3 of the
// largest value, and the test says so. Run this on a machine with a card after changing a .sel.
import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { makeRandom } from "../random.mjs";
import { noChrome, openBrowser } from "./browser.mjs";
import { generated, trial } from "./generated.mjs";

const COUNT = 256;

/** The part's javascript with a nudge in every step. */
async function nudged({ part, root }) {
  const text = readFileSync(new URL(`gen/${part}.mjs`, root), "utf8").replace(/^( {2}const \$\d+ = )(.*);$/gm, "$1nudge($2);");
  const made = await import(`data:text/javascript,${encodeURIComponent(`let next; export const __random = (f) => { next = f; };
const nudge = (x) => x * (1 + (next() - 0.5) * 2 ** -22);\n${text}`)}`);
  made.__random(makeRandom(1, "nudge").next);
  return made;
}

let browser, page;
describe("shader text", { skip: noChrome }, () => {
  before(async () => { browser = await openBrowser(); page = await browser.open(); });
  after(() => browser?.close());

  for (const g of generated()) {
    for (const language of ["glsl", "wgsl"]) {
      test(`${g.part}: ${language} agrees with its javascript`, async (t) => {
        const made = await import(new URL(`gen/${g.part}.${language}.mjs`, g.root)).catch((e) => { if (e.code !== "ERR_MODULE_NOT_FOUND") throw e; });
        if (!made) return t.skip(`${g.part}.sel does not ask for ${language}`);
        const cases = (await trial(g, COUNT, Math.fround)).map(([name, , points]) => ({ name, text: made[language][name], points }));
        const got = await page.run(language === "glsl" ? runGlsl : runWgsl, g.part, cases, COUNT);
        if (got === null) return t.skip(`this Chrome has no ${language === "glsl" ? "float targets" : "WebGPU"}`);

        const { emulated, values } = got;
        if (emulated) t.diagnostic(`no graphics card here (${emulated}): checked to 1e-3 of the largest value, not to 1e-5`);
        const js = await import(new URL(`gen/${g.part}.mjs`, g.root)), shaken = await nudged(g);
        for (const { name, points } of cases) {
          let shown = 0;
          const largest = Math.max(...(points ?? [null]).map((p) => Math.abs(p ? js[name](...p) : js[name])).filter(Number.isFinite));
          (points ?? [null]).forEach((p, i) => {
            const want = p ? js[name](...p) : js[name];
            if (!Number.isFinite(want)) return;             // a shader need not say nan
            shown++;
            let costs = 0;
            for (let k = 0; p && k < 8; k++) costs = Math.max(costs, Math.abs(shaken[name](...p) - want) || 0);
            const off = Math.abs(values[name][i] - want);
            assert.ok(off <= (emulated ? 1e-3 * largest : 1e-5 * Math.abs(want)) + 4 * costs, `${name}(${p ?? ""}) is ${values[name][i]} in ${language} and ${want} in javascript, off by ${off}; rounding costs ${costs}`);
          });
          assert.ok(shown > 0, `${name} has no value at any point tried`);
        }
        assert.deepEqual(page.problems, []);
      });
    }
  }
});

// ---- these two run in the page ----

async function runGlsl(part, cases, count) {
  const { createGpu } = await import("/engine/gpu.mjs");
  const gl = document.querySelector("canvas").getContext("webgl2"), gpu = createGpu(gl), out = {};
  const card = gl.getParameter(gl.getExtension("WEBGL_debug_renderer_info")?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER);
  if (!gpu.floatTargets) return null;
  for (const { name, text, points } of cases) {
    const takes = points?.[0].length ?? 0, rows = Math.max(1, Math.ceil(takes / 4)), data = new Float32Array(count * rows * 4);
    points?.forEach((p, i) => p.forEach((x, j) => { data[(count * Math.floor(j / 4) + i) * 4 + (j % 4)] = x; }));
    const from = gpu.target(count, rows), to = gpu.target(count, 1);
    from.write(data);
    const args = Array.from({ length: takes }, (_, j) => `texelFetch(points, ivec2(gl_FragCoord.x, ${Math.floor(j / 4)}), 0)[${j % 4}]`);
    const f = gpu.program(`uniform sampler2D points;\n${text}\nvoid main() { result = vec4(${part}_${name}${points ? `(${args.join(", ")})` : ""}); }`);
    gpu.run(f, to, { points: from });
    out[name] = [...to.read()].filter((_, i) => i % 4 === 0).map((x) => (Number.isFinite(x) ? x : String(x)));
  }
  gpu.dispose();
  return { emulated: /swiftshader|llvmpipe|software/i.exec(card)?.[0], values: out };
}

async function runWgsl(part, cases, count) {
  const adapter = await navigator.gpu?.requestAdapter(), device = await adapter?.requestDevice(), out = {};
  if (!device) return null;
  for (const { name, text, points } of cases) {
    const takes = points?.[0].length ?? 0, U = GPUBufferUsage;
    const from = device.createBuffer({ size: Math.max(1, takes) * count * 4, usage: U.STORAGE | U.COPY_DST });
    const to = device.createBuffer({ size: count * 4, usage: U.STORAGE | U.COPY_SRC }), read = device.createBuffer({ size: count * 4, usage: U.COPY_DST | U.MAP_READ });
    if (points) device.queue.writeBuffer(from, 0, new Float32Array(points.flat()));
    const args = Array.from({ length: takes }, (_, j) => `points[i * ${takes}u + ${j}u]`);
    const code = `@group(0) @binding(0) var<storage, read> points: array<f32>;\n@group(0) @binding(1) var<storage, read_write> made: array<f32>;\n${text}
@compute @workgroup_size(1) fn main(@builtin(global_invocation_id) at: vec3<u32>) { let i = at.x; made[i] = ${part}_${name}${points ? `(${args.join(", ")})` : ""} + 0.0 * points[0]; }`;
    const pipeline = await device.createComputePipelineAsync({ layout: "auto", compute: { module: device.createShaderModule({ code }), entryPoint: "main" } });
    const pass = device.createCommandEncoder(), c = pass.beginComputePass();
    c.setPipeline(pipeline);
    c.setBindGroup(0, device.createBindGroup({ layout: pipeline.getBindGroupLayout(0), entries: [from, to].map((buffer, binding) => ({ binding, resource: { buffer } })) }));
    c.dispatchWorkgroups(count); c.end();
    pass.copyBufferToBuffer(to, 0, read, 0, count * 4);
    device.queue.submit([pass.finish()]);
    await read.mapAsync(GPUMapMode.READ);
    out[name] = [...new Float32Array(read.getMappedRange())].map((x) => (Number.isFinite(x) ? x : String(x)));
  }
  device.destroy();
  const { vendor, architecture, device: model, description } = adapter.info;
  return { emulated: /swiftshader|llvmpipe|software/i.exec([vendor, architecture, model, description].join(" "))?.[0], values: out };
}
