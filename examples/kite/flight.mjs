// The world of the kite page, advanced by one fixed time step whatever the display does.
// index.html draws it; nothing here draws, and nothing there moves the kite.
import { ground } from "../../engine/field.mjs";
import { kite, fly, pull } from "./kite.mjs";

export const STEP = 1 / 120;      // seconds. spec: "advance everything that moves by one fixed time step"
export const FIELD = 100;         // the field is this many metres on a side
const WALK = 22, REEL = 22;       // spec: "22 m/s along each axis", "22 m/s"
const TAIL = 16;
const PATIENCE = 0.3;             // spec: "after `0.3 s` of that"

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const handAt = (x, z) => [x, ground(x, z) + 1.7, z];

/** The world at t = 0. The kite starts where it belongs, not mid-flight. */
export function start({ len = 36, want = 1 } = {}) {
  const hand = handAt(22, 14), pos = kite(hand, len, 0, want);
  return { n: 0, t: 0, hand, len, want, pos, stopped: 0, tail: Array.from({ length: TAIL }, () => [...pos]) };
}

/** One step. `keys` are the keys held down for all of it. */
export function step(w, keys) {
  const held = (k) => (keys.has(k) ? 1 : 0), was = w.hand;
  w.n++; w.t = w.n * STEP;
  const x = (held("ArrowRight") - held("ArrowLeft")) * WALK * STEP, z = (held("ArrowUp") - held("ArrowDown")) * WALK * STEP;
  const walk = (k) => handAt(clamp(was[0] + x * k, 0, FIELD), clamp(was[2] + z * k, 0, FIELD));
  const reel = held("]") - held("["), len = w.len, asked = reel ? clamp(len + reel * REEL * STEP, 8, 70) : len;
  [w.hand, w.len] = pull(w.pos, len, walk, asked, STEP);
  w.stopped = asked !== len && w.len === len ? w.stopped + 1 : 0;       // steps in a row the string was asked to move and could not
  w.pos = fly(w.pos, kite(w.hand, w.len, w.t, w.want, w.pos), w.hand, w.len, STEP, was);
  if (w.n % 2 === 0) { w.tail.unshift([...w.pos]); w.tail.pop(); }     // the tail is where the kite was, 60 times a second
}

/** Whether to say that the string is waiting for the kite: not for a stop too short to notice. */
export const waitsForKite = (w) => w.stopped * STEP > PATIENCE;

/**
 * Turns a display's frames into whole steps. What the player does is stamped with its own time and takes
 * effect at the first step after it, so it lands on the same step at any frame rate. Things done are never
 * reordered: a key let go during a stall is let go after it was pressed.
 * A display too slow to keep up slows the world down; it never lengthens the step.
 */
export function clock(onStep, slowest = 0.05) {
  let zero = null, n = 0, waiting = [];
  const due = (k) => zero + k * STEP * 1000;
  return {
    /** Something to do at `at`, in the same milliseconds as frame's `now`. */
    at(at, act) { waiting.push({ at, act }); },
    frame(now) {
      if (zero === null) zero = now;
      const late = now - due(n) - slowest * 1000;
      if (late > 0) { zero += late; for (const w of waiting) w.at = Math.min(w.at + late, now); }
      for (; due(n + 1) <= now; n++) {
        while (waiting.length && waiting[0].at <= due(n)) waiting.shift().act();
        onStep();
      }
    },
  };
}
