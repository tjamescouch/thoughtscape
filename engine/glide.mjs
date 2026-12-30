// A glider on wind alone, and the choice of where to take it next. It runs in Node and needs no other flight file.
// The sums are in sel/glide.sel.
import * as s from "./gen/glide.mjs";

/** What a glider can do: bank in radians to either side, airspeed in m/s. */
export const GLIDER = { bank: s.bank_max, airspeed: [s.airspeed_min, s.airspeed_max] };
const clamp = (v, low, high) => Math.min(high, Math.max(low, v));

/** How fast it sinks through the air, in m/s, at an airspeed in m/s and a bank in radians to either side. */
export function sinkRate(airspeed, bank) {
  return s.sink(airspeed, bank);
}

const w = [0, 0, 0];
/** Fly p, { x, y, z, heading, bank, airspeed }, for dt towards the bank and airspeed asked for. The wind is that of the middle of the way. */
function fly(p, t, dt, bank, airspeed, wind) {
  const a = p.airspeed, b = s.ramp(a, airspeed, s.airspeed_rate, dt), fast = s.ramp_mean(a, airspeed, s.airspeed_rate, dt);
  const lean = s.ramp_mean(p.bank, bank, s.bank_rate, dt), turned = s.turn(fast, lean) * dt, way = p.heading + turned / 2;
  // what it sinks by, and what speeding up costs or slowing down gives: height and airspeed change into each other whole
  const climb = -s.sink(fast, lean) - (s.energy(0, b) - s.energy(0, a)) / dt;
  const level = s.along(fast, climb), vx = level * Math.cos(way), vz = level * Math.sin(way);
  wind(p.x + vx * dt / 2, p.y + climb * dt / 2, p.z + vz * dt / 2, t + dt / 2, w);
  p.x += (vx + w[0]) * dt;
  p.y += (climb + w[1]) * dt;
  p.z += (vz + w[2]) * dt;
  p.heading += turned;
  p.bank = s.ramp(p.bank, bank, s.bank_rate, dt);
  p.airspeed = b;
}

const one = { x: 0, y: 0, z: 0, heading: 0, bank: 0, airspeed: 0 };
const take = (glider, p) => { [p.x, p.y, p.z] = glider.position; p.heading = glider.heading; p.bank = glider.bank; p.airspeed = glider.airspeed; };

/**
 * Fly a glider for dt, in place: { position, heading, bank, airspeed }. The second argument from the middle is what it
 * is told: a bank, to the right above 0, and an airspeed, which it takes on as fast as it can. Its airspeed is through
 * the air, and it drifts with the wind. One that meets the ground has landed: it lies there with an airspeed of 0.
 */
export function stepGlider(glider, t, dt, { bank, airspeed }, wind, ground) {
  if (!Number.isFinite(bank) || !Number.isFinite(airspeed)) throw new TypeError(`a glider is told a bank and an airspeed, not ${bank} and ${airspeed}`);
  const at = glider.position;
  if (glider.airspeed === 0) return glider;
  const [x, y, z] = at, over = y - ground.height(x, z), p = one;
  take(glider, p);
  fly(p, t, dt, clamp(bank, -s.bank_max, s.bank_max), clamp(airspeed, s.airspeed_min, s.airspeed_max), wind);
  const under = p.y - ground.height(p.x, p.z);
  if (under > 0) {
    at[0] = p.x; at[1] = p.y; at[2] = p.z;
    glider.heading = p.heading; glider.bank = p.bank; glider.airspeed = p.airspeed;
    return glider;
  }
  const part = over > 0 ? over / (over - under) : 0;
  at[0] = x + part * (p.x - x); at[2] = z + part * (p.z - z); at[1] = ground.height(at[0], at[2]);
  glider.heading = p.heading; glider.bank = 0; glider.airspeed = 0;
  return glider;
}

// ---- where to go next ----
const STEPS = 8;                                             // of half a second: a look ahead, and what it is compared with, both take these

/**
 * What comes of holding a bank and an airspeed for the next 4 s: { bank, airspeed, energyHeight, clearance }. The height
 * it could have at the end, in metres, airspeed counted in, and the least it is ever above the ground until then.
 */
export function lookAhead(glider, t, bank, airspeed, wind, ground) {
  const p = one, dt = s.ahead / STEPS;
  take(glider, p);
  let before = p.y - ground.height(p.x, p.z), clearance = before;
  for (let i = 0; i < STEPS; i++) {
    const { x, y, z } = p;
    fly(p, t + i * dt, dt, bank, airspeed, wind);
    const over = p.y - ground.height(p.x, p.z);
    if (Math.min(over, before) < 3 * s.clear) clearance = Math.min(clearance, (y + p.y) / 2 - ground.height((x + p.x) / 2, (z + p.z) / 2));
    clearance = Math.min(clearance, over);
    before = over;
  }
  return { bank, airspeed, energyHeight: s.energy(p.y, p.airspeed), clearance };
}

/** Whether a is the better of two looks ahead: clear of the ground first, then the most energy height; if neither is clear, the clearest. */
export function better(a, b) {
  const clear = a.clearance >= s.clear;
  if (clear !== b.clearance >= s.clear) return clear;
  return clear ? a.energyHeight > b.energyHeight : a.clearance > b.clearance;
}

const BANKS = [-1, -2 / 3, -1 / 3, 0, 1 / 3, 2 / 3, 1], SPEEDS = [-1, 0, 1];
/** Slope and bend of the parabola through three values at a - before, a and a + after. A side of no width is left out. */
function bend(low, at, high, before, after) {
  if (!(before > 0)) return [(high - at) / after, 0];
  if (!(after > 0)) return [(at - low) / before, 0];
  const e = (at - low) / before, f = (high - at) / after;
  return [(e * after + f * before) / (before + after), 2 * (f - e) / (before + after)];
}
/** How far to go to the top of a parabola, no further than reach. */
const top = (slope, bent, reach) => (bent < 0 ? clamp(-slope / bent, -reach, reach) : Math.sign(slope) * reach);

/**
 * @ over bank and airspeed: held for the next 4 s, the most energy height with at least 15 m of air under it all the
 * way, or if there is no such thing, the most air under it. Some 45 looks ahead: 21 spread over all it can do, then
 * from the best one or two closer and closer, each time to the top of the parabola through five of them, along the edge
 * of what stays clear where that is in the way.
 */
export function bestGlide(glider, t, wind, ground) {
  if (glider.airspeed === 0) return { bank: 0, airspeed: s.glide_at, energyHeight: glider.position[1], clearance: 0 };
  // what it cannot reach in time ends no differently from the nearest it can
  const reach = s.airspeed_rate * s.ahead, slowest = clamp(glider.airspeed - reach, s.airspeed_min, s.airspeed_max), half = (clamp(glider.airspeed + reach, s.airspeed_min, s.airspeed_max) - slowest) / 2;
  // both are counted from -1 to 1 from here on
  const look = (b, a) => Object.assign(lookAhead(glider, t, b * s.bank_max, slowest + half * (a + 1), wind, ground), { b, a });

  const row = BANKS.map((b) => SPEEDS.map((a) => look(b, a)).reduce((p, q) => (better(q, p) ? q : p)));
  const tops = row.filter((p, i) => !(i > 0 && better(row[i - 1], p)) && !(i < row.length - 1 && better(row[i + 1], p))).sort((p, q) => (better(p, q) ? -1 : 1));
  const first = closeIn(tops[0], look);
  // a second hill of nearly the same height may have the higher top
  const other = tops[1];
  if (!other || (first.clearance >= s.clear && !(other.clearance >= s.clear && other.energyHeight > first.energyHeight - 1))) return plain(first);
  const second = closeIn(other, look);
  return plain(better(second, first) ? second : first);
}
const plain = ({ bank, airspeed, energyHeight, clearance }) => ({ bank, airspeed, energyHeight, clearance });

function closeIn(best, look) {
  for (let i = 0, db = 0.17, da = 0.5; i < 5; i++, db /= 2, da /= 2) {
    const c = best, { b, a } = c, right = look(Math.min(1, b + db), a), left = look(Math.max(-1, b - db), a), fast = look(b, Math.min(1, a + da)), slow = look(b, Math.max(-1, a - da));
    const bends = (what) => [bend(left[what], c[what], right[what], b - left.b, right.b - b), bend(slow[what], c[what], fast[what], a - slow.a, fast.a - a)];
    const clear = c.clearance >= s.clear, [[gb, hb], [ga, ha]] = bends(clear ? "energyHeight" : "clearance");
    let u = top(gb, hb, 2 * db), v = top(ga, ha, 2 * da);
    if (clear) {
      const [[cb], [ca]] = bends("clearance"), spare = s.clear + 0.02 * db - c.clearance;      // a little inside
      if (cb * clamp(u, -1 - b, 1 - b) + ca * clamp(v, -1 - a, 1 - a) < spare) {
        // too low there: the top of the same parabolas along the line where the clearance is just enough
        const n = Math.hypot(cb, ca), eb = cb * spare / n / n, ea = ca * spare / n / n, tb = -ca / n, ta = cb / n;
        const along = top((gb + hb * eb) * tb + (ga + ha * ea) * ta, hb * tb * tb + ha * ta * ta, 2 * Math.min(db / Math.max(Math.abs(tb), 1e-9), da / Math.max(Math.abs(ta), 1e-9)));
        u = eb + along * tb;
        v = ea + along * ta;
      }
    }
    for (const near of [right, left, fast, slow]) if (better(near, best)) best = near;
    if (Number.isFinite(u + v) && (u || v)) {
      const there = look(clamp(b + u, -1, 1), clamp(a + v, -1, 1));
      if (better(there, best)) best = there;
    }
  }
  return best;
}
