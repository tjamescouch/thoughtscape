// Shallow water that floods, drains and pushes against ground that can change under it. The maths is sel/water.sel's,
// written out here in one pass over the squares so that it keeps up with real time; engine/test/water-flow.test.mjs
// holds the two together. No graphics card, no page and no clock in here, and nothing but adding, multiplying,
// dividing, square roots and comparing, so every browser moves the same water from the same start.
import { dent, drag as bed_drag, dry, film, g, heap, sharp, wind_push } from "./gen/water.mjs";

const REACH = 0.25;              // how much of a square the fastest wave may cross in one short step; more could overdraw a square
const GUST = 8;                  // the wind is read once for this many squares a side
const EVERYWHERE = [[-Infinity, -Infinity, Infinity, Infinity]];
export const EDGES = ["-x", "+x", "-z", "+z"];

const number = (what, v) => { if (!Number.isFinite(v)) throw new TypeError(`${what} must be a number, not ${v}`); return v; };
const above0 = (what, v) => { if (!(number(what, v) > 0)) throw new RangeError(`${what} must be above 0, not ${v}`); return v; };

/** The gentlest of a square's slopes, from its differences to the two beside it. Halved: it is wanted half a square out. */
function half(dm, dp) {
  if (dm * dp <= 0) return 0;
  const a = dm < 0 ? -dm : dm, b = dp < 0 ? -dp : dp, c = sharp * (a < b ? a : b), d = 0.5 * (a + b), s = 0.5 * (c < d ? c : d);
  return dm < 0 ? -s : s;
}

/**
 * Water on cells x cells squares over a square size metres wide about the origin, still and up to level at first, over
 * ground, { height(x, z), version }. The ground may change at any time: the water keeps its volume and its surface
 * moves. A ground with no version is read again every step. Every edge is a wall until setEdgeLevel opens it to a sea.
 * wind(x, y, z, t, out), if given, pushes the surface. drag is how rough the bed is.
 */
export function makeFlow({ size, cells, ground, level = 0, wind, drag = bed_drag } = {}) {
  above0("the water's size", size);
  if (!(Number.isInteger(cells) && cells >= 2)) throw new RangeError(`the water's cells must be a whole number from 2 up, not ${cells}`);
  if (typeof ground?.height !== "function") throw new TypeError("the water needs a ground with height(x, z)");
  number("the water's level", level);
  if (!(number("the drag", drag) >= 0)) throw new RangeError(`the drag must be from 0 up, not ${drag}`);

  // Two squares more on every side stand for what is beyond the edge.
  const N = cells, P = N + 4, ALL = P * P, wide = size / N, area = wide * wide, middle = size / 2;
  const at = (i) => (i + 0.5) * wide - middle, square = (i, j) => (j + 2) * P + i + 2;
  const array = () => new Float64Array(ALL);
  const bed = array(), h = array(), qx = array(), qz = array();               // the state: metres, and m^2/s
  const e = array(), u = array(), w = array();                                // surface and speeds, worked out from it
  const h0 = array(), qx0 = array(), qz0 = array(), dh = array(), dx = array(), dz = array();
  let out = null, share = null;                                               // for squares that would be overdrawn
  const edge = { "-x": null, "+x": null, "-z": null, "+z": null };            // the sea level beyond, or null for a wall
  const done = [];                                                            // the last things done to it, for whoever repeats them
  let seen, steps = 0, actions = 0, tideIn = 0, tideOut = 0, added = 0, removed = 0;

  /** Read the ground where it has changed. The water over it keeps its depth. */
  function readGround() {
    const { version } = ground;
    if (version !== undefined && version === seen) return;
    const places = (seen === undefined || version === undefined ? null : ground.changedSince?.(seen)) ?? EVERYWHERE;
    const first = (v) => Math.max(0, Math.ceil((v + middle) / wide - 0.5)), last = (v) => Math.min(N - 1, Math.floor((v + middle) / wide - 0.5));
    for (const [x0, z0, x1, z1] of places) for (let j = first(z0); j <= last(z1); j++) for (let i = first(x0); i <= last(x1); i++) {
      const b = ground.height(at(i), at(j));
      if (!Number.isFinite(b)) throw new RangeError(`the ground at ${at(i)}, ${at(j)} is ${b}, which is no height`);
      bed[square(i, j)] = b;
    }
    seen = version;
  }

  /** Surface and speeds from the state, and what lies beyond each edge: a mirror at a wall, still water at a sea. */
  function lookAround() {
    for (let j = 0; j < N; j++) for (let k = square(0, j), end = k + N; k < end; k++) {
      const d = h[k];
      e[k] = d + bed[k];
      if (d < dry) { u[k] = 0; w[k] = 0; } else { u[k] = qx[k] / d; w[k] = qz[k] / d; }
    }
    for (const [name, start, along, inward, normal, side] of [
      ["-x", square(0, 0), P, 1, u, w], ["+x", square(N - 1, 0), P, -1, u, w],
      ["-z", square(0, 0), 1, P, w, u], ["+z", square(0, N - 1), 1, -P, w, u],
    ]) {
      const sea = edge[name];
      for (let n = 0, k = start; n < N; n++, k += along) for (let far = 1; far <= 2; far++) {
        const to = k - far * inward, from = k + (far - 1) * inward;
        if (sea === null) { h[to] = h[from]; e[to] = e[from]; normal[to] = -normal[from]; side[to] = side[from]; }
        else { h[to] = Math.max(0, sea - bed[k]); e[to] = h[to] + bed[k]; normal[to] = 0; side[to] = 0; }
      }
    }
  }

  /**
   * What leaves each square less what enters it, along one axis, added to dh, dn and ds. un is the speed along the
   * axis and us the speed across it; step is from a square to the next along the axis, and line from one row to the
   * next. COUNT adds up what leaves each square in out; SPARE lets no square give more than its share.
   */
  function sweep(step, line, un, us, dn, ds, mode, tide) {
    for (let n = 0; n < N; n++) {
      let k = (step === 1 ? square(-1, n) : square(n, -1));
      let hl = 0, el = 0, ul = 0, vl = 0;                                     // the last square, at the face it shares with this
      for (let i = -1; i <= N; i++, k += step) {
        const hm = h[k - step], hc = h[k], hp = h[k + step], ec = e[k], uc = un[k], vc = us[k];
        let sh = 0, se = 0, su = 0, sv = 0;
        if (hm >= film && hc >= film && hp >= film) {
          sh = half(hc - hm, hp - hc);
          se = half(ec - e[k - step], e[k + step] - ec);
          su = half(uc - un[k - step], un[k + step] - uc);
          sv = half(vc - us[k - step], us[k + step] - vc);
        }
        const hr = hc - sh, er = ec - se, ur = uc - su, vr = vc - sv;
        if (i >= 0 && (hl > 0 || hr > 0)) {
          const bl = el - hl, br = er - hr, sill = bl > br ? bl : br;
          let l = el - sill, r = er - sill;                                 // what stands above the higher of the two beds
          l = l > 0 ? (l < hl ? l : hl) : 0;
          r = r > 0 ? (r < hr ? r : hr) : 0;
          const al = (ul < 0 ? -ul : ul) + Math.sqrt(g * l), ar = (ur < 0 ? -ur : ur) + Math.sqrt(g * r), a = al > ar ? al : ar;
          const fl = l * ul, fr = r * ur;
          let water = 0.5 * (fl + fr) - 0.5 * a * (r - l), carried = 0.5 * (fl * vl + fr * vr) - 0.5 * a * (r * vr - l * vl);
          const push = 0.5 * (fl * ul + 0.5 * g * l * l + fr * ur + 0.5 * g * r * r) - 0.5 * a * (fr - fl);
          if (mode === COUNT) out[water > 0 ? k - step : k] += Math.abs(water);
          else if (mode === SPARE) { const s = share[water > 0 ? k - step : k]; water *= s; carried *= s; }
          dh[k - step] += water; dh[k] -= water;
          ds[k - step] += carried; ds[k] -= carried;
          dn[k - step] += push + 0.5 * g * (hl * hl - l * l);
          dn[k] -= push + 0.5 * g * (hr * hr - r * r);
          if (i === 0) tide[water > 0 ? 0 : 1] += Math.abs(water);
          else if (i === N) tide[water > 0 ? 1 : 0] += Math.abs(water);
        }
        dn[k] += g * hc * 2 * (se - sh);
        hl = hc + sh; el = ec + se; ul = uc + su; vl = vc + sv;
      }
    }
  }
  const PLAIN = 0, COUNT = 1, SPARE = 2, tide = [0, 0];

  function sweeps(mode) {
    dh.fill(0); dx.fill(0); dz.fill(0);
    tide[0] = tide[1] = 0;
    sweep(1, P, u, w, dx, dz, mode, tide);
    sweep(P, 1, w, u, dz, dx, mode, tide);
  }

  /** One of Heun's two stages, over ratio = short step / wide. The second takes the mean of its result and the start. */
  function stage(ratio, second) {
    lookAround();
    sweeps(PLAIN);
    let short = false;
    for (let j = 0; j < N && !short; j++) for (let k = square(0, j), end = k + N; k < end; k++) if (h[k] - ratio * dh[k] < 0) { short = true; break; }
    if (short) {                                                              // water sped up within the step: ration it
      out ??= array(); share ??= array();
      out.fill(0);
      sweeps(COUNT);
      share.fill(1);
      for (let j = 0; j < N; j++) for (let k = square(0, j), end = k + N; k < end; k++) if (ratio * out[k] > h[k]) share[k] = h[k] / (ratio * out[k]);
      sweeps(SPARE);
    }
    for (let j = 0; j < N; j++) for (let k = square(0, j), end = k + N; k < end; k++) {
      let d = h[k] - ratio * dh[k], x = qx[k] - ratio * dx[k], z = qz[k] - ratio * dz[k];
      if (d < 0) d = 0;                                                       // only ever a last digit
      if (second) { d = 0.5 * h0[k] + 0.5 * d; x = 0.5 * qx0[k] + 0.5 * x; z = 0.5 * qz0[k] + 0.5 * z; }
      h[k] = d; qx[k] = x; qz[k] = z;
    }
    tideIn += 0.5 * ratio * tide[0] * area;
    tideOut += 0.5 * ratio * tide[1] * area;
  }

  /** The fastest that anything travels in the water now, or at an open edge. */
  function quickest() {
    let most = 0;
    for (let j = 0; j < N; j++) for (let k = square(0, j), end = k + N; k < end; k++) {
      const d = h[k];
      if (d === 0) continue;
      const x = d < dry ? 0 : Math.abs(qx[k] / d), z = d < dry ? 0 : Math.abs(qz[k] / d), v = (x > z ? x : z) + Math.sqrt(g * d);
      if (v > most) most = v;
    }
    for (const [name, start, along] of [["-x", square(0, 0), P], ["+x", square(N - 1, 0), P], ["-z", square(0, 0), 1], ["+z", square(0, N - 1), 1]]) {
      if (edge[name] !== null) for (let n = 0, k = start; n < N; n++, k += along) most = Math.max(most, Math.sqrt(g * Math.max(0, edge[name] - bed[k])));
    }
    return most;
  }

  /** The bed's drag and the wind's push. */
  function rub(t, dt) {
    const gust = [0, 0, 0];
    for (let j0 = 0; j0 < N; j0 += GUST) for (let i0 = 0; i0 < N; i0 += GUST) {
      let px = 0, pz = 0;
      const j1 = Math.min(N, j0 + GUST), i1 = Math.min(N, i0 + GUST);
      if (wind) {
        const x = at((i0 + i1 - 1) / 2), z = at((j0 + j1 - 1) / 2);
        wind(x, level + 10, z, t, gust);
        const f = wind_push * dt * Math.sqrt(gust[0] * gust[0] + gust[2] * gust[2]);
        px = f * gust[0]; pz = f * gust[2];
        if (!Number.isFinite(px + pz)) throw new RangeError(`the wind at ${x}, ${z} is ${gust}, which is no wind`);
      }
      for (let j = j0; j < j1; j++) for (let k = square(i0, j), end = k + i1 - i0; k < end; k++) {
        const d = h[k], x = qx[k], z = qz[k];
        if (d < dry) { qx[k] = 0; qz[k] = 0; continue; }
        const slow = 1 + dt * drag * Math.sqrt(x * x + z * z) / (d * d);
        qx[k] = (x + px) / slow; qz[k] = (z + pz) / slow;
      }
    }
  }

  // ---- reading ----
  let k0 = 0, fx = 0, fz = 0;                                                 // the four squares around a place, and how far between them
  function find(x, z) {
    const X = Math.min(N - 1, Math.max(0, (x + middle) / wide - 0.5)), Z = Math.min(N - 1, Math.max(0, (z + middle) / wide - 0.5));
    const i = Math.min(N - 2, Math.floor(X)), j = Math.min(N - 2, Math.floor(Z));
    fx = X - i; fz = Z - j; k0 = square(i, j);
  }
  const blendOf = (a, b, c, d) => (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;

  /**
   * The water's own level at a place, straight between the squares' centres. A dry square counts as the level of the
   * wet ones around the place, or its ground if that is lower, so that the shore is where the level meets the ground.
   */
  function levelAt(x, z) {
    find(x, z);
    const a = k0, b = k0 + 1, c = k0 + P, d = c + 1;
    const wa = h[a] < dry ? 0 : 1, wb = h[b] < dry ? 0 : 1, wc = h[c] < dry ? 0 : 1, wd = h[d] < dry ? 0 : 1;
    if (wa + wb + wc + wd === 0) return -Infinity;
    const ea = h[a] + bed[a], eb = h[b] + bed[b], ec = h[c] + bed[c], ed = h[d] + bed[d];
    if (wa + wb + wc + wd === 4) return blendOf(ea, eb, ec, ed);
    const some = blendOf(wa, wb, wc, wd);
    const m = some > 0 ? blendOf(wa * ea, wb * eb, wc * ec, wd * ed) / some : Infinity;
    return blendOf(wa ? ea : Math.min(ea, m), wb ? eb : Math.min(eb, m), wc ? ec : Math.min(ec, m), wd ? ed : Math.min(ed, m));
  }
  const depth = (x, z) => Math.max(0, levelAt(x, z) - ground.height(x, z));

  /** Call back with every square in a round place, in the water or not, and its distance over the radius, squared. */
  function around(x, z, radius, times, each) {
    number("x", x); number("z", z); above0("the radius", radius);
    const r = Math.max(radius, wide), reach = r * times;                      // or it could fall between the centres
    const from = (v) => Math.ceil((v - reach + middle) / wide - 0.5), to = (v) => Math.floor((v + reach + middle) / wide - 0.5);
    for (let j = from(z); j <= to(z); j++) for (let i = from(x); i <= to(x); i++) {
      const ox = at(i) - x, oz = at(j) - z;
      each(i >= 0 && j >= 0 && i < N && j < N ? square(i, j) : -1, (ox * ox + oz * oz) / (r * r));
    }
  }

  /** Change a square's depth, keeping its speed if it loses water. New water arrives still. Gives the metres it really changed by. */
  function change(k, by) {
    const was = h[k], now = Math.max(0, was + by);
    if (now < was) { const left = now / was; qx[k] *= left; qz[k] *= left; }
    h[k] = now;
    return now - was;
  }

  const note = (what) => { done.push(what); actions++; if (done.length > 32) done.shift(); };

  /** The water there is, in metres over all squares. Kahan's sum, as it is compared to the last digits. */
  function sum() {
    let s = 0, lost = 0;
    for (let j = 0; j < N; j++) for (let k = square(0, j), end = k + N; k < end; k++) { const v = h[k] - lost, t = s + v; lost = t - s - v; s = t; }
    return s;
  }

  readGround();
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) h[square(i, j)] = Math.max(0, level - bed[square(i, j)]);
  const start = sum() * area;

  return {
    phase: "water",
    size, cells, ground,

    step(t, dt) {
      above0("dt", dt);
      readGround();
      const parts = Math.max(1, Math.ceil(dt * quickest() / (REACH * wide))), ratio = dt / parts / wide;
      for (let n = 0; n < parts; n++) {
        h0.set(h); qx0.set(qx); qz0.set(qz);
        stage(ratio, false);
        stage(ratio, true);
      }
      rub(t, dt);
      steps++;
    },
    /** How many steps it has taken. */
    get steps() { return steps; },
    setOn() {},
    dispose() {},

    /** Metres: the water's surface, or the ground where it is dry. Beyond the edge it is as at the edge. */
    surface: (x, z) => Math.max(ground.height(x, z), levelAt(x, z)),
    depth,
    isWet: (x, z) => depth(x, z) > dry,
    /** The speed of the water in m/s, [along x, along z]; none where it is dry. */
    flow(x, z, to = []) {
      to[0] = to[1] = 0;
      if (!(depth(x, z) > dry)) return to;
      let some = 0;
      for (const [k, share] of [[k0, (1 - fx) * (1 - fz)], [k0 + 1, fx * (1 - fz)], [k0 + P, (1 - fx) * fz], [k0 + P + 1, fx * fz]]) {
        if (h[k] < dry) continue;
        some += share;
        to[0] += share * qx[k] / h[k]; to[1] += share * qz[k] / h[k];
      }
      if (some > 0) { to[0] /= some; to[1] /= some; }
      return to;
    },

    /** Open an edge, one of EDGES, to a still sea that stands at metres, or move that sea. */
    setEdgeLevel(name, metres) {
      if (!EDGES.includes(name)) throw new RangeError(`an edge is one of ${EDGES.join(", ")}, not ${name}`);
      edge[name] = number("an edge's level", metres);
    },
    /**
     * Pour in volume cubic metres, or take them out if it is below 0. Less goes in where the place reaches past the
     * edge, and less comes out than is asked where there is not enough. Gives what really came or went.
     */
    add(x, z, radius, volume) {
      number("the volume", volume);
      let shares = 0, moved = 0;
      around(x, z, radius, 1, (k, r2) => { shares += heap(r2); });
      around(x, z, radius, 1, (k, r2) => { if (k >= 0) moved += change(k, volume * heap(r2) / (shares * area)); });
      moved *= area;
      if (moved > 0) added += moved; else removed -= moved;
      if (moved !== 0) note({ what: "add", x, z, radius: Math.max(radius, wide), volume: moved });
      return moved;
    },
    /**
     * Strike the water: its middle goes down by push metres, or as far as it is deep, and the ring around it, to twice
     * the radius, takes that water. Below 0 it comes up in the middle. No water comes or goes.
     */
    strike(x, z, radius, push) {
      number("the push", push);
      let taken = 0, room = 0;
      const wet = (k) => k >= 0 && h[k] >= dry;
      around(x, z, radius, 2, (k, r2) => { if (wet(k) && push * dent(r2) < 0) room += Math.abs(dent(r2)); });
      if (room === 0) return;
      const give = [];
      around(x, z, radius, 2, (k, r2) => { if (wet(k) && push * dent(r2) < 0) give.push([k, Math.abs(dent(r2)) / room]); });
      around(x, z, radius, 2, (k, r2) => { if (wet(k) && push * dent(r2) > 0) taken -= change(k, -push * dent(r2)); });
      for (const [k, part] of give) change(k, taken * part);
      if (taken > 0) note({ what: "strike", x, z, radius: Math.max(radius, wide), push });
    },

    /** What add and strike have done since there were seen of them, oldest first, or null if that is too long ago; and how many there are now. */
    since: (seen) => ({ actions, done: actions - seen > done.length ? null : done.slice(done.length - (actions - seen)) }),
    /** The sea level beyond each edge, or null for a wall. */
    edgeLevels: () => ({ ...edge }),
    drag,

    /** Cubic metres since the start: start + tideIn - tideOut + added - removed is now. */
    ledger: () => ({ start, tideIn, tideOut, added, removed, now: sum() * area }),
    /**
     * A copy of the state, x fastest, for whoever draws it: depth in metres, flowX and flowZ, which are depth times
     * speed, in m^2/s, and the ground under them. Give it the last one to fill that again.
     */
    state(to = {}) {
      for (const [name, from] of [["depth", h], ["flowX", qx], ["flowZ", qz], ["heights", bed]]) {
        const a = to[name] ??= new Float64Array(N * N);
        for (let j = 0; j < N; j++) a.set(from.subarray(square(0, j), square(0, j) + N), j * N);
      }
      return Object.assign(to, { size, cells: N });
    },
  };
}
