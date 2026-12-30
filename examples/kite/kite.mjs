// The kite itself: its choice (from kite.sel) and how it flies and ripples.
// Its spec is owl/components/kite-selection-world.md, quoted below as "spec".
// The hill, the wind and the clouds come from the engine, which is the browser's copy of field.sel.
import { wmag, ground, ground_gx, ground_gz, windVec } from "../../engine/field.mjs";

export const SPEED = 11;          // spec: "at no more than its 11 m/s flight speed"
export const CLEAR = 12;          // spec: "never within 12 m of the hill when len permits"

const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a, b) => add(a, b, -1);
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const size = (a) => Math.hypot(...a);
const gap = (a, b) => size(sub(a, b));

/** How far a point is above a floor `by` metres over the hill: CLEAR for flying, 0 for the ground itself. */
const spare = (p, by = CLEAR) => p[1] - ground(p[0], p[2]) - by;
/** The way to more clearance: the gradient of spare. */
const uphill = (p) => [-ground_gx(p[0], p[2]), 1, -ground_gz(p[0], p[2])];
/** The nearest point of a ball. */
const into = (p, c, r) => { const d = gap(p, c); return d <= r ? p : add(c, sub(p, c), r / d); };
/** The nearest point of the floor or above it, taking the slope there as flat. */
const lifted = (p, by) => { const g = uphill(p); return add(p, g, Math.max(0, -spare(p, by)) / dot(g, g)); };
/** Between `low`, under the floor, and `high`, above it: a point of the floor, on its clear side. */
const surface = (low, high, by) => {
  for (let i = 0; i < 40; i++) {
    const mid = add(low, sub(high, low), 0.5);
    if (spare(mid, by) >= 0) high = mid; else low = mid;
  }
  return high;
};

/** Whether there is clear air straight above the hand, within the string. Spec: "from 10.3 m of string up". */
const reaches = (hand, len) => spare(add(hand, [0, len, 0])) >= 0;

/**
 * Bring a point inside the string and clear of the hill, both at once, moving it little.
 * Spec: on a string too short to reach clear air the kite is "len straight above the hand".
 */
export function hold(p, hand, len) {
  return reaches(hand, len) ? above(p, hand, len, CLEAR) : add(hand, [0, len, 0]);
}

/** A point near `p`, inside the string and `by` above the hill. Straight above the hand there must be one. */
function above(p, hand, len, by) {
  let q = into(p, hand, len);
  for (let i = 0; i < 3 && spare(q, by) < 0; i++) q = into(lifted(q, by), hand, len);
  return spare(q, by) >= 0 ? [...q] : surface(q, add(hand, [0, len, 0]), by);   // the string's ball is convex: the way up stays in it
}

/**
 * sel: kite(hx, hy, hz, len, t, want) = @[p: [3]] -want * wmag(p[0], p[1], p[2], t)
 *        st (p[0] - hx)^2 + (p[1] - hy)^2 + (p[2] - hz)^2 <= len^2, p[1] - ground(p[0], p[2]) >= 12
 * Solved the way the browser can afford: a spread of starts, then a shrinking local search,
 * every candidate put back inside the string and above the hill.
 * `from` is not in the sel: it only chooses among points the sel scores equally.
 */
export function kite(hand, len, t, want, from = hand) {
  const TIE = 1e-9;
  const score = (p) => -want * wmag(p[0], p[1], p[2], t) + TIE * Math.hypot(p[0] - from[0], p[1] - from[1], p[2] - from[2]);
  let best = hold(from, hand, len), bv = score(best);
  const dirs = [];
  for (let i = 0; i < 8; i++) for (const el of [-0.3, 0.3, 0.9]) {
    const a = (i / 8) * 2 * Math.PI;
    dirs.push([Math.cos(a) * Math.cos(el), Math.sin(el), Math.sin(a) * Math.cos(el)]);
  }
  for (const d of dirs) for (const r of [len, len * 0.55]) {
    const p = hold([hand[0] + d[0] * r, hand[1] + d[1] * r, hand[2] + d[2] * r], hand, len), v = score(p);
    if (v < bv) { best = p; bv = v; }
  }
  for (let step = len * 0.45; step > 1e-4; step *= 0.7) {
    let moved = false;
    for (const d of dirs) {
      const p = hold([best[0] + d[0] * step, best[1] + d[1] * step, best[2] + d[2] * step], hand, len), v = score(p);
      if (v < bv - 1e-12) { best = p; bv = v; moved = true; }
    }
    if (!moved) step *= 0.7;
  }
  return best;
}

/** A point of both balls: the nearest to `p`, or the furthest along `p` when it is a direction (`far`). They must meet. */
function both(p, [a, ra], [b, rb], far = false) {
  const inA = far ? add(a, p, ra / size(p)) : into(p, a, ra);
  if (gap(inA, b) <= rb) return inA;
  const inB = far ? add(b, p, rb / size(p)) : into(p, b, rb);
  if (gap(inB, a) <= ra) return inB;
  // on the circle where the two spheres cross
  const D = gap(a, b), axis = sub(b, a).map((v) => v / D), x = (D * D + ra * ra - rb * rb) / (2 * D);
  const c = add(a, axis, x), d = far ? p : sub(p, c), side = add(d, axis, -dot(d, axis)), s = size(side);
  return s > 0 ? add(c, side, Math.sqrt(Math.max(0, ra * ra - x * x)) / s) : c;
}

/**
 * One step of flight towards the target. `was` is where the hand stood before the step.
 * The string, the step and the floor hold together wherever one point can satisfy all three.
 * Where none can, they give way in this order, by as little as is needed:
 *   the floor first: the kite goes as clear of the hill as the string and its speed allow, and climbs back;
 *   then the step, when the string is reeled in faster than the kite flies, or at the ground itself.
 * The string never stretches, and the kite is never under the ground.
 */
export function fly(pos, target, hand, len, dt, was = hand) {
  const q = glide(pos, target, hand, len, dt, was);
  return spare(q, 0) >= 0 ? q : above(q, hand, len, 0);
}

function glide(pos, target, hand, len, dt, was) {
  const own = SPEED * dt, d = sub(target, pos), r = size(d);
  const pulled = Math.max(0, gap(pos, hand) - len);         // how far the string drags it, if it does nothing
  let reach = own + gap(hand, was);
  if (pulled > reach) reach = pulled + own;
  const string = [hand, len], step = [pos, reach];
  let q = both(r > own ? add(pos, d, own / r) : target, string, step);
  if (spare(q) >= 0 || !reaches(hand, len)) return [...q];
  q = both(lifted(q), string, step);                        // slide along the floor, not into it
  if (spare(q) >= 0) return q;
  let high = q;
  for (let i = 0; i < 4; i++) {                             // the clearest point it can get to
    const h = both(uphill(high), string, step, true);
    if (spare(h) > spare(high)) high = h;
  }
  return spare(high) >= 0 ? surface(q, high) : high;
}

/**
 * spec: "ripples the cloth by local wind speed".
 * u, v run -1..1 across the sail. Returns how far that part of the sail stands out of its own plane.
 */
export function ripple(u, v, windSpeed, t) {
  const a = 0.06 + 0.055 * Math.min(1.6, windSpeed / 7);
  return a * (Math.sin(5.5 * v - 7.5 * t + 2.2 * u) + 0.45 * Math.sin(9 * u + 4 * v - 5 * t)) * (0.35 + 0.65 * (1 - Math.abs(v)));
}

/** spec: "`face` into local wind vector, `up` along string vector". */
export function frame(pos, hand, t) {
  const w = windVec(pos[0], pos[1], pos[2], t);
  const wl = Math.hypot(...w) || 1;
  const face = [w[0] / wl, w[1] / wl, w[2] / wl];                       // the sail faces into the wind
  const line = [pos[0] - hand[0], pos[1] - hand[1], pos[2] - hand[2]];
  const ll = Math.hypot(...line) || 1;
  return { face, up: [line[0] / ll, line[1] / ll, line[2] / ll], speed: wl };
}

/**
 * spec: the string hangs "as a catenary", `len` long, and lies on the grass where it would hang lower.
 * n points from the hand to the kite, evenly spaced along the string.
 */
export function string(hand, pos, len, n) {
  const dx = pos[0] - hand[0], dz = pos[2] - hand[2], up = pos[1] - hand[1];
  const across = Math.max(1e-3, Math.hypot(dx, dz)), slack = Math.sqrt(Math.max(0, len * len - up * up)) / across;
  const pts = Array.from({ length: n }, (_, i) => i / (n - 1));
  if (!(slack > 1 + 1e-9)) return pts.map((k) => add(hand, [dx, up, dz], k));      // taut: straight
  let lo = 0, hi = 1;                                       // sinh(z) / z = slack gives the curve's scale
  while (Math.sinh(hi) / hi < slack) hi *= 2;
  for (let i = 0; i < 60; i++) { const z = (lo + hi) / 2; if (Math.sinh(z) / z < slack) lo = z; else hi = z; }
  const z = (lo + hi) / 2, a = across / (2 * z), u0 = Math.atanh(up / len) - z, s0 = a * Math.sinh(u0);
  return pts.map((k, i) => {
    if (i === 0) return [...hand];
    if (i === n - 1) return [...pos];
    const s = s0 + k * len, x = a * (Math.asinh(s / a) - u0) / across;
    const p = [hand[0] + dx * x, hand[1] + Math.hypot(a, s) - Math.hypot(a, s0), hand[2] + dz * x];
    return [p[0], Math.max(p[1], ground(p[0], p[2]) + 0.05), p[2]];
  });
}
