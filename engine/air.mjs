// The one wind of a world. Everything that shows or feels wind asks the same wind(x, y, z, t, out). It runs in Node.
// The sums are in sel/air.sel.
import * as air from "./gen/air.mjs";
import { makeRandom } from "./random.mjs";

/** Hair trigger's present wind, unchanged, for whoever must land where it lands. y is height above the sea. */
export function plainWind(x, y, z, w0, wz0, swirl, out = []) {
  out[0] = air.plain_x(x, y, z, w0, wz0, swirl);
  out[1] = air.plain_y(x, y, z, w0, wz0, swirl);
  out[2] = air.plain_z(x, y, z, w0, wz0, swirl);
  return out;
}

/** The unit vector towards the sun at an hour from 0 to 24: up at 6, highest at 12, down at 18. */
export function sunAt(hour, out = []) {
  out[0] = air.sun_x(hour); out[1] = air.sun_y(hour); out[2] = air.sun_z(hour);
  return out;
}

/** The hour at each moment of a world. dayLength is how many seconds a day takes; Infinity holds the sun still. */
export function makeDay({ hour = 10, dayLength = Infinity } = {}) {
  if (!(hour >= 0 && hour <= 24)) throw new RangeError(`an hour is from 0 to 24, not ${hour}`);
  if (!(dayLength > 0)) throw new RangeError(`a day takes more than 0 seconds, not ${dayLength}`);
  let from = 0;
  return {
    hourAt: (t) => { const h = (hour + 24 * (t - from) / dayLength) % 24; return h < 0 ? h + 24 : h; },
    /** Make it this hour at the time t, and let the day go on from there. */
    set(now, t) {
      if (!(now >= 0 && now <= 24)) throw new RangeError(`an hour is from 0 to 24, not ${now}`);
      hour = now; from = t;
    },
  };
}

/**
 * A world part. w0 and wz0 are the prevailing wind along x and z, and swirl the strength of the eddies, in m/s. The
 * same options give the same wind anywhere, so a worker can rebuild it from them and its own copy of the ground.
 * hour and dayLength say where the sun is that warms the slopes: give a sky the same.
 */
export function makeAir({ seed = 1, ground, w0 = 3.8, wz0 = -2.9, swirl = 2.8, hour, dayLength } = {}) {
  for (const need of ["height", "gradX", "gradZ"]) if (typeof ground?.[need] !== "function") throw new TypeError(`the wind needs a ground with ${need}(x, z)`);
  const random = makeRandom(seed, "wind"), p = random.range(0, 2 * Math.PI), q = random.range(0, 2 * Math.PI);
  const day = makeDay({ hour, dayLength }), s = [0, 0, 0];
  let now = 0, sunTime = NaN;

  function wind(x, y, z, t, out = []) {
    if (t !== sunTime) { sunAt(day.hourAt(t), s); sunTime = t; }
    const g = ground.height(x, z), h = Math.max(0, y - Math.max(g, 0)), wet = air.shore(g, 0);
    const u = air.wind_x(x, z, h, t, w0, wz0, swirl, p, q), v = air.wind_z(x, z, h, t, w0, wz0, swirl, p, q);
    out[0] = u;
    out[1] = air.wind_y(x, z, h, t, u, v, ground.gradX(x, z) * wet, ground.gradZ(x, z) * wet, swirl, p, q, s[0], s[1], s[2]);
    out[2] = v;
    return out;
  }
  const one = [0, 0, 0];
  return {
    phase: "air",
    /** [east, up, south] in m/s, at any place and time. Below the ground it is the wind at the ground. */
    wind,
    /** The upward part alone. */
    rise: (x, y, z, t) => wind(x, y, z, t, one)[1],
    /** Make it this hour at the time t. A world gives its own t, so there setHour(hour) is right even while this is off. */
    setHour(h, t = now) { day.set(h, t); sunTime = NaN; },
    step(t, dt) { now = t + dt; },
    setOn() {},
    dispose() {},
  };
}
