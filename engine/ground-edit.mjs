// Ground made of loose sand: dig it, pile it, let it slide, and let water carry it off. Every grain is accounted for.
// How sand moves is in sel/terrain.sel. No graphics card, no page and no clock in here, and nothing but adding,
// multiplying, dividing, square roots and comparing, so every browser moves the same grains from the same start.
import { heap, held, slide } from "./gen/terrain.mjs";
import { changeLog } from "./terrain.mjs";

const SLIDES = 1;                // how fast a steep place evens out, in square metres a second
const SLACK = 1.005;             // sand at rest moves only when it is this much too steep, and then until it is not
const SETTLES = 0.5;             // seconds in which water takes up or drops most of what it should
const DRY = 0.001;               // metres of water that carry nothing

/**
 * Ground on cells x cells squares over a square size metres wide about the origin, with a height at the centre of each,
 * x fastest. heights is that many numbers, or any ground to take them from; without it the ground is flat, at 0.
 * Between the centres it is straight along x and along z. Beyond the outer ones it is level.
 */
export function makeEditableGround({ size, cells, heights: from } = {}) {
  if (!(size > 0 && size < Infinity)) throw new RangeError(`the ground's size must be metres above 0, not ${size}`);
  if (!(Number.isInteger(cells) && cells >= 2)) throw new RangeError(`the ground's cells must be a whole number from 2 up, not ${cells}`);
  const N = cells, wide = size / N, area = wide * wide, half = size / 2, at = (i) => (i + 0.5) * wide - half;
  const heights = new Float64Array(N * N);
  if (typeof from?.height === "function") {
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) heights[k] = from.height(at(i), at(j));
  } else if (from) {
    if (from.length !== N * N) throw new RangeError(`${N} x ${N} squares need ${N * N} heights, not ${from.length}`);
    heights.set(from);
  }
  if (!heights.every(Number.isFinite)) throw new RangeError("every height must be a number");

  const changes = changeLog(), sum = () => { let s = 0; for (const h of heights) s += h; return s; };
  const start = sum() * area;
  let load = null, piled = 0, dug = 0, lost = 0;             // load: metres of sand in the water over each square
  let spare = null, u = null, w = null, flux = null;         // for slump and wash, made when first needed
  /** A square shows as far as the next centre, and an outer one all the way out, since the ground goes on level there. */
  const before = (i) => (i <= 0 ? -Infinity : at(i - 1)), after = (i) => (i >= N - 1 ? Infinity : at(i + 1));
  const touched = (i0, j0, i1, j1) => changes.add(before(i0), before(j0), after(i1), after(j1));

  // ---- reading ----
  let i0 = 0, j0 = 0, fx = 0, fz = 0;                        // the four centres around a place, and how far between them
  function find(x, z) {
    const X = Math.min(N - 1, Math.max(0, (x + half) / wide - 0.5)), Z = Math.min(N - 1, Math.max(0, (z + half) / wide - 0.5));
    i0 = Math.min(N - 2, Math.floor(X)); j0 = Math.min(N - 2, Math.floor(Z));
    fx = X - i0; fz = Z - j0;
    return j0 * N + i0;
  }

  // ---- a round place that is dug, piled or flattened ----
  /** Call back with every square in it, inside the ground or not, and its share from the middle, 1, to the rim, 0. */
  function around(x, z, radius, each) {
    for (const [what, v] of [["x", x], ["z", z]]) if (!Number.isFinite(v)) throw new TypeError(`${what} must be a number, not ${v}`);
    if (!(radius > 0 && radius < Infinity)) throw new RangeError(`the radius must be metres above 0, not ${radius}`);
    const r = Math.max(radius, wide);                         // or it could fall between the centres
    const from = (v) => Math.ceil((v - r + half) / wide - 0.5), to = (v) => Math.floor((v + r + half) / wide - 0.5);
    for (let j = from(z); j <= to(z); j++) for (let i = from(x); i <= to(x); i++) {
      const share = heap(Math.hypot(at(i) - x, at(j) - z) / r);
      if (share > 0) each(i, j, share, i >= 0 && j >= 0 && i < N && j < N);
    }
    return [from(x), from(z), to(x), to(z)];
  }

  /** Raise the ground by volume, or lower it if that is below 0. Gives the volume that really came or went. */
  function shift(x, z, radius, volume) {
    if (!Number.isFinite(volume)) throw new TypeError(`the volume must be a number, not ${volume}`);
    let shares = 0, moved = 0;
    const box = around(x, z, radius, (i, j, share) => { shares += share; });
    if (volume === 0) return 0;
    around(x, z, radius, (i, j, share, inside) => {
      if (!inside) return;
      const k = j * N + i, was = heights[k];
      heights[k] = was + volume * share / (shares * area);
      moved += heights[k] - was;
    });
    if (moved !== 0) touched(...box);
    return moved * area;
  }
  const positive = (volume) => { if (!(volume >= 0)) throw new RangeError(`the volume must be cubic metres from 0 up, not ${volume}`); return volume; };

  return {
    size, cells, heights,
    height(x, z) {
      const k = find(x, z);
      return (heights[k] * (1 - fx) + heights[k + 1] * fx) * (1 - fz) + (heights[k + N] * (1 - fx) + heights[k + N + 1] * fx) * fz;
    },
    gradX(x, z) {
      const k = find(x, z);
      return Math.abs(x) > half - wide / 2 ? 0 : ((heights[k + 1] - heights[k]) * (1 - fz) + (heights[k + N + 1] - heights[k + N]) * fz) / wide;
    },
    gradZ(x, z) {
      const k = find(x, z);
      return Math.abs(z) > half - wide / 2 ? 0 : ((heights[k + N] - heights[k]) * (1 - fx) + (heights[k + N + 1] - heights[k + 1]) * fx) / wide;
    },
    get version() { return changes.version; },
    changedSince: changes.since,

    /** Take sand away: a smooth hole. Less than was asked goes where the place reaches past the edge. */
    dig(x, z, radius, volume) { const got = -shift(x, z, radius, -positive(volume)); dug += got; return got; },
    /** Put sand down: a smooth heap. */
    pile(x, z, radius, volume) { const put = shift(x, z, radius, positive(volume)); piled += put; return put; },
    /**
     * Push sand from the high places to the low ones, toward one level, none coming or going. amount is from 0, not at
     * all, to 1, flat in the middle. Gives the volume that was pushed.
     */
    flatten(x, z, radius, amount = 1) {
      if (!(amount >= 0 && amount <= 1)) throw new RangeError(`the amount must be from 0 to 1, not ${amount}`);
      let shares = 0, whole = 0, moved = 0;
      const box = around(x, z, radius, (i, j, share, inside) => { if (inside) { shares += share; whole += share * heights[j * N + i]; } });
      if (!shares) return 0;
      const level = whole / shares;
      around(x, z, radius, (i, j, share, inside) => {
        if (!inside) return;
        const by = amount * share * (level - heights[j * N + i]);
        heights[j * N + i] += by;
        moved += Math.abs(by);
      });
      if (moved > 0) touched(...box);
      return moved * area / 2;
    },

    /**
     * Let sand that is steeper than restingSlope, rise over run, slide for dt seconds. Call it once a step. It slides
     * until no slope is more than 1% too steep, and then lies still. Gives the volume that moved.
     */
    slump(dt, restingSlope) {
      if (!(dt > 0 && dt < Infinity)) throw new RangeError(`dt must be seconds above 0, not ${dt}`);
      if (!(restingSlope > 0)) throw new RangeError(`the resting slope must be above 0, not ${restingSlope}`);
      // Each centre, with a neighbour along x and one along z, makes a corner; the steepest slope of the ground is at one.
      const steepest = () => {
        let most = 0;
        for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
          const h = heights[k], e = i < N - 1 ? heights[k + 1] - h : 0, v = i > 0 ? h - heights[k - 1] : 0, n = j < N - 1 ? heights[k + N] - h : 0, s = j > 0 ? h - heights[k - N] : 0;
          most = Math.max(most, Math.max(e * e, v * v) + Math.max(n * n, s * s));
        }
        return Math.sqrt(most) / wide;
      };
      if (steepest() <= restingSlope * SLACK) return 0;
      spare ??= new Float64Array(N * N);
      // Four corners share each edge, so a sixteenth a time is a quarter in all: no place can overshoot its neighbours.
      const times = Math.max(1, Math.ceil(4 * SLIDES * dt / area)), k4 = SLIDES * dt / area / times / 4;
      let moved = 0, a = N, b = N, c = -1, d = -1;
      for (let go = 0; go < times; go++) {
        spare.fill(0);
        let any = false;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
          const k = j * N + i, h = heights[k];
          for (let p = -1; p <= 1; p += 2) for (let q = -1; q <= 1; q += 2) {
            const kx = i + p >= 0 && i + p < N ? k + p : k, kz = j + q >= 0 && j + q < N ? k + q * N : k;
            const ex = heights[kx] - h, ez = heights[kz] - h, r = restingSlope * wide;
            if (ex * ex + ez * ez <= r * r) continue;
            const share = k4 * slide(ex, ez, r), sx = share * ex, sz = share * ez;
            spare[kx] -= sx; spare[kz] -= sz; spare[k] += sx + sz;
            any = true;
          }
        }
        if (!any) break;
        for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) if (spare[k] !== 0) {
          heights[k] += spare[k];
          moved += Math.abs(spare[k]);
          a = Math.min(a, i); b = Math.min(b, j); c = Math.max(c, i); d = Math.max(d, j);
        }
      }
      if (c >= 0) touched(a, b, c, d);
      return moved * area / 2;
    },

    /**
     * Let water move sand for dt seconds: { depth(x, z), flow(x, z, out) }. Fast shallow water takes it up, it goes with
     * the flow, and it drops where the water slows. strength, 1 unless given, scales how much is taken up. Call it once
     * a step, before the water steps. Gives the volume taken up.
     */
    wash(dt, water, strength = 1) {
      if (!(dt > 0 && dt < Infinity)) throw new RangeError(`dt must be seconds above 0, not ${dt}`);
      if (!(strength >= 0 && strength < Infinity)) throw new RangeError(`the strength must be a number from 0 up, not ${strength}`);
      load ??= new Float64Array(N * N); u ??= new Float64Array(N * N); w ??= new Float64Array(N * N); flux ??= new Float64Array(N * N);
      const share = dt / (SETTLES + dt), way = [0, 0];
      let taken = 0, quickest = 0, a = N, b = N, c = -1, d = -1;
      for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
        const x = at(i), z = at(j), deep = water.depth(x, z);
        let by = 0;
        if (deep > DRY) {
          water.flow(x, z, way);
          const speed = Math.sqrt(way[0] * way[0] + way[1] * way[1]);
          if (!(speed < Infinity)) throw new RangeError(`the water at ${x}, ${z} flows at ${way}, which is no speed`);
          u[k] = way[0]; w[k] = way[1];
          quickest = Math.max(quickest, speed);
          by = (Math.min(0.25 * deep, strength * held(speed, deep)) - load[k]) * share;
        } else if (Number.isNaN(deep)) {
          throw new RangeError(`the water at ${x}, ${z} has no depth`);
        } else {
          u[k] = w[k] = 0;
          by = -load[k];                                      // the water has gone, and what it held lies here
        }
        if (by === 0) continue;
        const was = heights[k];
        heights[k] = was - by;
        const real = was - heights[k];                       // as much as the height could show, so that none is lost to rounding
        load[k] = Math.max(0, load[k] + real);
        if (real > 0) taken += real;
        if (real !== 0) { a = Math.min(a, i); b = Math.min(b, j); c = Math.max(c, i); d = Math.max(d, j); }
      }
      if (c >= 0) touched(a, b, c, d);
      if (quickest === 0) return taken * area;

      // Carried with the flow, from each square to the next one downstream. Nothing goes onto dry ground, and what goes
      // over the edge is lost.
      const times = Math.ceil(3 * quickest * dt / wide), hop = dt / times / wide;
      for (let go = 0; go < times; go++) {
        flux.fill(0);
        for (const [speed, step, along] of [[u, 1, (k) => k % N], [w, N, (k) => Math.floor(k / N)]]) {
          for (let k = 0; k < N * N; k++) {
            const v = speed[k], n = along(k);
            if (n < N - 1) {
              const wet = (u[k] !== 0 || w[k] !== 0) && (u[k + step] !== 0 || w[k + step] !== 0);
              const face = wet ? (v + speed[k + step]) / 2 : 0, goes = hop * (face > 0 ? face * load[k] : face * load[k + step]);
              flux[k] -= goes; flux[k + step] += goes;
            } else if (v > 0) { const goes = hop * v * load[k]; flux[k] -= goes; lost += goes; }
            if (n === 0 && v < 0) { const goes = -hop * v * load[k]; flux[k] -= goes; lost += goes; }
          }
        }
        for (let k = 0; k < N * N; k++) load[k] += flux[k];
      }
      return taken * area;
    },

    /**
     * Cubic metres of sand, counted from height 0: start + piled - dug - carried - lost is now. carried is in the water
     * at this moment, and lost went over the edge with it.
     */
    ledger() {
      let carried = 0;
      if (load) for (const s of load) carried += s;
      return { start, piled, dug, carried: carried * area, lost: lost * area, now: sum() * area };
    },
  };
}
