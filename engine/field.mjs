// The browser's copy of sel/field.sel. Do not edit on its own: change the sel, then match it here.
// Every function names the sel line it came from; check.mjs compares the two, gradients included.
const { exp, sin, cos, sqrt, max } = Math;

/** sel: hill(x, z, seed, warp) = 60 * exp(-(((x - 40) + warp * 9 * sin(0.9 * seed + 0.045 * z))^2 + ((z - 30) + warp * 9 * cos(1.3 * seed + 0.051 * x))^2) / 1800) */
export const hill = (x, z, seed, warp) =>
  60 * exp(-(((x - 40) + warp * 9 * sin(0.9 * seed + 0.045 * z)) ** 2 + ((z - 30) + warp * 9 * cos(1.3 * seed + 0.051 * x)) ** 2) / 1800);

/** sel: ground(x, z) = hill(x, z, 2.7, 1.0) */
export const ground = (x, z) => hill(x, z, 2.7, 1.0);

const A = (x, z) => (x - 40) + 9 * sin(0.9 * 2.7 + 0.045 * z);
const B = (x, z) => (z - 30) + 9 * cos(1.3 * 2.7 + 0.051 * x);
/** sel: ground_gx(x, z) = '[x] ground(x, z)  -- sel differentiates it; here it is written out */
export const ground_gx = (x, z) =>
  -ground(x, z) * (A(x, z) + B(x, z) * (-9 * 0.051 * sin(1.3 * 2.7 + 0.051 * x))) / 900;
/** sel: ground_gz(x, z) = '[z] ground(x, z) */
export const ground_gz = (x, z) =>
  -ground(x, z) * (A(x, z) * (9 * 0.045 * cos(0.9 * 2.7 + 0.045 * z)) + B(x, z)) / 900;

/** sel: u0(t) = 7.5 + 2.5 * sin(0.11 * t) */
export const u0 = (t) => 7.5 + 2.5 * sin(0.11 * t);
/** sel: v0(t) = 2.2 * sin(0.067 * t) */
export const v0 = (t) => 2.2 * sin(0.067 * t);
/** sel: lift(x, y, z) = exp(-max(0.0, y - ground(x, z)) / 45) */
export const lift = (x, y, z) => exp(-max(0, y - ground(x, z)) / 45);
/** sel: swirl(x, y, z, t) = 1.3 * sin(0.052 * z + 0.071 * y + 0.21 * t) * cos(0.039 * x) + 0.6 * cos(0.031 * z - 0.11 * y + 0.13 * t) */
export const swirl = (x, y, z, t) =>
  1.3 * sin(0.052 * z + 0.071 * y + 0.21 * t) * cos(0.039 * x) + 0.6 * cos(0.031 * z - 0.11 * y + 0.13 * t);

/** sel: wx(x, y, z, t) = u0(t) * (0.62 + 0.0042 * y) + swirl(x, y, z, t) */
export const wx = (x, y, z, t) => u0(t) * (0.62 + 0.0042 * y) + swirl(x, y, z, t);
/** sel: wz(x, y, z, t) = v0(t) * (0.70 + 0.0038 * y) + 0.7 * swirl(z, y, x, t) */
export const wz = (x, y, z, t) => v0(t) * (0.70 + 0.0038 * y) + 0.7 * swirl(z, y, x, t);
/** sel: wy(x, y, z, t) = lift(x, y, z) * (wx(x, y, z, t) * ground_gx(x, z) + wz(x, y, z, t) * ground_gz(x, z)) + 0.9 * lift(x, y, z) * ground(x, z) / 60 */
export const wy = (x, y, z, t) =>
  lift(x, y, z) * (wx(x, y, z, t) * ground_gx(x, z) + wz(x, y, z, t) * ground_gz(x, z)) + 0.9 * lift(x, y, z) * ground(x, z) / 60;
/** sel: wmag(x, y, z, t) = sqrt(wx(x, y, z, t)^2 + wy(x, y, z, t)^2 + wz(x, y, z, t)^2) */
export const wmag = (x, y, z, t) => sqrt(wx(x, y, z, t) ** 2 + wy(x, y, z, t) ** 2 + wz(x, y, z, t) ** 2);
/** The wind as a vector, for code that needs all three at once. Not a sel line: the three above, together. */
export const windVec = (x, y, z, t) => [wx(x, y, z, t), wy(x, y, z, t), wz(x, y, z, t)];

/** sel: cloud_pattern(x, y, z) = 0.5 + 0.5 * sin(0.047 * x + 0.021 * y) * cos(0.039 * z - 0.017 * y) * sin(0.023 * x + 0.031 * z) */
export const cloud_pattern = (x, y, z) =>
  0.5 + 0.5 * sin(0.047 * x + 0.021 * y) * cos(0.039 * z - 0.017 * y) * sin(0.023 * x + 0.031 * z);
/** sel: drift_x(t) = 7.5 * t + 2.5 / 0.11 * (1 - cos(0.11 * t)) */
export const drift_x = (t) => 7.5 * t + 2.5 / 0.11 * (1 - cos(0.11 * t));
/** sel: drift_z(t) = 2.2 / 0.067 * (1 - cos(0.067 * t)) */
export const drift_z = (t) => 2.2 / 0.067 * (1 - cos(0.067 * t));
/** sel: cloud_base = 104 */
export const CLOUD_BASE = 104;
/** sel: cloud(x, y, z, t) = max(0.0, (cloud_pattern(x - drift_x(t), y, z - drift_z(t)) - 0.52) * exp(-((y - cloud_base) / 34)^2) + 0.30 * (ground(x, z) / 60) * exp(-((y - cloud_base) / 46)^2)) */
export const cloud = (x, y, z, t) =>
  max(0, (cloud_pattern(x - drift_x(t), y, z - drift_z(t)) - 0.52) * exp(-(((y - CLOUD_BASE) / 34) ** 2))
       + 0.30 * (ground(x, z) / 60) * exp(-(((y - CLOUD_BASE) / 46) ** 2)));
