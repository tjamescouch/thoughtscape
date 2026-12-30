// Things that fly through any wind over any ground: a cheap shell and the aim for it, pieces of something broken, and
// a drone. It runs in Node. The sums are in sel/flight.sel.
import * as s from "./gen/flight.mjs";

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// ---- the simple shell ----
const LONGEST = 120;                                         // seconds in the air
const EARLIEST = 6;                                          // it cannot land in its first six steps, or it would where it starts

/** One flight. path, if given, gets a row t, x, y, z for every step. Gives where and when it lands, and its number of steps. */
function fall([sx, sy, sz], t, elevation, bearing, speed, wind, ground, path) {
  let x = sx, y = sy, z = sz, vx = s.start_x(elevation, bearing, speed), vy = s.start_y(elevation, speed), vz = s.start_z(elevation, bearing, speed);
  const w = [0, 0, 0];
  path?.push(t, x, y, z);
  for (let n = 1; n * s.shell_dt < LONGEST + s.shell_dt; n++) {
    wind(x, y, z, t + (n - 1) * s.shell_dt, w);
    x += vx * s.shell_dt; y += vy * s.shell_dt; z += vz * s.shell_dt;
    vx = s.shell_level(vx, w[0]); vy = s.shell_up(vy, w[1]); vz = s.shell_level(vz, w[2]);
    const g = ground.height(x, z);
    path?.push(t + n * s.shell_dt, x, Math.max(g, y), z);
    if (n > EARLIEST && y <= g) return { x, y: g, z, n, low: g - y, sinking: -vy };
  }
  return null;
}

const finite = (what, ...values) => { for (const v of values.flat()) if (!Number.isFinite(v)) throw new TypeError(`${what} must be numbers, not ${v}`); };

/**
 * Fly hair trigger's shell from start, [x, y, z], at the world time t. Angles in radians, speed in m/s. It gives
 * { hit, hitTime, path }: where it lands, [x, y, z], or null if it is still up after 120 s; the world time then; and rows
 * of t, x, y, z, one every 0.058 s, the last of them the hit. shellAt reads a path.
 */
export function flyShell(start, t, { elevation, bearing, speed }, wind, ground) {
  finite("a shell's start, time, elevation, bearing and speed", start, t, elevation, bearing, speed);
  const rows = [], end = fall(start, t, elevation, bearing, speed, wind, ground, rows);
  return { hit: end && [end.x, end.y, end.z], hitTime: end && t + end.n * s.shell_dt, path: Float64Array.from(rows) };
}

/** Where the shell of a path is at the world time t, in out: at its start before it is fired, and at its end after. */
export function shellAt(path, t, out = []) {
  const last = path.length / 4 - 1, k = clamp((t - path[0]) / s.shell_dt, 0, last), i = Math.min(Math.floor(k), Math.max(0, last - 1)), part = k - i;
  for (let j = 0; j < 3; j++) out[j] = last ? path[4 * i + 1 + j] + part * (path[4 * i + 5 + j] - path[4 * i + 1 + j]) : path[1 + j];
  return out;
}

// ---- aiming ----
const ELEVATIONS = 9;
/**
 * @ over elevation, bearing and speed: land on the target, [x, y, z], with the least speed. It gives { elevation,
 * bearing, speed, miss }, miss being how far from it on the level the shell lands, in metres. The shell lands on the
 * ground, so the target's own height is not used. This takes hundredths of a second or more: see aim-worker.mjs.
 */
export function aimShell(start, t, target, wind, ground) {
  finite("a shell's start, time and target", start, t, target);
  const [tx, , tz] = target, dx = tx - start[0], dz = tz - start[2], far = Math.hypot(dx, dz), towards = Math.atan2(dz, dx);
  const cos = far ? dx / far : 1, sin = far ? dz / far : 0, slowest = s.aim_slowest, fastest = s.aim_fastest;
  let best = null;

  /** Fly it, and keep it if it is the best yet. ahead is how far beyond the target it lands along the line to it, side how far off it. */
  function shoot(elevation, bearing, speed) {
    elevation = clamp(elevation, s.aim_low, s.aim_high); speed = clamp(speed, slowest, fastest);
    const end = fall(start, t, elevation, bearing, speed, wind, ground);
    if (!end) return { elevation, bearing, speed, loss: Infinity };
    const ox = end.x - tx, oz = end.z - tz, shot = { elevation, bearing, speed, loss: s.aim_loss(ox, oz, speed), miss: Math.hypot(ox, oz), ahead: ox * cos + oz * sin, side: oz * cos - ox * sin, end };
    if (!best || shot.loss < best.loss) best = shot;
    return shot;
  }

  // For each of some elevations: the bearing and speed that come down within a metre or a step of the target.
  const near = [];
  for (let i = 0; i < ELEVATIONS && far > 1; i++) {
    const elevation = s.aim_low + (s.aim_high - s.aim_low) * (i + 0.5) / ELEVATIONS;
    let bearing = towards, speed = clamp(Math.sqrt(far * s.g / Math.sin(2 * elevation)) * (1 + far / 9000), slowest, fastest), shot = null, before = null;
    for (let k = 0; k < 7; k++) {
      shot = shoot(elevation, bearing, speed);
      if (!(shot.loss < Infinity) || (Math.abs(shot.ahead) < 6 && Math.abs(shot.side) < 2)) break;
      const steep = before && shot.speed !== before.speed ? (shot.ahead - before.ahead) / (shot.speed - before.speed) : NaN, usual = 2 * far / shot.speed;
      before = shot;
      bearing -= Math.atan2(shot.side, far);
      speed = clamp(shot.speed - shot.ahead / clamp(steep || usual, usual / 3, usual * 3), slowest, fastest);
    }
    if (shot.miss < 25) near.push(shot);
  }
  near.sort((a, b) => a.speed - b.speed);

  // A shell lands at the end of a step, so how far it goes jumps from one speed to the next. What lands on the target
  // comes down halfway through a step just there: three things to meet, and three to choose. Newton's method does it.
  const landing = (elevation, bearing, speed, n) => {
    let x = start[0], y = start[1], z = start[2], vx = s.start_x(elevation, bearing, speed), vy = s.start_y(elevation, speed), vz = s.start_z(elevation, bearing, speed);
    const w = landing.w;
    for (let k = 0; k < n; k++) {
      wind(x, y, z, t + k * s.shell_dt, w);
      x += vx * s.shell_dt; y += vy * s.shell_dt; z += vz * s.shell_dt;
      vx = s.shell_level(vx, w[0]); vy = s.shell_up(vy, w[1]); vz = s.shell_level(vz, w[2]);
    }
    return [x - tx, z - tz, y - floor - vy * s.shell_dt / 2];
  };
  landing.w = [0, 0, 0];
  const floor = ground.height(tx, tz);
  function land({ elevation, bearing, speed, end: { n } }) {
    let shot = null;
    for (let k = 0; k < 8; k++) {
      const at = landing(elevation, bearing, speed, n), off = Math.hypot(at[0], at[1]);
      if (off < 1e-4 || k === 7) { shot = shoot(elevation, bearing, speed); break; }
      const h = [1e-5, 1e-5, 1e-3], moved = [landing(elevation + h[0], bearing, speed, n), landing(elevation, bearing + h[1], speed, n), landing(elevation, bearing, speed + h[2], n)];
      const by = solve3([0, 1, 2].map((r) => moved.map((m, c) => (m[r] - at[r]) / h[c])), at);
      if (!by) break;
      const short = Math.min(1, 0.15 / Math.abs(by[0]), 0.15 / Math.abs(by[1]), 25 / Math.abs(by[2]));
      elevation -= short * by[0]; bearing -= short * by[1]; speed -= short * by[2];
      if (!(elevation >= s.aim_low && elevation <= s.aim_high && speed >= slowest && speed <= fastest)) break;
    }
    return shot && shot.miss < 0.005 ? shot : null;
  }

  // Land the slowest that can be landed; then look on either side of it for a slower one still.
  let landed = null;
  for (const shot of near) if ((landed = land(shot))) break;
  if (landed) {
    for (let by = 0.06; by > 0.007; by /= 2) for (const side of [-1, 1]) {
      const steps = Math.round(landed.end.n * (1 + side * by / Math.tan(landed.elevation) ** 0.5)), other = land({ ...landed, elevation: landed.elevation + side * by, end: { n: steps } });
      if (other && other.speed < landed.speed) landed = other;
    }
    return { elevation: landed.elevation, bearing: landed.bearing, speed: landed.speed, miss: landed.miss };
  }

  // Out of reach, or behind something: hair trigger's own search for the least loss, from the best shot so far.
  if (!best) shoot(0.6, towards, slowest);
  for (const de of [-12, -5, 0, 6, 13]) for (const db of [-10, -4, 0, 4, 10]) for (const by of [0.82, 0.96, 1.1, 1.26]) shoot((34 + de) * Math.PI / 180, towards + db * Math.PI / 180, clamp(Math.sqrt(Math.max(200, far * s.g * 1.38)), 45, 210) * by);
  if (!best) return { elevation: 0.6, bearing: towards, speed: slowest, miss: Infinity };
  for (let i = 0, step = 1; i < 40 && step > 0.001; i++) {
    const was = best.loss;
    for (const sign of [-1, 1]) {
      shoot(best.elevation + sign * step * 0.07, best.bearing, best.speed);
      shoot(best.elevation, best.bearing + sign * step * 0.056, best.speed);
      shoot(best.elevation, best.bearing, best.speed + sign * step * 8);
    }
    if (!(best.loss < was)) step *= 0.52;
  }
  return { elevation: best.elevation, bearing: best.bearing, speed: best.speed, miss: best.miss };
}

/** Solve three equations, m x = v, by Cramer's rule; null where there is no one answer. */
function solve3(m, v) {
  const det = (a, b, c) => a[0] * (b[1] * c[2] - b[2] * c[1]) - b[0] * (a[1] * c[2] - a[2] * c[1]) + c[0] * (a[1] * b[2] - a[2] * b[1]);
  const [a, b, c] = [0, 1, 2].map((k) => m.map((row) => row[k])), d = det(a, b, c), out = [det(v, b, c) / d, det(a, v, c) / d, det(a, b, v) / d];
  return out.every(Number.isFinite) ? out : null;
}

// ---- pieces ----
/**
 * Fly pieces for dt, in place: { count, position, velocity, dragPerMass, bounce, landed }, flat arrays with three
 * numbers a piece for the first two and one for the rest. dragPerMass is half the air's density times the piece's drag
 * area over its mass, in 1/m: about 0.0002 over its radius in metres for a stone, 0.1 and more for a leaf. bounce is the
 * share of its speed into the ground that it comes back with. landed is 0 in the air and 1 at rest, where it stays.
 */
export function stepPieces(pieces, t, dt, wind, ground) {
  const { count, position: p, velocity: v, dragPerMass, bounce, landed } = pieces, w = [0, 0, 0];
  for (let i = 0, k = 0; i < count; i++, k += 3) {
    if (landed[i]) continue;
    const x = p[k], y = p[k + 1], z = p[k + 2];
    wind(x, y, z, t, w);
    const slip = Math.hypot(v[k] - w[0], v[k + 1] - w[1], v[k + 2] - w[2]), drag = dragPerMass[i];
    // the slip the step ends with, near enough: gravity adds to it, and drag takes from it
    const vx = s.piece(v[k], w[0], 0, slip, drag, dt), vy = s.piece(v[k + 1], w[1], -s.g, slip, drag, dt), vz = s.piece(v[k + 2], w[2], 0, slip, drag, dt);
    const nx = x + (v[k] + vx) / 2 * dt, ny = y + (v[k + 1] + vy) / 2 * dt, nz = z + (v[k + 2] + vz) / 2 * dt, under = ny - ground.height(nx, nz);
    v[k] = vx; v[k + 1] = vy; v[k + 2] = vz;
    if (under > 0) { p[k] = nx; p[k + 1] = ny; p[k + 2] = nz; continue; }

    // it meets the ground on the way, and is there at the end of the step
    const over = y - ground.height(x, z), part = over > 0 ? over / (over - under) : 0;
    p[k] = x + part * (nx - x); p[k + 2] = z + part * (nz - z); p[k + 1] = ground.height(p[k], p[k + 2]);
    let ux = -ground.gradX(p[k], p[k + 2]), uz = -ground.gradZ(p[k], p[k + 2]);
    const long = Math.sqrt(ux * ux + 1 + uz * uz), uy = 1 / long;
    ux /= long; uz /= long;
    const into = vx * ux + vy * uy + vz * uz, off = s.bounce_off(into, bounce[i]);
    if (off < s.piece_stops) { v[k] = v[k + 1] = v[k + 2] = 0; landed[i] = 1; continue; }
    v[k] = s.bounce_along(vx - into * ux) + off * ux;
    v[k + 1] = s.bounce_along(vy - into * uy) + off * uy;
    v[k + 2] = s.bounce_along(vz - into * uz) + off * uz;
  }
  return pieces;
}

// ---- the drone ----
const GUST = 4;                                              // seconds: a gust is how much the wind here has changed since then

/**
 * Fly a drone for dt, in place: { position, velocity, heading, pitch, roll }. What it is told goes from -1 to 1: pitch
 * above 0 lifts its nose and drives it back, roll above 0 leans it and drives it to the right, yaw above 0 turns it to
 * the right, throttle above 0 lifts it. Its own pitch and roll, in radians, are how it hangs in the air.
 */
export function stepDrone(drone, t, dt, { pitch, roll, yaw, throttle }, wind, ground) {
  finite("what a drone is told", pitch, roll, yaw, throttle);
  [pitch, roll, yaw, throttle] = [pitch, roll, yaw, throttle].map((v) => clamp(v, -1, 1));
  const { position: p, velocity: v } = drone, w = wind(p[0], p[1], p[2], t, [0, 0, 0]), was = wind(p[0], p[1], p[2], t - GUST, [0, 0, 0]);
  drone.heading += s.drone_turn(yaw, w[2] * Math.cos(drone.heading) - w[0] * Math.sin(drone.heading), dt);
  const ax = Math.cos(drone.heading), az = Math.sin(drone.heading), rx = -az, rz = ax;       // ahead, and to the right
  v[0] = s.drone_level(v[0], w[0], -pitch * ax + roll * rx, dt);
  v[1] = s.drone_up(v[1], w[1], throttle, dt);
  v[2] = s.drone_level(v[2], w[2], -pitch * az + roll * rz, dt);
  for (let k = 0; k < 3; k++) p[k] += v[k] * dt;
  const floor = ground.height(p[0], p[2]) + s.drone_floor;
  if (p[1] < floor) { p[1] = floor; v[1] = Math.max(0, v[1]); }
  const gx = w[0] - was[0], gz = w[2] - was[2];
  drone.pitch = s.drone_tilt(drone.pitch, s.drone_nose(pitch, gx * ax + gz * az), dt);
  drone.roll = s.drone_tilt(drone.roll, s.drone_lean(roll, gx * rx + gz * rz), dt);
  return drone;
}
