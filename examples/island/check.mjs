// Dual-Oracle Differential Check: compares examples/island/gen/island.mjs and examples/island/island.mjs
// directly against upstream Python Selection Calculus (`sel`) on examples/island/island.sel,
// including symbolic derivatives ('[x], '[z], '[ox], '[oz]), compound fields, recurrences, and @ L-BFGS solving.
// Usage: node examples/island/check.mjs [path-to-python]
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import * as gen from "./gen/island.mjs";
import {
  createBuoy,
  makeArchipelago,
  makeIslandAir,
  makeLaw,
  solveBestTrim,
  stepBallisticBody,
  stepBuoyBody,
} from "./island.mjs";
import { makeRandom } from "../../engine/random.mjs";

const python = process.argv[2] || "python3";
const evalSel = fileURLToPath(new URL("../../engine/eval_sel.py", import.meta.url));
const selPath = fileURLToPath(new URL("./island.sel", import.meta.url));
const selSource = readFileSync(selPath, "utf8");
const tmp = mkdtempSync(join(tmpdir(), "island-sel-"));

function runSel(file, exprs) {
  return execFileSync(python, [evalSel, file], {
    input: exprs.join("\n"),
    encoding: "utf8",
    maxBuffer: 1 << 25,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  }).trim().split("\n").map(Number);
}

function solveSel(file, target) {
  return JSON.parse(execFileSync(python, [evalSel, "--solve", target, file], {
    encoding: "utf8",
    maxBuffer: 1 << 25,
    env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" },
  }));
}

const num = (v) => (v < 0 ? `(0.0 - ${-v})` : `${v}`);
const rnd = makeRandom(31337, "island-check");
let bad = 0, worst = 0;

function compareBatch(label, exprs, jsValues, scale = 1e-6) {
  const selValues = runSel(selPath, exprs);
  if (selValues.length !== jsValues.length) {
    console.log(`FAIL ${label}: expected ${jsValues.length} values, got ${selValues.length}`);
    bad++;
    return;
  }
  let localWorst = 0;
  for (let i = 0; i < selValues.length; i++) {
    const s = selValues[i], j = jsValues[i];
    const rel = s === j ? 0 : Math.abs(s - j) / Math.max(Math.abs(s), scale);
    if (!(rel <= 1e-9)) {
      bad++;
      if (bad <= 8) console.log(`FAIL ${label} [${exprs[i]}]: sel=${s} js=${j} rel=${rel.toExponential(2)}`);
    } else {
      localWorst = Math.max(localWorst, rel);
      worst = Math.max(worst, rel);
    }
  }
  console.log(`ok   ${label}: ${jsValues.length} evaluations agree with sel (worst rel diff ${localWorst.toExponential(2)})`);
}

// 1. Deformed archipelago terrain + analytical gradients ('[x], '[z], '[ox], '[oz])
{
  const craters = [
    { x: 38, z: 0, radius: 36, depth: 8.5 },
    { x: -115, z: 42, radius: 28, depth: -6.2 },
  ];
  const ground = makeArchipelago({ seed: 42, craters });
  const exprs = [], jsVals = [];
  for (let i = 0; i < 24; i++) {
    const x = +rnd.range(-520, 520).toFixed(2), z = +rnd.range(-520, 520).toFixed(2);
    for (const [baseFn, deltaFn, jsFn] of [
      ["archipelago", "crater_delta", "height"],
      ["archipelago_gx", "crater_delta_gx", "gradX"],
      ["archipelago_gz", "crater_delta_gz", "gradZ"],
    ]) {
      const terms = craters
        .filter((c) => Math.hypot(x - c.x, z - c.z) < 2 * c.radius)
        .map((c) => ` - ${deltaFn}(${num(x - c.x)}, ${num(z - c.z)}, ${c.radius}, ${num(c.depth)})`);
      exprs.push(`${baseFn}(${num(x)}, ${num(z)}, 42)${terms.join("")}`);
      jsVals.push(ground[jsFn](x, z));
    }
  }
  compareBatch("archipelago & crater analytical derivatives", exprs, jsVals, 1e-4);
}

// 2. Shallow-water Audusse hydrostatic + Rusanov + Heun + friction kernels across Earth & Titan gravities
{
  const exprs = [], jsVals = [];
  for (const g of [9.81, 1.352, 3.71]) {
    for (let i = 0; i < 12; i++) {
      const hl = +rnd.range(0.05, 14).toFixed(3), hr = +rnd.range(0.05, 14).toFixed(3);
      const ul = +rnd.range(-6, 6).toFixed(3), ur = +rnd.range(-6, 6).toFixed(3);
      const vl = +rnd.range(-4, 4).toFixed(3), vr = +rnd.range(-4, 4).toFixed(3);
      const bl = +rnd.range(-12, 4).toFixed(3), br = +rnd.range(-12, 4).toFixed(3);
      const a = gen.swe_quick(hl, ul, hr, ur, g);
      exprs.push(`swe_quick(${hl}, ${num(ul)}, ${hr}, ${num(ur)}, ${g})`);
      jsVals.push(a);
      exprs.push(`swe_flux_h(${hl}, ${num(ul)}, ${hr}, ${num(ur)}, ${a})`);
      jsVals.push(gen.swe_flux_h(hl, ul, hr, ur, a));
      exprs.push(`swe_flux_q(${hl}, ${num(ul)}, ${hr}, ${num(ur)}, ${a}, ${g})`);
      jsVals.push(gen.swe_flux_q(hl, ul, hr, ur, a, g));
      exprs.push(`swe_flux_v(${hl}, ${num(ul)}, ${num(vl)}, ${hr}, ${num(ur)}, ${num(vr)}, ${a})`);
      jsVals.push(gen.swe_flux_v(hl, ul, vl, hr, ur, vr, a));
      exprs.push(`swe_above(${hl}, ${num(hl + bl)}, ${num(bl)}, ${num(br)})`);
      jsVals.push(gen.swe_above(hl, hl + bl, bl, br));
    }
  }
  compareBatch("shallow-water Rusanov & Audusse fluxes", exprs, jsVals, 1e-4);
}

// 3. 3D terrain-deflected wind, ridge updraft, glider polar, ballistic & buoyancy kernels
{
  const ground = makeArchipelago({ seed: 42 });
  const law = makeLaw("earth");
  const air = makeIslandAir({ ground, law });
  const exprs = [], jsVals = [];
  for (let i = 0; i < 18; i++) {
    const x = +rnd.range(-400, 400).toFixed(2), z = +rnd.range(-400, 400).toFixed(2);
    const b = ground.height(x, z), y = +(Math.max(b, 0) + rnd.range(2, 180)).toFixed(2), t = +rnd.range(0, 200).toFixed(2);
    const agl = Math.max(0, y - Math.max(b, 0)), mask = gen.air_shore_mask(b, 0);
    const gx = ground.gradX(x, z) * mask, gz = ground.gradZ(x, z) * mask;
    const w = air.wind(x, y, z, t, [0, 0, 0]);
    const uxExpr = `air_wx(${num(x)}, ${num(z)}, ${agl}, ${t}, ${num(law.w0)}, ${num(law.wz0)}, ${law.swirl})`;
    const uzExpr = `air_wz(${num(x)}, ${num(z)}, ${agl}, ${t}, ${num(law.w0)}, ${num(law.wz0)}, ${law.swirl})`;
    exprs.push(uxExpr); jsVals.push(w[0]);
    exprs.push(uzExpr); jsVals.push(w[2]);
    exprs.push(`air_wy(${num(x)}, ${num(z)}, ${agl}, ${t}, ${num(w[0])}, ${num(w[2])}, ${num(gx)}, ${num(gz)}, ${law.swirl}, ${law.thermal})`);
    jsVals.push(w[1]);

    const v = +rnd.range(8, 42).toFixed(2), bank = +rnd.range(-0.65, 0.65).toFixed(3);
    const g = i % 2 ? 9.81 : 1.352, rho = i % 2 ? 1.0 : 4.4;
    exprs.push(`glide_sink(${v}, ${num(bank)}, ${g}, ${rho})`);
    jsVals.push(gen.glide_sink(v, bank, g, rho));
    exprs.push(`glide_turn(${v}, ${num(bank)}, ${g})`);
    jsVals.push(gen.glide_turn(v, bank, g));
    exprs.push(`energy_height(${num(y)}, ${v}, ${g})`);
    jsVals.push(gen.energy_height(y, v, g));
  }
  // Ballistic & Buoyancy step parity
  const slip = Math.hypot(24 - (-8), 18 - 2, -12 - 3);
  exprs.push(`ballistic_vel(24, (0.0 - 8), 0, ${slip}, 0.004, 0.02)`);
  jsVals.push(gen.ballistic_vel(24, -8, 0, slip, 0.004, 0.02));
  exprs.push(`ballistic_vel(18, 2, (0.0 - 9.81), ${slip}, 0.004, 0.02)`);
  jsVals.push(gen.ballistic_vel(18, 2, -9.81, slip, 0.004, 0.02));

  const flatSea = { isWet: () => true, surface: () => 0, flow: (_, __, o = []) => { o[0] = 1.8; o[1] = -0.9; return o; } };
  const flatBed = { height: () => -6, gradX: () => 0, gradZ: () => 0 };
  const buoy = createBuoy({ x: 0, y: -0.4, z: 0, radius: 1.6, cWater: 3.4, cAir: 0.22, dampY: 3.8 });
  const sub = gen.buoy_submerged(-0.4, 0, 1.6);
  stepBuoyBody(buoy, 0, 0.02, { wind: () => [-6, 0, 2] }, flatBed, flatSea, makeLaw("earth"));
  exprs.push(`buoy_vy(0, 9.81, ${sub}, 2.0, 3.8, 0.02)`);
  jsVals.push(buoy.velocity[1]);
  exprs.push(`buoy_vh(0, 1.8, (0.0 - 6), ${sub}, 3.4, 0.22, 0.02)`);
  jsVals.push(buoy.velocity[0]);

  compareBatch("3D ridge wind, glider polar, ballistic & buoyancy kernels", exprs, jsVals, 1e-4);
}

// 4. Constrained @ optimization in sel (best_trim via L-BFGS) vs JS solver vs exact calculus 3^(-1/4) * V_trim
for (const [label, g, rho] of [["Earth", 9.81, 1.0], ["Titan", 1.352, 4.4]]) {
  const caseFile = join(tmp, `trim-${label}.sel`);
  writeFileSync(caseFile, `${selSource}\npick = best_trim(${g}, ${rho})\npick via lbfgs seeds 0..5\n`);
  const solved = solveSel(caseFile, "pick");
  const [selBank, selSpeed] = solved.values.u;
  const jsBest = solveBestTrim(g, rho);
  const exactSpeed = Math.pow(3, -0.25) * gen.glide_v_trim(g, rho);
  const exactSink = gen.glide_sink(exactSpeed, 0, g, rho);
  const selSink = gen.glide_sink(selSpeed, selBank, g, rho);

  if (!(Math.abs(jsBest.sink - exactSink) < 1e-9 && Math.abs(selSink - exactSink) < 1e-5)) {
    bad++;
    console.log(`FAIL @ best_trim (${label}): sel=${selSink} js=${jsBest.sink} exact=${exactSink}`);
  } else {
    console.log(`ok   @ best_trim (${label}): sel=${selSpeed.toFixed(4)} m/s (${selSink.toFixed(5)} m/s sink) | js=${jsBest.airspeed.toFixed(4)} m/s | calculus=${exactSpeed.toFixed(4)} m/s`);
  }
}

rmSync(tmp, { recursive: true, force: true });
console.log(bad ? `\n${bad} checks failed` : `\nall island.sel checks agree with sel (worst relative error ${worst.toExponential(2)})`);
process.exit(bad ? 1 : 0);
