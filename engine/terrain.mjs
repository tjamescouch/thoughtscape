// A seeded island that can be cratered, a step that a slope may refuse, and the sea bed the water reads.
// The heights and slopes are sel/terrain.sel's. No graphics card and no page in here.
import { crater, crater_gx, crater_gz, height, height_gx, height_gz } from "./gen/terrain.mjs";

const number = (what, v) => { if (!Number.isFinite(v)) throw new TypeError(`${what} must be a number, not ${v}`); return v; };
const above0 = (what, v) => { if (!(number(what, v) > 0)) throw new RangeError(`${what} must be above 0, not ${v}`); return v; };

/**
 * What changed, and when. Every ground here has one, so that whoever copies the ground need only copy what is new.
 * since(version) gives [x0, z0, x1, z1], a square around all that changed after that version, or null for nothing.
 */
export function changeLog(keep = 32) {
  const log = [];
  let version = 0;
  return {
    get version() { return version; },
    add(x0, z0, x1, z1) {
      log.push([x0, z0, x1, z1]);
      if (log.length > keep) log.shift();
      version++;
    },
    since(seen) {
      if (seen >= version) return null;
      if (!(version - seen <= log.length)) return [-Infinity, -Infinity, Infinity, Infinity];    // too long ago to say
      return log.slice(seen - version).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
    },
  };
}

/**
 * Hair trigger's island. c0 scales the hills, c1 the ripples, and c2 shifts things along z, in metres. craters is a
 * list of { x, z, radius, depth }, all in metres. Everything given is plain numbers, so a recipe can hold it.
 */
export function makeIsland({ seed = 1, c0 = 1, c1 = 1, c2 = 0, craters = [] } = {}) {
  for (const [what, v] of Object.entries({ seed, c0, c1, c2 })) number(`an island's ${what}`, v);
  const holes = new Map(), changes = changeLog();
  let last = 0;

  /** The island's own value, less what each crater within reach takes off. */
  const less = (whole, part) => (x, z) => {
    let v = whole(x, z, seed, c0, c1, c2);
    for (const h of holes.values()) {
      const ox = x - h.x, oz = z - h.z;
      if (ox * ox + oz * oz < 4 * h.radius * h.radius) v -= part(ox, oz, h.radius, h.depth);
    }
    return v;
  };
  const changed = ({ x, z, radius }) => changes.add(x - 2 * radius, z - 2 * radius, x + 2 * radius, z + 2 * radius);

  const island = {
    /** Metres a side of the square worth drawing, about the origin. Beyond it is sea bed. */
    size: 3400,
    height: less(height, crater),
    gradX: less(height_gx, crater_gx),
    gradZ: less(height_gz, crater_gz),
    get version() { return changes.version; },
    changedSince: changes.since,

    /** A bowl that reaches two radii out, where it meets the ground with no step in height or slope. Gives its id. */
    addCrater(x, z, radius, depth) {
      const hole = { x: number("a crater's x", x), z: number("a crater's z", z), radius: above0("a crater's radius", radius), depth: above0("a crater's depth", depth) };
      holes.set(++last, hole);
      changed(hole);
      return last;
    },
    /** Put the ground back as if the crater had never been. Says whether there was one of that id. */
    removeCrater(id) {
      const hole = holes.get(id);
      if (!hole) return false;
      holes.delete(id);
      changed(hole);
      return true;
    },
    /** The craters there are now, oldest first: [{ id, x, z, radius, depth }]. */
    craters: () => [...holes].map(([id, hole]) => ({ id, ...hole })),
  };
  for (const c of craters) island.addCrater(c.x, c.z, c.radius, c.depth);
  return island;
}

const UPHILL = 0.92, MOST_UPHILL = 0.85, ALONG = 0.55;       // hair trigger's

/**
 * Take a step of (dx, dz) metres from (x, z), if no part of it climbs more steeply than maxSlope, rise over run. A step
 * that does is turned along the slope, as far uphill as is allowed, else level and shorter, else refused: [0, 0].
 * Going down is never refused. What a walker or a tank can climb is the game's to say.
 */
export function slopeStep(x, z, dx, dz, maxSlope, ground, out = []) {
  const far = Math.hypot(dx, dz);
  out[0] = out[1] = 0;
  if (!(far > 0) || !(maxSlope >= 0)) return out;
  const start = ground.height(x, z), parts = Math.min(64, Math.max(4, Math.ceil(far * 2)));   // looked at every half metre

  const take = (ux, uz, length) => {
    for (let i = 1, before = start; i <= parts; i++) {
      const at = length * i / parts, h = ground.height(x + ux * at, z + uz * at);
      if (!(h - before <= maxSlope * length / parts + 1e-12)) return false;
      before = h;
    }
    out[0] = ux * length;
    out[1] = uz * length;
    return true;
  };

  const ux = dx / far, uz = dz / far;
  if (take(ux, uz, far)) { out[0] = dx; out[1] = dz; return out; }

  // uphill as it is here, or as it will be where the step ends if that is steeper
  const ax = ground.gradX(x + dx, z + dz), az = ground.gradZ(x + dx, z + dz), hx = ground.gradX(x, z), hz = ground.gradZ(x, z);
  const gx = Math.abs(ax) > Math.abs(hx) ? 0.4 * hx + 0.6 * ax : hx, gz = Math.abs(az) > Math.abs(hz) ? 0.4 * hz + 0.6 * az : hz;
  const steep = Math.hypot(gx, gz);
  if (!(steep > 1e-4)) return out;
  const nx = gx / steep, nz = gz / steep, side = ux * -nz + uz * nx >= 0 ? 1 : -1, tx = -nz * side, tz = nx * side;
  const up = Math.min(MOST_UPHILL, maxSlope * UPHILL / steep), level = Math.sqrt(1 - up * up);
  if (take(tx * level + nx * up, tz * level + nz * up, far) || take(tx, tz, far * ALONG) || take(-tx, -tz, far * ALONG)) return out;
  return out;
}

/** The heights at the centres of cells x cells squares, x fastest, over a square size metres wide about the origin. */
export function seaBed(ground, { size, cells }) {
  above0("a sea bed's size", size);
  if (!(Number.isInteger(cells) && cells > 0)) throw new RangeError(`a sea bed's cells must be a whole number above 0, not ${cells}`);
  const heights = new Float32Array(cells * cells), wide = size / cells, at = (i) => (i + 0.5) * wide - size / 2;
  let version = NaN;

  const bed = {
    size, cells, heights,
    get version() { return version; },
    /** Sample again whatever changed since the last time. Says whether anything had. */
    refresh() {
      if (ground.version === version) return false;
      const all = [-Infinity, -Infinity, Infinity, Infinity], [x0, z0, x1, z1] = (Number.isNaN(version) ? null : ground.changedSince?.(version)) ?? all;
      const first = (v) => Math.max(0, Math.ceil((v + size / 2) / wide - 0.5)), end = (v) => Math.min(cells - 1, Math.floor((v + size / 2) / wide - 0.5));
      for (let j = first(z0); j <= end(z1); j++) for (let i = first(x0); i <= end(x1); i++) heights[j * cells + i] = ground.height(at(i), at(j));
      version = ground.version;
      return true;
    },
  };
  bed.refresh();
  return bed;
}
