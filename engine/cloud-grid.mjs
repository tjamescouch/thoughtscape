// Four layers of vapour and cloud water on a grid, carried by the shared wind and fed by the lift of the hills. No page
// and no card in here; clouds.mjs draws it. The sums are in sel/air.sel.
import { condense, fed, flux, supply, thinned } from "./gen/air.mjs";

/** The heights of the layers, in metres. They, the grid and its size are hair trigger's. */
export const LAYERS = [305, 390, 475, 560];
/** The grid is CELLS x CELLS over SPAN metres, and what leaves it on one side comes in at the other. */
export const CELLS = 128, SPAN = 9600;
const N = CELLS, ALL = N * N, CELL = SPAN / N, L = LAYERS.length;
/** The grid takes a step of its own every two seconds. */
export const STEP = 2;
const EVERY = STEP, COARSE = N / 2;                          // the wind is asked for at every second cell
/** How much of the air that rises 60 m over the ground gets up to each layer. */
const REACH = [1, 0.7, 0.45, 0.25];
/** Within this of the edge the wind turns into the grid's mean, or the two sides would not meet. */
const SEAM = 1200;
/** The most of a cell that may cross a side at once; flux() keeps water from going below 0 up to there. */
const MOST = 0.25;

const wrap = (x) => x - SPAN * Math.floor(x / SPAN);

/** Smooth noise from 0 to 1 that repeats over the grid. */
function noise(random) {
  const out = new Float64Array(ALL);
  let size = 0.5, sum = 0;
  for (let waves = 6; waves <= 48; waves *= 2, size *= 0.5) {
    const at = Float64Array.from({ length: waves * waves }, random.next);
    sum += size;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = i / N * waves, z = j / N * waves, a = Math.floor(x), b = Math.floor(z), a2 = (a + 1) % waves, b2 = (b + 1) % waves;
      const u = (x - a) ** 2 * (3 - 2 * (x - a)), v = (z - b) ** 2 * (3 - 2 * (z - b));
      out[j * N + i] += size * ((at[b * waves + a] * (1 - u) + at[b * waves + a2] * u) * (1 - v) + (at[b2 * waves + a] * (1 - u) + at[b2 * waves + a2] * u) * v);
    }
  }
  return out.map((v) => v / sum);
}

/** A value between the cells, x and z in metres. */
export function sample(field, x, z, from = 0) {
  const a = wrap(x + SPAN / 2) / CELL - 0.5, b = wrap(z + SPAN / 2) / CELL - 0.5, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j;
  const i0 = (i + N) % N, i1 = (i + 1) % N, j0 = from + (j + N) % N * N, j1 = from + (j + 1) % N * N;
  return (field[j0 + i0] * (1 - u) + field[j0 + i1] * u) * (1 - v) + (field[j1 + i0] * (1 - u) + field[j1 + i1] * u) * v;
}

/**
 * wind(x, y, z, t, out) carries it. cover, from 0 to 1, is how much of the sky has cloud. grow: false leaves only the
 * carrying. Its state is worked out one step ahead, a little in every step, so no step is much longer than another.
 */
export function makeCloudGrid({ wind, ground, random, cover = 0.5, grow = true }) {
  const pattern = random.stream("cloud pattern"), damp = [noise(pattern), noise(pattern)];
  // Layer after layer in one array each. water has what is drawn, before and after; next is being worked out.
  const make = () => ({ water: new Float64Array(ALL * L), drift: [0, 0] });
  let before = make(), after = make(), next = make();
  const vapour = new Float64Array(ALL * L), spare = new Float64Array(N + 1);
  const coarse = COARSE * COARSE, us = new Float64Array(coarse * L), vs = new Float64Array(coarse * L), ups = new Float64Array(coarse * L);
  const mean = Array.from({ length: L }, () => [0, 0]), w = [0, 0, 0];
  const other = [0, 0];                                      // the second pattern goes its own way, so shapes change
  let done = 0, wait = 0;                                    // tasks done of the state being made, and seconds into this one

  const middle = (c) => (c + 0.5) * 2 * CELL - SPAN / 2;
  function ask(row, t) {
    const z = middle(row);
    for (let c = 0; c < COARSE; c++) {
      const x = middle(c), low = Math.max(ground.height(x, z), 0) + 60, lift = wind(x, low, z, t, w)[1];
      for (let k = 0; k < L; k++) {
        const at = k * coarse + row * COARSE + c;
        wind(x, LAYERS[k], z, t, w);
        us[at] = w[0]; vs[at] = w[2]; ups[at] = w[1] + REACH[k] * lift;
      }
    }
  }
  function meet() {                                          // the mean of each layer, and the two sides made to meet
    for (let k = 0; k < L; k++) {
      let u = 0, v = 0;
      for (let i = k * coarse; i < (k + 1) * coarse; i++) { u += us[i]; v += vs[i]; }
      u /= coarse; v /= coarse;
      mean[k][0] = u; mean[k][1] = v;
      for (let j = 0; j < COARSE; j++) for (let i = 0; i < COARSE; i++) {
        const in_ = Math.min(1, (SPAN / 2 - Math.max(Math.abs(middle(i)), Math.abs(middle(j)))) / SEAM), at = k * coarse + j * COARSE + i;
        us[at] = u + in_ * (us[at] - u); vs[at] = v + in_ * (vs[at] - v);
      }
    }
  }
  /** The wind between four places it was asked at. i and j are in cells, whole at the low side of a cell. */
  function between(field, k, i, j) {
    const a = i / 2 - 0.5, b = j / 2 - 0.5, i0 = Math.floor(a), j0 = Math.floor(b), u = a - i0, v = b - j0, from = k * coarse;
    const r0 = from + (j0 + COARSE) % COARSE * COARSE, r1 = from + (j0 + 1) % COARSE * COARSE, c0 = (i0 + COARSE) % COARSE, c1 = (i0 + 1) % COARSE;
    return (field[r0 + c0] * (1 - u) + field[r0 + c1] * u) * (1 - v) + (field[r1 + c0] * (1 - u) + field[r1 + c1] * u) * v;
  }
  /** Carry one layer along x or z. What crosses a side leaves one cell and enters the next, so nothing is lost. */
  function carry(field, k, alongX) {
    const speed = alongX ? us : vs, step = alongX ? 1 : N, line = alongX ? N : 1, part = EVERY / CELL;
    for (let j = 0; j < N; j++) {
      const from = k * ALL + j * line, cross = crossing[alongX ? 0 : 1], at = (i) => from + (i + N) % N * step;
      let most = 0;
      for (let i = 0; i < N; i++) { cross[i] = part * (alongX ? between(speed, k, i, j + 0.5) : between(speed, k, j + 0.5, i)); most = Math.max(most, Math.abs(cross[i])); }
      const times = Math.max(1, Math.ceil(most / MOST));
      for (let n = 0; n < times; n++) {
        for (let i = 0; i < N; i++) {
          const p = cross[i] / times;                        // the side between cell i - 1 and cell i
          spare[i] = p >= 0 ? flux(field[at(i - 2)], field[at(i - 1)], field[at(i)], p) : -flux(field[at(i + 1)], field[at(i)], field[at(i - 1)], -p);
        }
        spare[N] = spare[0];
        for (let i = 0; i < N; i++) field[from + i * step] = Math.max(0, field[from + i * step] + spare[i] - spare[i + 1]);   // 0 only against rounding
      }
    }
  }
  const crossing = [new Float64Array(N), new Float64Array(N)];
  const wanted = (k, x, z, d) => supply(0.5 + 2.1 * (0.5 * (sample(damp[0], x - d[0], z - d[1]) + sample(damp[1], x - other[0], z - other[1])) - 0.5) + (cover - 0.5) - 0.08 * k);
  function change(k) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const at = k * ALL + j * N + i, lift = between(ups, k, i + 0.5, j + 0.5), want = wanted(k, (i + 0.5) * CELL - SPAN / 2, (j + 0.5) * CELL - SPAN / 2, next.drift);
      const made = condense(vapour[at], next.water[at], lift, EVERY), water = Math.max(0, next.water[at] + made);
      vapour[at] += fed(vapour[at], want, EVERY) - made;
      next.water[at] = water - thinned(water, EVERY);
    }
  }

  const TASKS = COARSE + 1 + 3 * L;
  function task(n, t) {
    if (n < COARSE) return ask(n, t);
    if (n === COARSE) {
      meet();
      next.water.set(after.water);
      next.drift = [0, 1].map((k) => after.drift[k] + EVERY * mean[0][k]);
      other[0] = wrap(other[0] + EVERY * (0.86 * mean[0][0] + 0.1 * mean[0][1]));
      other[1] = wrap(other[1] + EVERY * (0.86 * mean[0][1] - 0.1 * mean[0][0]));
      return;
    }
    const k = Math.floor((n - COARSE - 1) / 3), what = (n - COARSE - 1) % 3;
    if (what === 2) { if (grow) change(k); return; }
    for (const field of [vapour, next.water]) carry(field, k, what === 0);
  }
  function turn() {
    [before, after, next] = [after, next, before];
    if (before.drift.some((d) => Math.abs(d) > SPAN)) for (let k = 0; k < 2; k++) {   // it never grows large
      const back = SPAN * Math.trunc(before.drift[k] / SPAN);
      before.drift[k] -= back; after.drift[k] -= back;
    }
    done = 0;
    grid.version++;
  }

  const grid = {
    /** Water in each layer, one after the other, x fastest, in the state before now and the one after. */
    get before() { return before.water; },
    get after() { return after.water; },
    /** How far, from 0 to 1, now is from before to after. */
    get blend() { return wait / EVERY; },
    /** How far the air has carried the clouds as a whole, before and after, in metres: for detail finer than a cell. */
    get drift() { return [before.drift, after.drift]; },
    /** Counts the states. */
    version: 0,
    vapour,
    step(t, dt) {
      const due = Math.min(TASKS, Math.ceil(TASKS * (wait + dt) / EVERY - 1e-6));
      const middleOfNext = t - wait + 1.5 * EVERY;           // the state being made is one of its steps ahead
      while (done < due) task(done++, middleOfNext);
      wait += dt;
      if (wait < EVERY - 1e-6) return;
      wait = Math.max(0, wait - EVERY);
      turn();
    },
    /** Water in a layer at a place, now. */
    water: (k, x, z) => { const b = wait / EVERY; return sample(before.water, x, z, k * ALL) * (1 - b) + sample(after.water, x, z, k * ALL) * b; },
  };

  // Start in the balance the sums come to: vapour fed as fast as it turns to cloud, cloud thinning as fast as it is made.
  for (let row = 0; row < COARSE; row++) ask(row, 0);
  meet();
  for (let k = 0; k < L; k++) for (let i = 0; i < ALL; i++) {
    const want = wanted(k, (i % N + 0.5) * CELL - SPAN / 2, (Math.floor(i / N) + 0.5) * CELL - SPAN / 2, [0, 0]);
    vapour[k * ALL + i] = Math.min(want, 0.4 * want + 0.6);
    after.water[k * ALL + i] = Math.max(0, 1.2 * (want - 1));
  }
  before.water.set(after.water);
  for (let n = 0; n < TASKS; n++) task(n, 0.5 * EVERY);
  turn();
  return grid;
}
