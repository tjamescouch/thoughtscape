// Checks the aim and the glider against sel itself: flights written out in sel over the same hills, in the same wind,
// with the step functions of flight.sel and glide.sel, and the aim solved by sel's own solver. That the glide chosen is the
// best one is shown in test/glide.test.mjs, by trying them all: sel's solver takes over a minute for one.
// Usage: node engine/check-flight.mjs [path-to-python]. eval_sel.py says where sel is looked for.
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { aimShell, flyShell } from "./flight.mjs";
import * as s from "./gen/glide.mjs";
import { bestGlide } from "./glide.mjs";
import { makeRandom } from "./random.mjs";
import { makeBreeze, makeHills } from "../examples/hills.mjs";
import { SHOTS } from "./test/shots.mjs";

const python = process.argv[2] || "python3", here = fileURLToPath(new URL(".", import.meta.url));
const folder = mkdtempSync(join(tmpdir(), "flight-")), file = join(folder, "case.sel");
const text = (name) => readFileSync(new URL(`./sel/${name}.sel`, import.meta.url), "utf8");
const run = (args, input) => execFileSync(python, ["eval_sel.py", ...args], { cwd: here, input, encoding: "utf8", maxBuffer: 1 << 26, env: { ...process.env, PYTHONDONTWRITEBYTECODE: "1" } });
const ask = (...lines) => run([file], lines.join("\n")).trim().split("\n").map(Number);
const solve = (name) => JSON.parse(run(["--solve", name, file]));
const n = (v) => (v < 0 ? `(0.0 - ${-v})` : `${v}`);

/** makeHills and makeBreeze as sel. */
const world = ({ hills }, { w0, wz0, gusts }) => {
  const bump = (b) => `${n(b.height)} * exp(0.0 - ((x - ${n(b.x)})^2 + (z - ${n(b.z)})^2) / ${b.width * b.width})`;
  const slope = (b, k) => `(0.0 - 2.0) * (${k} - ${n(b[k])}) / ${b.width * b.width} * ${bump(b)}`;
  return `
ground(x, z) = ${hills.map(bump).join(" + ")}
slope_x(x, z) = ${hills.map((b) => slope(b, "x")).join(" + ")}
slope_z(x, z) = ${hills.map((b) => slope(b, "z")).join(" + ")}
over(x, y, z) = max(y - ground(x, z), 0.0)
much(x, y, z, t) = (over(x, y, z) + 2) / (over(x, y, z) + 14) * (1 + ${gusts} * sin(0.9 * t - 0.01 * x + 0.013 * z))
wx(x, y, z, t) = ${n(w0)} * much(x, y, z, t)
wz(x, y, z, t) = ${n(wz0)} * much(x, y, z, t)
wy(x, y, z, t) = (wx(x, y, z, t) * slope_x(x, z) + wz(x, y, z, t) * slope_z(x, z)) * exp(0.0 - over(x, y, z) / 90)
`;
};

// a recurrence and where it starts, on lines of their own, and as part of a choice
const alone = (lines) => lines.map((l) => l.replace(/, (?=\w+\[0\] = )/, "\n")).join("\n");
const within = (lines) => lines.map((l) => `      ${l}`).join(",\n");

let bad = 0;
const fail = (why) => { bad++; console.log(`FAIL ${why}`); };

// ---- the shell and its aim ----
const shell = (steps) => {
  const at = "px[k-1], py[k-1], pz[k-1], t0 + (k-1) * shell_dt";
  return [
    `px[k: 0..${steps}] = px[k-1] + vx[k-1] * shell_dt, px[0] = sx`,
    `py[k: 0..${steps}] = py[k-1] + vy[k-1] * shell_dt, py[0] = sy`,
    `pz[k: 0..${steps}] = pz[k-1] + vz[k-1] * shell_dt, pz[0] = sz`,
    `vx[k: 0..${steps}] = shell_level(vx[k-1], wx(${at})), vx[0] = start_x(u[0], u[1], u[2])`,
    `vy[k: 0..${steps}] = shell_up(vy[k-1], wy(${at})), vy[0] = start_y(u[0], u[2])`,
    `vz[k: 0..${steps}] = shell_level(vz[k-1], wz(${at})), vz[0] = start_z(u[0], u[1], u[2])`,
  ];
};
let apart = 0, beyond = -Infinity, most = 0, aims = 0;
for (const { land, air, ground, wind, start, t, target } of SHOTS.filter((_, i) => i % 13 === 1)) {
  const mine = aimShell(start, t, target, wind, ground), flown = flyShell(start, t, mine, wind, ground), steps = flown.path.length / 4 - 1, u = [mine.elevation, mine.bearing, mine.speed];
  const given = `${text("flight")}\n${world(ground, air)}\n${Object.entries({ sx: start[0], sy: start[1], sz: start[2], t0: t, tx: target[0], tz: target[2] }).map(([k, v]) => `${k} = ${n(v)}`).join("\n")}\n`;
  // the very flight, step for step, by sel
  writeFileSync(file, `${given}u = [${u.map(n).join(", ")}]\n${alone(shell(steps))}\n`);
  const [x, y, z, before, floor] = ask(`px[${steps}]`, `py[${steps}]`, `pz[${steps}]`, `py[${steps - 1}] - ground(px[${steps - 1}], pz[${steps - 1}])`, `ground(px[${steps}], pz[${steps}])`);
  const off = Math.hypot(x - flown.hit[0], floor - flown.hit[1], z - flown.hit[2]);
  apart = Math.max(apart, off);
  if (!(off < 1e-6)) fail(`sel lands the shell ${off} m from where flyShell does`);
  if (!(y <= floor && before > 0)) fail(`by sel the shell does not come down in step ${steps}`);
  // the choice, by sel, among shells that come down in that step: the last term has them meet the ground halfway through it
  writeFileSync(file, `${given}aim = @[u: [3]] aim_loss(px[${steps}] - tx, pz[${steps}] - tz, u[2]) + ((py[${steps - 1}] + py[${steps}]) / 2 - ground(px[${steps}], pz[${steps}]))^2\n    where\n${within(shell(steps))}\naim via lbfgs start [${u.map((v, k) => n(v + [0.02, 0.01, 1][k])).join(", ")}]\n`);
  const [elevation, bearing, speed] = solve("aim").values.u, theirs = flyShell(start, t, { elevation, bearing, speed }, wind, ground);
  const miss = theirs.hit ? Math.hypot(theirs.hit[0] - target[0], theirs.hit[2] - target[2]) : Infinity;
  aims++;
  most = Math.max(most, mine.miss);
  beyond = Math.max(beyond, mine.miss - miss);
  if (!(mine.miss <= miss + 0.01)) fail(`aimShell misses by ${mine.miss} m where sel misses by ${miss} m`);
  if (!(miss < 1)) fail(`sel's own aim is ${miss} m off, which is no measure of aimShell`);
  console.log(`shot of ${Math.hypot(target[0] - start[0], target[2] - start[2]).toFixed(0)} m over hills ${land.seed}: aimShell ${mine.miss.toExponential(1)} m off at ${mine.speed.toFixed(2)} m/s, sel ${miss.toExponential(1)} m off at ${speed.toFixed(2)} m/s`);
}
console.log(`${aims} shots: the same flights within ${apart.toExponential(1)} m; aimShell at most ${most.toExponential(1)} m off, and further off than sel by ${beyond.toExponential(1)} m at most\n`);

// ---- the glider, flying what bestGlide picks ----
const glide = (glider) => {
  const own = "ga[k-1], gb[k-1], u[0], u[1]", turning = "ga[k-1], gb[k-1], gh[k-1], u[0], u[1]";
  const at = `px[k-1] + gx(${turning}) * dt / 2, py[k-1] + up(${own}) * dt / 2, pz[k-1] + gz(${turning}) * dt / 2, t0 + (k-1) * dt + dt / 2`;
  return [
    `ga[k: 0..8] = ramp(ga[k-1], u[1], airspeed_rate, dt), ga[0] = ${glider.airspeed}`,
    `gb[k: 0..8] = ramp(gb[k-1], u[0], bank_rate, dt), gb[0] = ${n(glider.bank)}`,
    `gh[k: 0..8] = gh[k-1] + spun(${own}), gh[0] = ${n(glider.heading)}`,
    `px[k: 0..8] = px[k-1] + (gx(${turning}) + wx(${at})) * dt, px[0] = ${n(glider.position[0])}`,
    `py[k: 0..8] = py[k-1] + (up(${own}) + wy(${at})) * dt, py[0] = ${n(glider.position[1])}`,
    `pz[k: 0..8] = pz[k-1] + (gz(${turning}) + wz(${at})) * dt, pz[0] = ${n(glider.position[2])}`,
  ];
};
const random = makeRandom(8);
let drift = 0;
for (let i = 0; i < 6; i++) {
  const ground = makeHills({ seed: 20 + i }), air = { w0: random.range(4, 12), wz0: random.range(-8, 8), gusts: 0.2 }, { wind } = makeBreeze({ ground, ...air });
  const x = random.range(-500, 500), z = random.range(-500, 500), t = random.range(0, 300);
  const glider = { position: [x, ground.height(x, z) + random.range(18, 90), z], heading: random.range(-3, 3), bank: random.range(-0.6, 0.6), airspeed: random.range(21, 44) };
  const mine = bestGlide(glider, t, wind, ground), start = s.energy(glider.position[1], glider.airspeed);
  const given = `${text("glide")}\n${world(ground, air)}
t0 = ${t}
dt = ahead / 8
fast(a, c) = ramp_mean(a, c, airspeed_rate, dt)
lean(b, c) = ramp_mean(b, c, bank_rate, dt)
spun(a, b, ub, ua) = turn(fast(a, ua), lean(b, ub)) * dt
up(a, b, ub, ua) = 0.0 - sink(fast(a, ua), lean(b, ub)) - (energy(0.0, ramp(a, ua, airspeed_rate, dt)) - energy(0.0, a)) / dt
gx(a, b, h, ub, ua) = along(fast(a, ua), up(a, b, ub, ua)) * cos(h + spun(a, b, ub, ua) / 2)
gz(a, b, h, ub, ua) = along(fast(a, ua), up(a, b, ub, ua)) * sin(h + spun(a, b, ub, ua) / 2)
`;
  writeFileSync(file, `${given}u = [${n(mine.bank)}, ${mine.airspeed}]\n${alone(glide(glider))}\n`);
  const [energy, ...clear] = ask("energy(py[8], ga[8])", ...Array.from({ length: 9 }, (_, k) => `py[${k}] - ground(px[${k}], pz[${k}])`));
  drift = Math.max(drift, Math.abs(energy - mine.energyHeight));
  if (!(Math.abs(energy - mine.energyHeight) < 1e-6)) fail(`sel ends the glide at ${energy} m of energy height, bestGlide says ${mine.energyHeight} m`);
  if (!(Math.min(...clear) >= mine.clearance - 1e-6)) fail(`sel has the glider lower than bestGlide says, ${Math.min(...clear)} m and ${mine.clearance} m`);
  console.log(`glide ${i}: energy height ${mine.energyHeight.toFixed(3)} m after ${s.ahead} s at ${(mine.bank * 180 / Math.PI).toFixed(1)} degrees and ${mine.airspeed.toFixed(1)} m/s, from ${start.toFixed(3)} m`);
}
console.log(`the same glides within ${drift.toExponential(1)} m`);
rmSync(folder, { recursive: true, force: true });
console.log(bad ? `\n${bad} wrong` : "\nall agree with sel");
process.exit(bad ? 1 : 0);
