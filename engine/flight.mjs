// Things that fly through any wind over any ground: a cheap shell and the aim for it, pieces of something broken, and
// a drone. It runs in Node. The sums are in sel/flight.sel.
import * as s from "./gen/flight.mjs";

const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

// ---- the simple shell ----
const LONGEST = 120;                                         // seconds in the air
const EARLIEST = 6;                                          // hair trigger does not look for the ground in the first six steps
const LOOK = 0.5;                                             // metres along the path from one look at the ground to the next, or
const STEEPEST = 8;                                          // this share of its height above the ground, if that is more
const MUZZLE = [10, 1];                                      // in the first 10 m of those six steps, ground less than 1 m over it lets it out

/** One flight, up to the first ground it meets. path, if given, gets a row t, x, y, z for every step. It gives where it lands, how many seconds after t, and in which step. */
function fall([sx, sy, sz], t, elevation, bearing, speed, wind, ground, path) {
  let x = sx, y = sy, z = sz, vx = s.start_x(elevation, bearing, speed), vy = s.start_y(elevation, speed), vz = s.start_z(elevation, bearing, speed);
  let n = 0, gone = 0, long = 0, dx = 0, dy = 0, dz = 0;     // the step, how far it had come before it, and the step itself
  const w = [0, 0, 0];
  /** How far above the ground it is, part of the way through the step. */
  const over = (part) => y + part * dy - ground.height(x + part * dx, z + part * dz) + (n <= EARLIEST && gone + part * long < MUZZLE[0] ? MUZZLE[1] : 0);
  function land(part) {
    const end = { x: x + part * dx, z: z + part * dz, n, after: n && (n - 1 + part) * s.shell_dt };
    end.y = ground.height(end.x, end.z);
    path?.push(t + end.after, end.x, end.y, end.z);
    return end;
  }
  path?.push(t, x, y, z);
  let above = over(0), next = Math.max(LOOK, above / STEEPEST);              // how far it is to the next look
  if (above <= 0) return land(0);
  for (n = 1; n * s.shell_dt < LONGEST + s.shell_dt; n++) {
    wind(x, y, z, t + (n - 1) * s.shell_dt, w);
    dx = vx * s.shell_dt; dy = vy * s.shell_dt; dz = vz * s.shell_dt;
    long = Math.hypot(dx, dy, dz);
    let clear = 0, under = 0;                                // the last look above the ground, and the first one under it
    for (; next < long && !under; next += Math.max(LOOK, above / STEEPEST)) {
      above = over(next / long);
      if (above > 0) clear = next / long; else under = next / long;
    }
    above = over(1);
    // Hair trigger's shell lands where the step ends that it goes under in, and so does this one if it stays under until then.
    let stays = n > EARLIEST && above <= 0;
    if (under) for (let at = under * long + LOOK; stays && at < long; at += LOOK) stays = over(at / long) <= 0;
    if (stays) return land(1);
    // Anywhere else hair trigger's goes on through the ground, and this one stops where it meets it.
    if (under || above <= 0) {
      under ||= 1;
      for (let i = 0; i < 40; i++) { const half = (clear + under) / 2; if (over(half) > 0) clear = half; else under = half; }
      return land(under);
    }
    next = Math.max(LOOK, above / STEEPEST);
    x += dx; y += dy; z += dz; gone += long;
    vx = s.shell_level(vx, w[0]); vy = s.shell_up(vy, w[1]); vz = s.shell_level(vz, w[2]);
    path?.push(t + n * s.shell_dt, x, n > EARLIEST ? y : Math.max(ground.height(x, z), y), z);
  }
  return null;
}

const finite = (what, ...values) => { for (const v of values.flat()) if (!Number.isFinite(v)) throw new TypeError(`${what} must be numbers, not ${v}`); };

/**
 * Fly hair trigger's shell from start, [x, y, z], at the world time t, up to the first ground it meets. Angles in radians,
 * speed in m/s. It gives { hit, hitTime, path }: where it lands, [x, y, z], or null if it is still up after 120 s; the
 * world time then; and rows of t, x, y, z, one every 0.058 s and the last of them the hit, which may come sooner. shellAt
 * reads a path.
 */
export function flyShell(start, t, { elevation, bearing, speed }, wind, ground) {
  finite("a shell's start, time, elevation, bearing and speed", start, t, elevation, bearing, speed);
  const rows = [], end = fall(start, t, elevation, bearing, speed, wind, ground, rows);
  return { hit: end && [end.x, end.y, end.z], hitTime: end && t + end.after, path: Float64Array.from(rows) };
}

/** Where the shell of a path is at the world time t, in out: at its start before it is fired, and at its end after. */
export function shellAt(path, t, out = []) {
  const last = path.length / 4 - 1, i = 4 * clamp(Math.floor((t - path[0]) / s.shell_dt), 0, last - 1), from = path[i], to = path[i + 4];
  const part = to > from ? clamp((t - from) / (to - from), 0, 1) : 1;
  for (let j = 1; j < 4; j++) out[j - 1] = part < 1 ? path[i + j] + part * (path[i + 4 + j] - path[i + j]) : path[i + 4 + j];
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
const BOUNCES = 20;                                          // the most in one step; after that it waits for the next

/** Fly one piece for dt in the wind w. Each time it meets the ground it bounces, there and then, and flies on for what is left. */
function fly({ position: p, velocity: v, dragPerMass, bounce, landed }, i, k, dt, w, ground) {
  for (let left = dt, n = 0; left > 0 && n < BOUNCES; n++) {
    const x = p[k], y = p[k + 1], z = p[k + 2], vx = v[k], vy = v[k + 1], vz = v[k + 2], half = left / 2, drag = dragPerMass[i];
    // Drag is taken from the speed half way through what is left, so in still air it can only take energy away. How fast
    // that is takes two goes: the first with the slip there is now.
    let slip = Math.hypot(vx - w[0], vy - w[1], vz - w[2]), mx = 0, my = 0, mz = 0;
    for (let go = 0; go < 2; go++) {
      mx = s.piece(vx, w[0], 0, slip, drag, half); my = s.piece(vy, w[1], -s.g, slip, drag, half); mz = s.piece(vz, w[2], 0, slip, drag, half);
      slip = Math.hypot(mx - w[0], my - w[1], mz - w[2]);
    }
    const ax = (mx - vx) / half, ay = (my - vy) / half, az = (mz - vz) / half;
    const over = (h) => y + (vy + ay * h / 2) * h - ground.height(x + (vx + ax * h / 2) * h, z + (vz + az * h / 2) * h);
    let h = left;
    const hits = over(h) <= 0;
    if (hits) {
      let low = 0;                                           // the moment it meets the ground, from above
      for (let j = 0; j < 40; j++) { const half = (low + h) / 2; if (over(half) > 0) low = half; else h = half; }
      h = low;
    }
    p[k] = x + (vx + ax * h / 2) * h; p[k + 1] = y + (vy + ay * h / 2) * h; p[k + 2] = z + (vz + az * h / 2) * h;
    v[k] = vx + ax * h; v[k + 1] = vy + ay * h; v[k + 2] = vz + az * h;
    left -= h;
    if (!hits) return;

    p[k + 1] = ground.height(p[k], p[k + 2]);
    let ux = -ground.gradX(p[k], p[k + 2]), uz = -ground.gradZ(p[k], p[k + 2]);
    const long = Math.sqrt(ux * ux + 1 + uz * uz), uy = 1 / long;
    ux /= long; uz /= long;
    const into = v[k] * ux + v[k + 1] * uy + v[k + 2] * uz, off = s.bounce_off(into, bounce[i]);
    if (off < s.piece_stops) { v[k] = v[k + 1] = v[k + 2] = 0; landed[i] = 1; return; }
    v[k] = s.bounce_along(v[k] - into * ux) + off * ux;
    v[k + 1] = s.bounce_along(v[k + 1] - into * uy) + off * uy;
    v[k + 2] = s.bounce_along(v[k + 2] - into * uz) + off * uz;
  }
}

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
    const x = p[k], z = p[k + 2], g = ground.height(x, z);
    if (p[k + 1] < g) p[k + 1] = g;                          // the ground has risen, or it was put there
    wind(x, p[k + 1], z, t, w);
    fly(pieces, i, k, dt, w, ground);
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
