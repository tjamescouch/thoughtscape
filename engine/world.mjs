// The world's clock and the parts that live by it. No graphics card, no page and no wall clock in here.
import { makeRandom } from "./random.mjs";

/**
 * maxSteps is the most steps one advance takes. Time beyond it is dropped and counted, so a slow machine runs slow
 * and never takes a longer step. Give Infinity to run ahead with no picture.
 */
export function createWorld({ seed = 1, dt = 1 / 60, maxSteps = 5 } = {}) {
  if (!(dt > 0 && dt < Infinity)) throw new RangeError(`a world's dt must be a number of seconds above 0, not ${dt}`);
  if (!(maxSteps >= 1)) throw new RangeError(`a world must be allowed at least one step, not ${maxSteps}`);
  const parts = new Map();       // name -> { part, visual, on, drawn }, in the order they were added
  let steps = 0, waiting = 0, droppedSteps = 0;

  const get = (name) => {
    const p = parts.get(name);
    if (!p) throw new Error(`this world has no part called ${name}; it has ${[...parts.keys()].join(", ") || "none"}`);
    return p;
  };

  return {
    seed,
    dt,
    random: makeRandom(seed),
    /** Seconds since the start: steps taken times dt. */
    get t() { return steps * dt; },
    /** Seconds that were asked for and never simulated. */
    get dropped() { return droppedSteps * dt; },

    /** Add a part, on and drawn. visual: nothing depends on it, so it need not step while it is not drawn. */
    add(name, part, { visual = false } = {}) {
      if (parts.has(name)) throw new Error(`this world already has a part called ${name}`);
      for (const need of ["step", "setOn", "dispose"]) {
        if (typeof part?.[need] !== "function") throw new TypeError(`the part ${name} has no ${need}()`);
      }
      if ((typeof part.draw === "function") !== (typeof part.setDrawn === "function")) {
        throw new TypeError(`the part ${name} needs both draw() and setDrawn(), or neither if it has no picture`);
      }
      parts.set(name, { part, visual, on: true, drawn: true });
      return part;
    },

    /** The person's switch. */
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
        for (const p of parts.values()) if (p.on && (p.drawn || !p.visual)) p.part.step(t, dt);
        steps++;
      }
    },

    /** Draw every part that is on and drawn, at the time the world has reached. view is { camera }. */
    draw(view) {
      const now = { ...view, t: steps * dt };
      for (const p of parts.values()) if (p.on && p.drawn) p.part.draw?.(now);
    },

    /** Dispose of every part, the last added first. */
    dispose() {
      const all = [...parts.values()].reverse();
      parts.clear();
      for (const p of all) p.part.dispose();
    },
  };
}
