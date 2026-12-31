// Independent Dual-Oracle Analytical & Reference Physics Verification for examples/island/.
// Cross-checks every physics kernel in island.sel & island.mjs against analytical closed-form
// solutions and high-order reference ODE/PDE solvers.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import * as gen from "../gen/island.mjs";
import {
  applySelOverride,
  createBuoy,
  createCraft,
  integrateGliderStep,
  makeArchipelago,
  makeIslandAir,
  makeIslandFlow,
  makeLaw,
  solveBestTrim,
  stepBallisticBody,
  stepBuoyBody,
} from "../island.mjs";

const near = (a, b, tol, msg = "") =>
  assert.ok(Math.abs(a - b) <= tol, `${msg}: expected ${a} ≈ ${b} (|diff|=${Math.abs(a - b)} > ${tol})`);

test("gen/island.mjs and gen/island.glsl.mjs match the exact sha256 of island.sel", () => {
  const hash = createHash("sha256").update(readFileSync(new URL("../island.sel", import.meta.url))).digest("hex");
  for (const f of ["../gen/island.mjs", "../gen/island.glsl.mjs"]) {
    const text = readFileSync(new URL(f, import.meta.url), "utf8");
    const recorded = text.match(/^\/\/ sha256 of sel\/island\.sel: ([0-9a-f]{64})$/m)?.[1];
    assert.equal(recorded, hash, `${f} is out of sync with island.sel`);
  }
});

test("Oracle 1 (Terrain & C^1 Crater Impulse): analytical gradients match 4th-order Richardson finite differences to < 1e-8", () => {
  const ground = makeArchipelago({
    seed: 42,
    craters: [
      { x: 35, z: 0, radius: 36, depth: 8.8 },
      { x: -90, z: 55, radius: 24, depth: -5.5 },
    ],
  });
  // Exact C^1 compactness at r >= 2R
  assert.ok(gen.crater_delta(72, 0, 36, 8.8) === 0);
  assert.ok(gen.crater_delta_gx(72, 0, 36, 8.8) === 0);
  assert.ok(gen.crater_delta_gz(0, 72, 36, 8.8) === 0);
  near(gen.crater_delta(0, 0, 36, 8.8), 8.8, 1e-12, "crater center depth");

  const h = 1e-3;
  const probes = [[0, 0], [35, 12], [-140, 20], [115, -35], [-90, 55], [220, -180]];
  for (const [x, z] of probes) {
    const fdX = (-ground.height(x + 2 * h, z) + 8 * ground.height(x + h, z) - 8 * ground.height(x - h, z) + ground.height(x - 2 * h, z)) / (12 * h);
    const fdZ = (-ground.height(x, z + 2 * h) + 8 * ground.height(x, z + h) - 8 * ground.height(x, z - h) + ground.height(x, z - 2 * h)) / (12 * h);
    near(ground.gradX(x, z), fdX, 1e-8, `gradX at (${x},${z})`);
    near(ground.gradZ(x, z), fdZ, 1e-8, `gradZ at (${x},${z})`);
  }
});

test("Oracle 2A (Shallow-Water Conservation & Crater-Flood Hydrostatic Equilibrium): volume conserved < 1e-11 and breached lagoon floods caldera to flat equilibrium", () => {
  const ground = makeArchipelago({ seed: 42 });
  const law = makeLaw("earth");
  const flow = makeIslandFlow({ size: 1152, cells: 96, ground, level: 0, law, floodFromEdges: true });

  // Prior to crater breach, sunken inner caldera (-55, 0) is dry while East Lagoon (120, 0) is wet
  assert.equal(flow.isWet(-55, 0), false, "sunken inner caldera starts dry behind barrier sandbar");
  assert.equal(flow.isWet(120, 0), true, "east coastal lagoon starts wet");

  // Lake-at-rest stability prior to breach
  for (let i = 0; i < 40; i++) flow.step(i / 60, 1 / 60);
  const st0 = flow.state();
  let maxRestSpeed = 0;
  for (let k = 0; k < st0.depth.length; k++) {
    if (st0.depth[k] > 0.001) {
      maxRestSpeed = Math.max(maxRestSpeed, Math.hypot(st0.flowX[k], st0.flowZ[k]) / st0.depth[k]);
    }
  }
  assert.ok(maxRestSpeed < 1e-9, `lake-at-rest speed ${maxRestSpeed} exceeded 1e-9 m/s`);
  assert.equal(flow.isWet(-55, 0), false, "barrier spit holds water cleanly at rest");

  // Carve a crater right through the +1.55 m coastal barrier sandbar at (38, 0)
  const volBeforeCrater = flow.ledger().now;
  ground.addCrater(38, 0, 42, 9.2);
  flow.step(1.0, 1 / 60);
  const volRightAfterCrater = flow.ledger().now;
  assert.ok(Math.abs(volRightAfterCrater - volBeforeCrater) / volBeforeCrater < 1e-12, "terrain deformation must not create or destroy water");

  flow.strike(130, 0, 36, 1.8);
  for (let i = 0; i < 1500; i++) flow.step(1 + i / 20, 1 / 20);

  // Verify the giant inner sunken caldera flooded across the breached barrier sandbar!
  const calderaDepth = flow.depth(-55, 0);
  assert.ok(calderaDepth > 2.5, `expected inner caldera to flood > 2.5 m deep, got ${calderaDepth}`);

  // Verify exact hydrostatic flat-surface equilibrium when a dry coastal terrace crater floods to rest
  const shelfCraters = [];
  const shelf = {
    version: 0,
    height: (x, z) => {
      let h = x < 0 ? 1.2 : -3.5;
      for (const c of shelfCraters) h -= gen.crater_delta(x - c.x, z - c.z, c.r, c.d);
      return h;
    },
    changedSince: () => [[-Infinity, -Infinity, Infinity, Infinity]],
  };
  const pool = makeIslandFlow({ size: 80, cells: 40, ground: shelf, level: 0, law: { ...law, dragWater: 1.8 }, floodFromEdges: false });
  assert.equal(pool.isWet(-8, 0), false);
  shelfCraters.push({ x: -6, z: 0, r: 16, d: 4.8 });
  shelf.version++;
  for (let i = 0; i < 2600; i++) pool.step(i / 20, 1 / 20);
  assert.ok(pool.depth(-6, 0) > 2.5, "carved coastal crater flooded deeply");
  near(pool.surface(-6, 0), pool.surface(18, 0), 5e-3, "flooded crater & sea settle to identical hydrostatic surface level");
  const poolLed = pool.ledger();
  const poolExpected = poolLed.start + poolLed.tideIn - poolLed.tideOut + poolLed.added - poolLed.removed;
  assert.ok(Math.abs(poolLed.now - poolExpected) / poolLed.now < 1e-12, "crater flood conserves exact water volume ledger");

  // Verify strict mass/volume ledger conservation (< 1e-11, well within < 1e-6 requirement)
  const led = flow.ledger();
  const relErr = Math.abs(led.now - (led.start + led.tideIn - led.tideOut + led.added - led.removed)) / led.start;
  assert.ok(relErr < 1e-11, `water volume relative error ${relErr} >= 1e-11`);
});

test("Oracle 2B (Analytical Ritter Dam-Break PDE & Earth-vs-Titan Gravity Wave Celerity Scaling)", () => {
  // Exact 1D Ritter (1892) dam-break solution on flat bed b = 0, h(x < 0, 0) = hL, h(x > 0, 0) = 0:
  // For -c0*t <= x <= 2*c0*t: h_exact(x, t) = (1 / (9*g)) * (2*c0 - x/t)^2, where c0 = sqrt(g * hL).
  const L = 40, N = 160, dx = L / N, hL = 2.0, T = 1.6;
  function runDamBreak(gVal) {
    const flat = { version: 0, height: () => 0 };
    const law = { ...makeLaw("earth"), g: gVal, dragWater: 0, windStress: 0 };
    const flow = makeIslandFlow({ size: L, cells: N, ground: flat, level: 0, law, floodFromEdges: false });
    // Fill left half (x < 0) to depth hL by adding exact column heights via flat bed trick:
    const bedStep = {
      version: 0,
      height: (x) => (x < 0 ? -hL : 1.0),
      changedSince: () => [[-Infinity, -Infinity, Infinity, Infinity]],
    };
    const f2 = makeIslandFlow({ size: L, cells: N, ground: bedStep, level: 0, law, floodFromEdges: false });
    // At t = 0, drop bed uniformly to 0 everywhere so left half has h = hL and right half has h = 0!
    bedStep.height = () => 0;
    bedStep.version = 1;
    const steps = 160, dt = T / steps;
    for (let s = 0; s < steps; s++) f2.step(s * dt, dt);
    void flow;
    const st = f2.state(), c0 = Math.sqrt(gVal * hL);
    let errSum = 0, count = 0, frontX = -L / 2;
    for (let i = 0; i < N; i++) {
      const x = (i + 0.5) * dx - L / 2;
      const hNum = st.depth[Math.floor(N / 2) * N + i];
      if (hNum > 0.01) frontX = Math.max(frontX, x);
      const hExact = x <= -c0 * T ? hL : x >= 2 * c0 * T ? 0 : ((2 * c0 - x / T) ** 2) / (9 * gVal);
      if (Math.abs(x) < 16) { errSum += Math.abs(hNum - hExact); count++; }
    }
    const led = f2.ledger();
    assert.ok(Math.abs(led.now - led.start) / led.start < 1e-12, "dam break conserves exact mass");
    return { meanErr: errSum / count, frontX };
  }

  const earth = runDamBreak(9.81);
  const titan = runDamBreak(1.352);
  assert.ok(earth.meanErr / hL < 0.015, `Earth Ritter mean depth error ${earth.meanErr / hL} >= 1.5%`);
  assert.ok(titan.meanErr / hL < 0.015, `Titan Ritter mean depth error ${titan.meanErr / hL} >= 1.5%`);
  // Wave front celerity scales as sqrt(g_Earth / g_Titan) = 2.694
  const ratio = earth.frontX / titan.frontX;
  near(ratio, Math.sqrt(9.81 / 1.352), 0.25, "shallow-water wave front speed scales as sqrt(g)");
});

test("Oracle 3 (Aerodynamic Ridge-Lift Sign & Exact Specific Mechanical Energy Conservation)", () => {
  const ground = makeArchipelago({ seed: 42 });
  const law = makeLaw("earth"); // easterly trade wind w0 = -11.5 blowing from lagoon toward -x caldera wall
  const air = makeIslandAir({ ground, law });

  // East-facing inner caldera amphitheatre (x = -140, z = 0) faces into easterly wind -> strong positive ridge lift
  const bWindward = ground.height(-140, 0);
  const updraftWindward = air.ridgeUpdraft(-140, bWindward + 18, 0, 0);
  assert.ok(updraftWindward > 2.5, `expected strong windward ridge lift > 2.5 m/s, got ${updraftWindward}`);

  // West-facing leeward slope (x = -290, z = 0) faces away from easterly wind -> negative leeward sink
  const bLeeward = ground.height(-290, 0);
  const updraftLeeward = air.ridgeUpdraft(-290, bLeeward + 18, 0, 0);
  assert.ok(updraftLeeward < -2.0, `expected leeward sink < -2.0 m/s, got ${updraftLeeward}`);

  // Kinematic non-penetration boundary condition 5 cm above terrain (with thermal = 0, swirl = 0)
  const pureAir = makeIslandAir({ ground, law: { ...law, swirl: 0, thermal: 0 } });
  const wNear = pureAir.wind(-140, bWindward + 0.05, 0, 0);
  const slopeDot = wNear[0] * ground.gradX(-140, 0) + wNear[2] * ground.gradZ(-140, 0);
  near(wNear[1], slopeDot, 1e-9, "wind 5 cm above slope follows terrain tangentially");

  // Exact mechanical energy balance in still air during aggressive bank + speed maneuvers:
  // ΔE = -∫ V_sink(V_mean, bank_mean, g, rho) dt with ZERO spurious energy gain!
  for (const preset of ["earth", "titan"]) {
    const pLaw = makeLaw(preset);
    const craft = createCraft(ground, pLaw);
    craft.position = [0, 300, 0];
    craft.specificEnergy = gen.energy_height(craft.position[1], craft.airspeed, pLaw.g);
    const E0 = craft.specificEnergy;
    let integratedSinkLoss = 0;
    const dt = 1 / 60, stillWind = () => [0, 0, 0];
    for (let step = 0; step < 300; step++) {
      const cmdBank = 0.55 * Math.sin(step * 0.05);
      const cmdSpeed = (preset === "titan" ? 9 : 28) + 6 * Math.cos(step * 0.04);
      const v0 = craft.airspeed, b0 = craft.bank;
      integrateGliderStep(craft, cmdBank, cmdSpeed, step * dt, dt, stillWind, pLaw, 0);
      const vMean = 0.5 * (v0 + craft.airspeed), bMean = 0.5 * (b0 + craft.bank);
      integratedSinkLoss += gen.glide_sink(vMean, bMean, pLaw.g, pLaw.rhoRel) * dt;
    }
    near(E0 - craft.specificEnergy, integratedSinkLoss, 1e-11, `${preset} glider exact mechanical energy balance`);
  }

  // Positive net specific energy gain when soaring in windward ridge lift!
  const soaring = createCraft(ground, law);
  soaring.position = [-140, bWindward + 24, -40];
  soaring.heading = Math.PI / 2; // flying north along the east-facing caldera ridge band
  soaring.specificEnergy = gen.energy_height(soaring.position[1], soaring.airspeed, law.g);
  const eStart = soaring.specificEnergy;
  for (let s = 0; s < 180; s++) {
    integrateGliderStep(soaring, 0, 24, s / 60, 1 / 60, air.wind, law, 0);
  }
  assert.ok(soaring.specificEnergy > eStart + 4.0, `expected ridge soaring energy gain > 4 m, got ${soaring.specificEnergy - eStart}`);

  // Analytical calculus optimum for minimum sink speed: V* = 3^(-1/4) * V_trim(g, rho)
  for (const [g, rho] of [[9.81, 1.0], [1.352, 4.4]]) {
    const opt = solveBestTrim(g, rho);
    const exactV = Math.pow(3, -0.25) * gen.glide_v_trim(g, rho);
    near(opt.airspeed, exactV, 1e-5, `minimum sink airspeed for g=${g}, rho=${rho}`);
  }
});

test("Oracle 4 (Ballistic Trajectory): exact Galileo parabola at zero drag and RK4 ODE parity with quadratic drag + wind", () => {
  // 4A. Closed-form Galileo parabola in vacuum / zero drag
  for (const g of [9.81, 1.352]) {
    const b = { position: [-50, 120, 30], velocity: [32, 24, -15], dragK: 0 };
    const dt = 1 / 60, T = 3.5, steps = Math.round(T / dt);
    for (let i = 0; i < steps; i++) stepBallisticBody(b, i * dt, dt, null, g);
    near(b.position[0], -50 + 32 * T, 1e-11, `Galileo x(T) g=${g}`);
    near(b.position[1], 120 + 24 * T - 0.5 * g * T * T, 1e-11, `Galileo y(T) g=${g}`);
    near(b.position[2], 30 - 15 * T, 1e-11, `Galileo z(T) g=${g}`);
  }

  // 4B. Quadratic-drag + 3D crosswind vs fine-stepped 4th-order Runge-Kutta (RK4) reference oracle
  const wind = () => [-11.5, 1.8, 3.2];
  const dragK = 0.008, g = 9.81, T = 4.0;
  const sim = { position: [0, 180, 0], velocity: [42, 26, -18], dragK };
  for (let i = 0; i < 240; i++) stepBallisticBody(sim, i / 60, 1 / 60, wind, g);

  // Independent RK4 reference solver at dt_rk4 = 1/2400 s (40x finer)
  let rx = 0, ry = 180, rz = 0, rvx = 42, rvy = 26, rvz = -18;
  const h = 1 / 2400, nRk = Math.round(T / h), w = wind();
  const accel = (vx, vy, vz) => {
    const s = Math.hypot(vx - w[0], vy - w[1], vz - w[2]);
    return [-dragK * s * (vx - w[0]), -g - dragK * s * (vy - w[1]), -dragK * s * (vz - w[2])];
  };
  for (let i = 0; i < nRk; i++) {
    const [ax1, ay1, az1] = accel(rvx, rvy, rvz);
    const [ax2, ay2, az2] = accel(rvx + 0.5 * h * ax1, rvy + 0.5 * h * ay1, rvz + 0.5 * h * az1);
    const [ax3, ay3, az3] = accel(rvx + 0.5 * h * ax2, rvy + 0.5 * h * ay2, rvz + 0.5 * h * az2);
    const [ax4, ay4, az4] = accel(rvx + h * ax3, rvy + h * ay3, rvz + h * az3);
    rx += (h / 6) * (rvx + 2 * (rvx + 0.5 * h * ax1) + 2 * (rvx + 0.5 * h * ax2) + (rvx + h * ax3));
    ry += (h / 6) * (rvy + 2 * (rvy + 0.5 * h * ay1) + 2 * (rvy + 0.5 * h * ay2) + (rvy + h * ay3));
    rz += (h / 6) * (rvz + 2 * (rvz + 0.5 * h * az1) + 2 * (rvz + 0.5 * h * az2) + (rvz + h * az3));
    rvx += (h / 6) * (ax1 + 2 * ax2 + 2 * ax3 + ax4);
    rvy += (h / 6) * (ay1 + 2 * ay2 + 2 * ay3 + ay4);
    rvz += (h / 6) * (az1 + 2 * az2 + 2 * az3 + az4);
  }
  const distErr = Math.hypot(sim.position[0] - rx, sim.position[1] - ry, sim.position[2] - rz);
  assert.ok(distErr < 0.08, `ballistic vs RK4 oracle position discrepancy ${distErr} m >= 0.08 m`);
});

test("Oracle 5 (Archimedes Buoyancy & Coupled Water-Wind Drift Equilibrium + Live .sel Override Parser)", () => {
  const flatBed = { height: () => -8, gradX: () => 0, gradZ: () => 0 };
  const seaLevel = 1.25;
  const steadyWater = {
    isWet: () => true,
    surface: () => seaLevel,
    flow: (_, __, out = []) => { out[0] = 2.4; out[1] = -1.2; return out; },
  };
  const steadyAir = { wind: (_, __, ___, ____, out = []) => { out[0] = -10.0; out[1] = 0; out[2] = 4.0; return out; } };

  for (const presetId of ["earth", "titan"]) {
    const law = makeLaw(presetId);
    const buoy = createBuoy({ x: 0, y: seaLevel + 3.0, z: 0, radius: 1.5, cWater: 3.6, cAir: 0.25, dampY: 4.5 });
    for (let i = 0; i < 2400; i++) stepBuoyBody(buoy, i / 60, 1 / 60, steadyAir, flatBed, steadyWater, law);

    // Analytical Archimedes draft fraction: d_sub* = 1 / buoyRatio
    const exactSub = 1 / law.buoyRatio;
    const exactY = seaLevel + buoy.radius * (1 - 2 * exactSub);
    near(buoy.submerged, exactSub, 1e-4, `${presetId} Archimedes submerged fraction`);
    near(buoy.position[1], exactY, 1e-3, `${presetId} Archimedes equilibrium height`);

    // Analytical steady horizontal drift speed: (c_w * sub * u_w + c_a * (1 - 0.5*sub) * w_a) / (c_w * sub + c_a * (1 - 0.5*sub))
    const aw = buoy.cWater * exactSub, aa = buoy.cAir * (1 - 0.5 * exactSub);
    near(buoy.velocity[0], (aw * 2.4 + aa * -10.0) / (aw + aa), 1e-3, `${presetId} coupled drift vx`);
    near(buoy.velocity[2], (aw * -1.2 + aa * 4.0) / (aw + aa), 1e-3, `${presetId} coupled drift vz`);
  }

  // Live .sel parameter parser check
  const law = makeLaw("earth");
  const ok = applySelOverride("g = 3.711; rho_rel = 2.2; w0 = -16.5; depth = 11.2", law);
  assert.equal(ok.ok, true);
  near(law.g, 3.711, 1e-9);
  near(law.rhoRel, 2.2, 1e-9);
  near(law.w0, -16.5, 1e-9);
  near(law.craterDepth, 11.2, 1e-9);
  assert.equal(applySelOverride("unknown_var = 5", law).ok, false);
});
