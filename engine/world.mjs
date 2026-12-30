// The world's clock and the parts that live by it. No graphics card, no page and no wall clock in here.
import { makeRandom } from "./random.mjs";

/** The order of a step and of a picture. Within a phase, parts go by name, so the order they were added in is nothing. */
export const PHASES = ["view", "terrain", "air", "water", "flight", "effects"];

/**
 * What parts hand each other, and what each gives while its part is off: what the world is like without that part.
 * Then the actions, which a part that is off ignores and does not store.
 * The world puts these in place itself, so that no part has to. ground is the world's bare ground.
 */
const fill = (...values) => (out = []) => { values.forEach((v, i) => { out[i] = v; }); return out; };
const last = (f) => (...args) => f(args.at(-1));
const ignored = () => () => {};
const ignoredLasting = () => () => ({ stop() {} });
const ABSENT = {
  surface: (ground) => (x, z) => ground.height(x, z),
  depth: () => () => 0,
  flow: () => last(fill(0, 0)),
  isWet: () => () => false,
  wind: () => last(fill(0, 0, 0)),
  rise: () => () => 0,
  shade: () => () => 0,
  sun: () => last(fill(...DAYLIGHT)),
  sight: () => () => null,
  shakeOffset: () => last(fill(0, 0, 0)),
  drag: () => () => 0,
  lift: () => () => 0,
  shedding: () => () => 0,

  blast: ignored, burst: ignored, mushroom: ignored, beam: ignored, shake: ignored, add: ignored, strike: ignored,
  steam: ignoredLasting, smoke: ignoredLasting, trail: ignoredLasting, showPieces: ignoredLasting,
  dressCrater: ignoredLasting, glow: ignoredLasting, rotor: ignoredLasting,
};
/** Where the sun stands when no sky says: the light of a bare stage. */
export const DAYLIGHT = [-68, 52, -42].map((v) => v / Math.hypot(68, 52, 42));

/**
 * maxSteps is the most steps one advance takes. Time beyond it is dropped and counted, so a slow machine runs slow
 * and never takes a longer step. Give Infinity to run ahead with no picture. ground, { height(x, z), ... }, is what is
 * left where water is switched off; a world with water needs it.
 */
export function createWorld({ seed = 1, dt = 1 / 60, maxSteps = 5, ground } = {}) {
  if (!(dt > 0 && dt < Infinity)) throw new RangeError(`a world's dt must be a number of seconds above 0, not ${dt}`);
  if (!(maxSteps >= 1 && (Number.isInteger(maxSteps) || maxSteps === Infinity))) {
    throw new RangeError(`maxSteps must be a whole number from 1 up, or Infinity, not ${maxSteps}`);
  }
  if (ground !== undefined && typeof ground?.height !== "function") throw new TypeError("a world's ground needs height(x, z)");
  const random = makeRandom(seed);
  const parts = new Map();       // name -> { name, part, phase, visual, on, drawn }, in the order they were added
  let order = [];                // the same, in the order they step and are drawn
  let steps = 0, waiting = 0, droppedSteps = 0;

  const get = (name) => {
    const p = parts.get(name);
    if (!p) throw new Error(`this world has no part called ${name}; it has ${[...parts.keys()].join(", ") || "none"}`);
    return p;
  };

  /** Whether a part is taking steps. One that is not is absent: what it hands out says so. */
  const live = (p) => p.on && (p.drawn || !p.visual);

  /** The part's own random numbers. Two parts that both ask for "puffs" get different ones. */
  function ownRandom(name) {
    const { next, range } = random.stream(`${name}/`);
    return { next, range, stream: (what) => random.stream(`${name}/${what}`) };
  }

  function guard(p) {
    if (typeof p.part.height === "function") throw new TypeError(`${p.name} is a ground, which is never off; give it to createWorld and not to add()`);
    for (const [what, absent] of Object.entries(ABSENT)) {
      const real = p.part[what];
      if (typeof real !== "function") continue;
      if (what === "surface" && !ground) throw new TypeError(`${p.name} has a surface(), so the world needs a ground: createWorld({ ground })`);
      const without = absent(ground);
      p.part[what] = (...args) => (live(p) ? real.apply(p.part, args) : without(...args));
    }
    // an hour is set at a moment, and a part that takes no step does not know which it is
    const { setHour } = p.part;
    if (typeof setHour === "function") p.part.setHour = (hour) => setHour.call(p.part, hour, steps * dt);
  }

  return {
    seed,
    dt,
    /** Seconds since the start: steps taken times dt. */
    get t() { return steps * dt; },
    /** Seconds that were asked for and never simulated. */
    get dropped() { return droppedSteps * dt; },

    /**
     * Add a part, on and drawn, and get it back. Give the part, or a function that is handed the part's own random
     * numbers and makes it. visual: nothing depends on it, so it need not step while it is not drawn.
     */
    add(name, part, { visual = false } = {}) {
      if (typeof name !== "string" || !name || name.includes("/")) throw new TypeError(`a part's name is a word without a /, not ${name}`);
      if (parts.has(name)) throw new Error(`this world already has a part called ${name}`);
      if (typeof part === "function") part = part(ownRandom(name));
      for (const need of ["step", "setOn", "dispose"]) {
        if (typeof part?.[need] !== "function") throw new TypeError(`the part ${name} has no ${need}()`);
      }
      if ((typeof part.draw === "function") !== (typeof part.setDrawn === "function")) {
        throw new TypeError(`the part ${name} needs both draw() and setDrawn(), or neither if it has no picture`);
      }
      if (!PHASES.includes(part.phase)) throw new TypeError(`the part ${name} needs a phase, one of ${PHASES.join(", ")}, not ${part.phase}`);
      const p = { name, part, phase: PHASES.indexOf(part.phase), visual, on: true, drawn: true };
      guard(p);
      parts.set(name, p);
      order = [...parts.values()].sort((a, b) => a.phase - b.phase || (a.name < b.name ? -1 : 1));
      return part;
    },

    /** The person's switch. A part that comes back goes on from the state it kept. */
    set(name, on) {
      const p = get(name);
      on = Boolean(on);
      if (p.on === on) return;
      p.on = on;
      p.part.setOn(on);
      if (on) p.part.setDrawn?.(p.drawn);                // it may have been set aside, or brought back, meanwhile
    },
    isOn: (name) => get(name).on,

    /** Show or hide a part. It keeps its state, and keeps stepping unless it is visual. */
    setDrawn(name, on) {
      const p = get(name);
      on = Boolean(on);
      if (p.drawn === on) return;
      p.drawn = on;
      if (p.on) p.part.setDrawn?.(on);
    },
    isDrawn: (name) => get(name).drawn,

    /** Let this many seconds pass: as many whole steps as fit. What is left over waits for the next call. */
    advance(seconds) {
      if (!(seconds >= 0 && seconds < Infinity)) throw new RangeError(`cannot advance by ${seconds} seconds`);
      waiting += seconds / dt;
      const due = Math.floor(waiting + 1e-6);            // so that sixty sixtieths are sixty steps
      waiting = Math.max(0, waiting - due);
      const take = Math.min(due, maxSteps);
      droppedSteps += due - take;
      for (let i = 0; i < take; i++) {
        const t = steps * dt;
        for (const p of order) if (live(p)) p.part.step(t, dt);
        steps++;
      }
    },

    /**
     * Draw every part that is on and drawn. view is { camera }. The parts also get t, the moment to draw, which every
     * moving part draws at, and blend: how far, from 0 to 1, it is from the step before the last to the last.
     */
    draw(view) {
      const blend = Math.min(waiting, 1), now = { ...view, t: (steps - 1 + blend) * dt, blend };
      for (const p of order) if (p.on && p.drawn) p.part.draw?.(now);
    },

    /** Dispose of every part, the last added first. */
    dispose() {
      const all = [...parts.values()].reverse();
      parts.clear();
      order = [];
      for (const p of all) { p.on = false; p.part.dispose(); }
    },
  };
}
