// The sea far out: swell and the current that carries what floats. The maths is sel/water.sel's.
// No graphics card, no page and no clock in here.
import { current_x, current_z, dry, swell, swell_gx, swell_gz, turned } from "./gen/water.mjs";

/** Height above still sea of the swell at (x, z) and time t, under a wind (w0, wz0), and its slope along x and along z. */
export { swell, swell_gx as swellGradX, swell_gz as swellGradZ };

/**
 * The sea's current at (x, z) and time t, in m/s: a stream, a tide that turns, and what the wind drags along. Near a
 * shore it turns to run along it. water is { ground, level, w0, wz0 }, as a swell sea is. None where the still sea is dry.
 */
export function drift(x, z, t, water, out = []) {
  const { ground, level = 0, w0 = 0, wz0 = 0 } = water, deep = level - ground.height(x, z);
  out[0] = out[1] = 0;
  if (!(deep > dry)) return out;
  const u = current_x(x, z, t, w0), w = current_z(x, z, t, wz0);
  if (deep >= 14) { out[0] = u; out[1] = w; return out; }                      // too deep to feel the shore
  const gx = ground.gradX(x, z), gz = ground.gradZ(x, z);
  out[0] = turned(u, gx, u, w, deep, gx, gz);
  out[1] = turned(w, gz, u, w, deep, gx, gz);
  return out;
}

/** How much of the swell is left over a bed this deep under the still sea: none at the shore, half at 3 m. */
export const swellLeft = (deep) => (deep > 0 ? deep / (deep + 3) : 0);

/** A sea that is only swell and current, over ground, { height, gradX, gradZ }: a water, which steps nothing but its time. */
export function makeSwellSea({ ground, level = 0, w0 = 3.8, wz0 = -2.9 } = {}) {
  for (const need of ["height", "gradX", "gradZ"]) if (typeof ground?.[need] !== "function") throw new TypeError(`the sea needs a ground with ${need}(x, z)`);
  for (const [what, v] of Object.entries({ level, w0, wz0 })) if (!Number.isFinite(v)) throw new TypeError(`the sea's ${what} must be a number, not ${v}`);
  let now = 0;
  const depth = (x, z) => { const deep = level - ground.height(x, z); return deep > 0 ? Math.max(0, deep + swellLeft(deep) * swell(x, z, now, w0, wz0)) : 0; };
  const sea = {
    phase: "water",
    ground, level, w0, wz0,
    /** The time its surface and flow are for. */
    get now() { return now; },
    step(t, dt) { now = t + dt; },
    setOn() {},
    dispose() {},
    surface: (x, z) => ground.height(x, z) + depth(x, z),
    depth,
    isWet: (x, z) => depth(x, z) > dry,
    flow(x, z, out = []) {
      if (depth(x, z) > dry) return drift(x, z, now, sea, out);
      out[0] = out[1] = 0;
      return out;
    },
  };
  return sea;
}
