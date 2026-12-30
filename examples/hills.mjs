// A small ground and a small wind that keep to the world contract, for the examples and the tests of parts that need
// some ground and wind and not the island's. Both can be recipes for a worker: { module, make, options }.
import { makeRandom } from "../engine/random.mjs";

/**
 * Bare hills, the same for the same seed: `count` smooth ones over a square `size` metres wide, on a level plain, less
 * the craters, [{ x, z, radius, depth }]. hills lists them as { x, z, height, width }.
 */
export function makeHills({ seed = 1, count = 14, size = 1400, tallest = 95, craters = [] } = {}) {
  const random = makeRandom(seed, "hills"), half = size / 2;
  const hills = Array.from({ length: count }, () => ({ x: random.range(-half, half), z: random.range(-half, half), height: random.range(0.2, 1) * tallest, width: random.range(70, 210) }));
  const bumps = [...hills, ...craters.map(({ x, z, radius, depth }) => ({ x, z, height: -depth, width: 0.75 * radius }))];
  const sum = (term) => (x, z) => {
    let all = 0;
    for (const b of bumps) {
      const dx = x - b.x, dz = z - b.z, ww = b.width * b.width;
      all += term(dx, dz, ww, b.height * Math.exp(-(dx * dx + dz * dz) / ww));
    }
    return all;
  };
  return {
    hills: bumps, version: craters.length,
    height: sum((dx, dz, ww, e) => e),
    gradX: sum((dx, dz, ww, e) => -2 * dx / ww * e),
    gradZ: sum((dx, dz, ww, e) => -2 * dz / ww * e),
  };
}

/**
 * A wind of w0 along x and wz0 along z, in m/s, high up. It is slower near the ground, comes in gusts, and goes up the
 * side of a hill that faces it and down the other. Give it a ground, and it gives { wind }.
 */
export function makeBreeze({ ground, w0 = 7, wz0 = 3, gusts = 0.2 } = {}) {
  return {
    wind(x, y, z, t, out = []) {
      const h = Math.max(0, y - ground.height(x, z)), much = (h + 2) / (h + 14) * (1 + gusts * Math.sin(0.9 * t - 0.01 * x + 0.013 * z));
      out[0] = w0 * much;
      out[2] = wz0 * much;
      out[1] = (out[0] * ground.gradX(x, z) + out[2] * ground.gradZ(x, z)) * Math.exp(-h / 90);
      return out;
    },
  };
}
