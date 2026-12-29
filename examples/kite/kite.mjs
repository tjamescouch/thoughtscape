// The kite itself: its choice (from kite.sel) and how it flies and ripples (from product.md).
// The hill, the wind and the clouds come from the engine, which is the browser's copy of field.sel.
import { wmag, ground, windVec } from "../../engine/field.mjs";

export const SPEED = 11;          // spec: "never faster than its own speed, so it trails"
export const CLEAR = 12;          // spec: a kite needs air under it, 12 m of it

/** Keep a point inside the string and clear of the hill. Spec: the string never stretches. */
export function hold(p, hand, len) {
  const d = [p[0] - hand[0], p[1] - hand[1], p[2] - hand[2]];
  const r = Math.hypot(...d);
  let q = r <= len ? [...p] : [hand[0] + (d[0] / r) * len, hand[1] + (d[1] / r) * len, hand[2] + (d[2] / r) * len];
  const floor = ground(q[0], q[2]) + CLEAR;
  if (q[1] < floor) q[1] = Math.min(floor, hand[1] + len);
  return q;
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

/** spec: "it flies towards that point, never faster than its own speed". */
export function fly(pos, target, hand, len, dt) {
  const d = [target[0] - pos[0], target[1] - pos[1], target[2] - pos[2]];
  const r = Math.hypot(...d);
  if (r < 1e-9) return [...pos];
  const move = Math.min(r, SPEED * dt);
  return hold([pos[0] + (d[0] / r) * move, pos[1] + (d[1] / r) * move, pos[2] + (d[2] / r) * move], hand, len);
}

/**
 * spec: "the sail ripples: the wind that reaches each part of it lifts that part."
 * u, v run -1..1 across the sail. Returns how far that part of the sail stands out of its own plane.
 */
export function ripple(u, v, windSpeed, t) {
  const a = 0.06 + 0.055 * Math.min(1.6, windSpeed / 7);
  return a * (Math.sin(5.5 * v - 7.5 * t + 2.2 * u) + 0.45 * Math.sin(9 * u + 4 * v - 5 * t)) * (0.35 + 0.65 * (1 - Math.abs(v)));
}

/** spec: "the kite turns to face the wind, and leans away from the string." */
export function frame(pos, hand, t) {
  const w = windVec(pos[0], pos[1], pos[2], t);
  const wl = Math.hypot(...w) || 1;
  const face = [w[0] / wl, w[1] / wl, w[2] / wl];                       // the sail faces into the wind
  const line = [pos[0] - hand[0], pos[1] - hand[1], pos[2] - hand[2]];
  const ll = Math.hypot(...line) || 1;
  return { face, up: [line[0] / ll, line[1] / ll, line[2] / ll], speed: wl };
}
