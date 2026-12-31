// Thoughtscape Flagship Playable World: Coupled Multi-Physics Runtime (examples/island/island.mjs).
// Pure ES module (zero DOM, zero Three.js) so Node differential checks, analytical physics oracles,
// and the 60 FPS browser showcase execute the exact same compiled .sel mathematics.
import * as sel from "./gen/island.mjs";
import { changeLog, EVERYWHERE } from "../../engine/terrain.mjs";

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// ---- 1. Live Physics Law Bar Presets & Mathematical / .sel Dual Representations -----------------

export const LAW_FORMULAS = {
  swe: {
    title: "Shallow-Water Flood & Surge",
    tex: "\\partial_t h + \\nabla\\cdot(h\\mathbf{u}) = 0,\\quad \\partial_t(h\\mathbf{u}) + \\nabla\\cdot\\!\\left(h\\mathbf{u}\\otimes\\mathbf{u} + \\tfrac{1}{2}gh^2\\mathbf{I}\\right) = -gh\\nabla b - C_d|\\mathbf{u}|\\mathbf{u}",
    html: "∂<sub>t</sub><i>h</i> + ∇·(<i>h</i><b>u</b>) = 0, &nbsp; ∂<sub>t</sub>(<i>h</i><b>u</b>) + ∇·(<i>h</i><b>u</b>⊗<b>u</b> + ½<i>gh</i>²<b>I</b>) = −<i>gh</i>∇<i>b</i> − <i>C<sub>d</sub></i>|<b>u</b>|<b>u</b>, &nbsp; <i>c</i> = √(<i>gh</i>)",
    sel: "swe_flux_q(hl, ul, hr, ur, a, g) = 0.5 * (hl*ul*ul + 0.5*g*hl*hl + hr*ur*ur + 0.5*g*hr*hr) - 0.5 * a * (hr*ur - hl*ul)",
  },
  glide: {
    title: "Topographic Ridge Lift & Polar Soaring",
    tex: "w_{\\text{ridge}} = e^{-\\max(z_{\\text{agl}}-1,0)/78}(\\mathbf{u}_h\\cdot\\nabla b),\\quad E = y + \\frac{V^2}{2g},\\quad \\dot{E} = w_{\\text{air}} - V_{\\text{sink}}(V,\\phi,g,\\rho)",
    html: "<i>w</i><sub>ridge</sub> = <i>e</i><sup>−max(<i>z</i><sub>agl</sub>−1, 0)/78</sup>(<b>u</b><sub><i>h</i></sub>·∇<i>b</i>), &nbsp; <i>E</i> = <i>y</i> + <i>V</i>²/(2<i>g</i>), &nbsp; <i>Ė</i> = <i>w</i><sub>air</sub> − <i>V</i><sub>sink</sub>(<i>V</i>, <i>φ</i>, <i>g</i>, <i>ρ</i>)",
    sel: "ridge_updraft(ux, uz, gx, gz, agl) = air_follow(agl) * (ux * gx + uz * gz)",
  },
  crater: {
    title: "C¹ Terrain Crater Impulse & Ballistics",
    tex: "\\Delta b(r) = D\\exp\\!\\left(-\\frac{r^2}{0.65R^2}\\right)\\max\\!\\left(0, 1 - \\left(\\frac{r}{2R}\\right)^8\\right)^2,\\quad \\mathbf{v}^{n+1} = \\mathbf{w} + \\frac{\\mathbf{v}^n - \\mathbf{w} + \\mathbf{a}\\Delta t}{1 + k_d|\\mathbf{v}^n-\\mathbf{w}|\\Delta t}",
    html: "Δ<i>b</i>(<i>r</i>) = <i>D</i> exp(−<i>r</i>² / 0.65<i>R</i>²) max(0, 1 − (<i>r</i> / 2<i>R</i>)⁸)², &nbsp; <b>v</b><sup><i>n</i>+1</sup> = <b>w</b> + (<b>v</b><sup><i>n</i></sup> − <b>w</b> + <b>a</b>Δ<i>t</i>) / (1 + <i>k<sub>d</sub></i>|<b>v</b><sup><i>n</i></sup> − <b>w</b>|Δ<i>t</i>)",
    sel: "crater_delta(ox, oz, radius, depth) = depth * exp(-(ox^2 + oz^2) / (0.65 * radius^2)) * max(0.0, 1.0 - ((ox^2 + oz^2) / (4.0 * radius^2))^4)^2",
  },
  buoy: {
    title: "Archimedes Buoyancy & Wave-Wind Drift",
    tex: "a_y = g\\!\\left(\\frac{\\rho_f}{\\rho_b}d_{\\text{sub}} - 1\\right) - \\gamma_y d_{\\text{sub}} v_y,\\quad \\mathbf{v}_h^* = \\frac{c_w d_{\\text{sub}}\\mathbf{u}_{\\text{water}} + c_a(1 - \\tfrac{1}{2}d_{\\text{sub}})\\mathbf{u}_{\\text{air}}}{c_w d_{\\text{sub}} + c_a(1 - \\tfrac{1}{2}d_{\\text{sub}})}",
    html: "<i>a<sub>y</sub></i> = <i>g</i>((<i>ρ<sub>f</sub></i>/<i>ρ<sub>b</sub></i>)<i>d</i><sub>sub</sub> − 1) − <i>γ<sub>y</sub>d</i><sub>sub</sub><i>v<sub>y</sub></i>, &nbsp; <b>v</b><sub><i>h</i></sub>* = (<i>c<sub>w</sub>d</i><sub>sub</sub><b>u</b><sub>water</sub> + <i>c<sub>a</sub></i>(1 − ½<i>d</i><sub>sub</sub>)<b>u</b><sub>air</sub>) / (<i>c<sub>w</sub>d</i><sub>sub</sub> + <i>c<sub>a</sub></i>(1 − ½<i>d</i><sub>sub</sub>))",
    sel: "buoy_vy(vy, g, sub, buoy_ratio, damp_y, dt) = (vy + g * (buoy_ratio * sub - 1.0) * dt) / (1.0 + damp_y * sub * dt)",
  },
};

export const PRESETS = {
  earth: {
    id: "earth",
    name: "Earth Coastal Ridge",
    biome: "beach",
    hour: 10.2,
    formulaKey: "glide",
    g: 9.81,
    rhoRel: 1.0,
    w0: -11.5,
    wz0: 2.2,
    swirl: 2.2,
    thermal: 1.35,
    dragWater: 0.0025,
    windStress: 0.0000018,
    surgeAmp: 0.12,
    surgeFreq: 0.42,
    craterRadius: 38,
    craterDepth: 8.8,
    buoyRatio: 2.0,
  },
  titan: {
    id: "titan",
    name: "Low-G Titan Methane Sea",
    biome: "desert",
    hour: 16.4,
    formulaKey: "buoy",
    g: 1.352,
    rhoRel: 4.4,
    w0: -6.8,
    wz0: 1.6,
    swirl: 1.4,
    thermal: 0.55,
    dragWater: 0.0015,
    windStress: 0.0000032,
    surgeAmp: 0.45,
    surgeFreq: 0.24,
    craterRadius: 42,
    craterDepth: 9.4,
    buoyRatio: 1.65,
  },
  tsunami: {
    id: "tsunami",
    name: "Tsunami Breach",
    biome: "jungle",
    hour: 14.6,
    formulaKey: "swe",
    g: 9.81,
    rhoRel: 1.0,
    w0: -13.5,
    wz0: -2.4,
    swirl: 2.8,
    thermal: 1.1,
    dragWater: 0.0018,
    windStress: 0.0000025,
    surgeAmp: 4.6,
    surgeFreq: 0.52,
    craterRadius: 40,
    craterDepth: 9.6,
    buoyRatio: 2.0,
  },
  storm: {
    id: "storm",
    name: "Storm Updraft",
    biome: "volcanic",
    hour: 17.0,
    formulaKey: "glide",
    g: 9.81,
    rhoRel: 1.06,
    w0: -19.8,
    wz0: 4.6,
    swirl: 5.2,
    thermal: 2.6,
    dragWater: 0.0025,
    windStress: 0.0000042,
    surgeAmp: 1.15,
    surgeFreq: 0.82,
    craterRadius: 42,
    craterDepth: 10.2,
    buoyRatio: 2.0,
  },
};

export function makeLaw(presetId = "earth") {
  const base = PRESETS[presetId] ?? PRESETS.earth;
  return { ...base };
}

/** Format the active .sel parameter bindings as a concise editable .sel law snippet. */
export function formatLawSel(law) {
  return `g = ${law.g.toFixed(3)}; rho_rel = ${law.rhoRel.toFixed(2)}; w0 = ${law.w0.toFixed(1)}; wz0 = ${law.wz0.toFixed(1)}; surge = ${law.surgeAmp.toFixed(2)}; depth = ${law.craterDepth.toFixed(1)}`;
}

const PARAM_MAP = {
  g: ["g", 0.2, 30],
  gravity: ["g", 0.2, 30],
  rho_rel: ["rhoRel", 0.15, 8],
  rho: ["rhoRel", 0.15, 8],
  w0: ["w0", -32, 32],
  wx0: ["w0", -32, 32],
  wz0: ["wz0", -32, 32],
  swirl: ["swirl", 0, 10],
  thermal: ["thermal", 0, 6],
  surge: ["surgeAmp", -3, 8],
  surge_amp: ["surgeAmp", -3, 8],
  radius: ["craterRadius", 8, 90],
  crater_radius: ["craterRadius", 8, 90],
  depth: ["craterDepth", -18, 18],
  crater_depth: ["craterDepth", -18, 18],
  buoy_ratio: ["buoyRatio", 1.05, 4.5],
};

/**
 * Parse live user-edited `.sel` scalar bindings (`g = 1.352; w0 = -15; rho_rel = 4.4`) and update `law` in place.
 * Rejects unknown identifiers cleanly without mutating partial invalid bindings.
 */
export function applySelOverride(text, law) {
  if (typeof text !== "string") return { ok: false, error: "expected .sel assignment text" };
  const updates = [];
  const parts = text.split(/[;\n,]+/).map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return { ok: false, error: "enter one or more .sel bindings, e.g. g = 1.352; w0 = -14" };
  for (const part of parts) {
    if (part.startsWith("--")) continue;
    const m = part.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)$/i);
    if (!m) return { ok: false, error: `cannot parse '${part}' (use name = number)` };
    const key = m[1].toLowerCase(), spec = PARAM_MAP[key];
    if (!spec) return { ok: false, error: `unknown .sel parameter '${m[1]}'` };
    const val = Number(m[2]);
    if (!Number.isFinite(val)) return { ok: false, error: `non-finite value for '${m[1]}'` };
    updates.push([spec[0], clamp(val, spec[1], spec[2])]);
  }
  for (const [prop, val] of updates) law[prop] = val;
  return { ok: true, updated: updates.map(([p]) => p) };
}

// ---- 2. Procedural Volcanic Archipelago + Real-Time Crater / Dam Deformation -------------------

export const ISLAND_SIZE = 1152;
export const FLOW_CELLS = 128;

export function makeArchipelago({ seed = 42, size = ISLAND_SIZE, craters = [] } = {}) {
  const holes = new Map(), changes = changeLog(64);
  let seq = 0;

  const evalField = (baseFn, deltaFn) => (x, z) => {
    let v = baseFn(x, z, seed);
    for (const h of holes.values()) {
      const ox = x - h.x, oz = z - h.z;
      if (ox * ox + oz * oz < 4 * h.radius * h.radius) v -= deltaFn(ox, oz, h.radius, h.depth);
    }
    return v;
  };
  const mark = ({ x, z, radius }) => changes.add(x - 2 * radius, z - 2 * radius, x + 2 * radius, z + 2 * radius);

  const ground = {
    size,
    seed,
    height: evalField(sel.archipelago, sel.crater_delta),
    gradX: evalField(sel.archipelago_gx, sel.crater_delta_gx),
    gradZ: evalField(sel.archipelago_gz, sel.crater_delta_gz),
    get version() { return changes.version; },
    changedSince: changes.since,

    /** Carve a crater (depth > 0) or raise a volcanic mound/dam (depth < 0). */
    addImpulse(x, z, radius, depth) {
      if (![x, z, radius, depth].every(Number.isFinite) || !(radius > 0) || depth === 0) {
        throw new RangeError(`invalid crater impulse (${x}, ${z}, r=${radius}, d=${depth})`);
      }
      const entry = { x, z, radius, depth };
      holes.set(++seq, entry);
      mark(entry);
      if (holes.size > 48) {
        const oldestKey = holes.keys().next().value;
        const oldest = holes.get(oldestKey);
        holes.delete(oldestKey);
        mark(oldest);
      }
      return seq;
    },
    addCrater(x, z, radius, depth) { return ground.addImpulse(x, z, radius, Math.abs(depth)); },
    addMound(x, z, radius, height) { return ground.addImpulse(x, z, radius, -Math.abs(height)); },
    removeImpulse(id) {
      const entry = holes.get(id);
      if (!entry) return false;
      holes.delete(id);
      mark(entry);
      return true;
    },
    reset() {
      if (!holes.size) return;
      holes.clear();
      changes.add(...EVERYWHERE);
    },
    craters: () => [...holes].map(([id, h]) => ({ id, ...h })),
  };
  for (const c of craters) ground.addImpulse(c.x, c.z, c.radius, c.depth);
  return ground;
}

// ---- 3. Parameterized-Gravity Shallow-Water Solver (Audusse + Rusanov + Heun, from island.sel) --

const REACH = 0.25;
const GUST_BLOCK = 8;
export const EDGES = ["-x", "+x", "-z", "+z"];

/**
 * Shallow-water solver over `cells x cells` covering `size x size` metres around the origin.
 * Uses the compiled `.sel` functions of `island.sel` (`swe_*`) with live gravity `law.g`, bed drag `law.dragWater`,
 * and wind stress `law.windStress`. Implements the full Thoughtscape `water` contract so `engine/water-draw.mjs`
 * (`makeWaterView`) renders its refractive surface, caustics, foam, glints, and streamlines directly.
 *
 * When `floodFromEdges` is true (default for the volcanic archipelago), initial sea water at `level` fills
 * every cell connected to the open ocean boundaries, keeping inland basins below sea level behind a continuous
 * dry coastal barrier spit dry until the player blasts a crater breach or triggers a tsunami overtopping!
 */
export function makeIslandFlow({
  size = ISLAND_SIZE,
  cells = FLOW_CELLS,
  ground,
  level = 0,
  wind = null,
  law = makeLaw("earth"),
  floodFromEdges = true,
} = {}) {
  if (!(size > 0 && Number.isFinite(size))) throw new RangeError(`invalid water size ${size}`);
  if (!(Number.isInteger(cells) && cells >= 4)) throw new RangeError(`invalid water cells ${cells}`);
  if (typeof ground?.height !== "function") throw new TypeError("water needs ground.height(x, z)");

  const N = cells, P = N + 4, ALL = P * P, wide = size / N, area = wide * wide, middle = size / 2;
  const at = (i) => (i + 0.5) * wide - middle, square = (i, j) => (j + 2) * P + i + 2;
  const array = () => new Float64Array(ALL);
  const bed = array(), h = array(), qx = array(), qz = array();
  const e = array(), u = array(), w = array();
  const h0 = array(), qx0 = array(), qz0 = array(), dh = array(), dx = array(), dz = array();
  let out = null, share = null;
  const edge = { "-x": null, "+x": null, "-z": null, "+z": null };
  const done = [];
  let seen, steps = 0, actions = 0, tideIn = 0, tideOut = 0, added = 0, removed = 0;

  function readGround() {
    const { version } = ground;
    if (version !== undefined && version === seen) return;
    const places = (seen === undefined || version === undefined ? null : ground.changedSince?.(seen)) ?? [EVERYWHERE];
    const first = (v) => Math.max(0, Math.ceil((v + middle) / wide - 0.5));
    const last = (v) => Math.min(N - 1, Math.floor((v + middle) / wide - 0.5));
    for (const [x0, z0, x1, z1] of places) {
      for (let j = first(z0); j <= last(z1); j++) {
        for (let i = first(x0); i <= last(x1); i++) {
          bed[square(i, j)] = ground.height(at(i), at(j));
        }
      }
    }
    seen = version;
  }

  function lookAround() {
    const dry = sel.swe_dry;
    for (let j = 0; j < N; j++) {
      for (let k = square(0, j), end = k + N; k < end; k++) {
        const d = h[k];
        e[k] = d + bed[k];
        if (d < dry) { u[k] = 0; w[k] = 0; }
        else { u[k] = qx[k] / d; w[k] = qz[k] / d; }
      }
    }
    for (const [name, startIdx, along, inward, normal, side] of [
      ["-x", square(0, 0), P, 1, u, w], ["+x", square(N - 1, 0), P, -1, u, w],
      ["-z", square(0, 0), 1, P, w, u], ["+z", square(0, N - 1), 1, -P, w, u],
    ]) {
      const sea = edge[name];
      for (let n = 0, k = startIdx; n < N; n++, k += along) {
        for (let far = 1; far <= 2; far++) {
          const to = k - far * inward, from = k + (far - 1) * inward;
          if (sea === null) {
            h[to] = h[from]; e[to] = e[from]; normal[to] = -normal[from]; side[to] = side[from];
          } else {
            h[to] = Math.max(0, sea - bed[k]); e[to] = h[to] + bed[k]; normal[to] = 0; side[to] = 0;
          }
        }
      }
    }
  }

  const PLAIN = 0, COUNT = 1, SPARE = 2, tide = [0, 0];

  function sweep(stepStride, un, us, dn, ds, mode) {
    const g = Math.max(0.1, law.g), film = sel.swe_film;
    for (let n = 0; n < N; n++) {
      let k = stepStride === 1 ? square(-1, n) : square(n, -1);
      let hl = 0, el = 0, ul = 0, vl = 0;
      for (let i = -1; i <= N; i++, k += stepStride) {
        const hm = h[k - stepStride], hc = h[k], hp = h[k + stepStride], ec = e[k], uc = un[k], vc = us[k];
        let sh = 0, se = 0, su = 0, sv = 0;
        if (hm >= film && hc >= film && hp >= film) {
          sh = 0.5 * sel.swe_gentle(hc - hm, hp - hc);
          se = 0.5 * sel.swe_gentle(ec - e[k - stepStride], e[k + stepStride] - ec);
          su = 0.5 * sel.swe_gentle(uc - un[k - stepStride], un[k + stepStride] - uc);
          sv = 0.5 * sel.swe_gentle(vc - us[k - stepStride], us[k + stepStride] - vc);
        }
        const hr = hc - sh, er = ec - se, ur = uc - su, vr = vc - sv;
        if (i >= 0 && (hl > 0 || hr > 0)) {
          const bl = el - hl, br = er - hr;
          const l = sel.swe_above(hl, el, bl, br), r = sel.swe_above(hr, er, bl, br);
          const a = sel.swe_quick(l, ul, r, ur, g);
          let fluxH = sel.swe_flux_h(l, ul, r, ur, a);
          let fluxV = sel.swe_flux_v(l, ul, vl, r, ur, vr, a);
          const fluxQ = sel.swe_flux_q(l, ul, r, ur, a, g);
          if (mode === COUNT) out[fluxH > 0 ? k - stepStride : k] += Math.abs(fluxH);
          else if (mode === SPARE) {
            const s = share[fluxH > 0 ? k - stepStride : k];
            fluxH *= s; fluxV *= s;
          }
          dh[k - stepStride] += fluxH; dh[k] -= fluxH;
          ds[k - stepStride] += fluxV; ds[k] -= fluxV;
          dn[k - stepStride] += fluxQ + sel.swe_step_push(hl, l, g);
          dn[k] -= fluxQ + sel.swe_step_push(hr, r, g);
          if (i === 0) tide[fluxH > 0 ? 0 : 1] += Math.abs(fluxH);
          else if (i === N) tide[fluxH > 0 ? 1 : 0] += Math.abs(fluxH);
        }
        dn[k] += sel.swe_bed_push(hc, 2 * se, 2 * sh, g);
        hl = hc + sh; el = ec + se; ul = uc + su; vl = vc + sv;
      }
    }
  }

  function sweeps(mode) {
    dh.fill(0); dx.fill(0); dz.fill(0);
    tide[0] = tide[1] = 0;
    sweep(1, u, w, dx, dz, mode);
    sweep(P, w, u, dz, dx, mode);
  }

  function stage(ratio, second) {
    lookAround();
    sweeps(PLAIN);
    let short = false;
    for (let j = 0; j < N && !short; j++) {
      for (let k = square(0, j), end = k + N; k < end; k++) {
        if (h[k] - ratio * dh[k] < 0) { short = true; break; }
      }
    }
    if (short) {
      out ??= array(); share ??= array();
      out.fill(0);
      sweeps(COUNT);
      share.fill(1);
      for (let j = 0; j < N; j++) {
        for (let k = square(0, j), end = k + N; k < end; k++) {
          if (ratio * out[k] > h[k]) share[k] = h[k] / (ratio * out[k]);
        }
      }
      sweeps(SPARE);
    }
    const weight = second ? 0.5 : 0.0;
    for (let j = 0; j < N; j++) {
      for (let k = square(0, j), end = k + N; k < end; k++) {
        let d = sel.swe_stage(h0[k], h[k], dh[k], ratio, weight);
        const x = sel.swe_stage(qx0[k], qx[k], dx[k], ratio, weight);
        const z = sel.swe_stage(qz0[k], qz[k], dz[k], ratio, weight);
        if (d < 0) d = 0;
        h[k] = d; qx[k] = x; qz[k] = z;
      }
    }
    tideIn += 0.5 * ratio * tide[0] * area;
    tideOut += 0.5 * ratio * tide[1] * area;
  }

  function quickest() {
    const g = Math.max(0.1, law.g), dry = sel.swe_dry;
    let most = 0;
    for (let j = 0; j < N; j++) {
      for (let k = square(0, j), end = k + N; k < end; k++) {
        const d = h[k];
        if (d === 0) continue;
        const ux = d < dry ? 0 : Math.abs(qx[k] / d), uz = d < dry ? 0 : Math.abs(qz[k] / d);
        const v = (ux > uz ? ux : uz) + sel.swe_c(d, g);
        if (v > most) most = v;
      }
    }
    for (const [name, startIdx, along] of [
      ["-x", square(0, 0), P], ["+x", square(N - 1, 0), P],
      ["-z", square(0, 0), 1], ["+z", square(0, N - 1), 1],
    ]) {
      if (edge[name] !== null) {
        for (let n = 0, k = startIdx; n < N; n++, k += along) {
          most = Math.max(most, sel.swe_c(Math.max(0, edge[name] - bed[k]), g));
        }
      }
    }
    return most;
  }

  function rub(t, dt) {
    const gust = [0, 0, 0], dragC = Math.max(0, law.dragWater ?? 0.0025), ws = law.windStress ?? 0.0000018;
    for (let j0 = 0; j0 < N; j0 += GUST_BLOCK) {
      for (let i0 = 0; i0 < N; i0 += GUST_BLOCK) {
        let sx = 0, sz = 0;
        const j1 = Math.min(N, j0 + GUST_BLOCK), i1 = Math.min(N, i0 + GUST_BLOCK);
        if (wind) {
          const x = at((i0 + i1 - 1) / 2), z = at((j0 + j1 - 1) / 2);
          wind(x, level + 10, z, t, gust);
          const mag = Math.hypot(gust[0], gust[2]);
          sx = ws * mag * gust[0];
          sz = ws * mag * gust[2];
        }
        for (let j = j0; j < j1; j++) {
          for (let k = square(i0, j), end = k + i1 - i0; k < end; k++) {
            const d = h[k];
            if (d < sel.swe_dry) { qx[k] = 0; qz[k] = 0; continue; }
            const sp = Math.hypot(qx[k], qz[k]) / d;
            qx[k] = sel.swe_rub(qx[k], d, sp, sx, dragC, dt);
            qz[k] = sel.swe_rub(qz[k], d, sp, sz, dragC, dt);
          }
        }
      }
    }
  }

  let k0 = 0, fx = 0, fz = 0;
  function find(x, z) {
    const X = clamp((x + middle) / wide - 0.5, 0, N - 1);
    const Z = clamp((z + middle) / wide - 0.5, 0, N - 1);
    const i = Math.min(N - 2, Math.floor(X)), j = Math.min(N - 2, Math.floor(Z));
    fx = X - i; fz = Z - j; k0 = square(i, j);
  }
  const blendOf = (a, b, c, d) => (a * (1 - fx) + b * fx) * (1 - fz) + (c * (1 - fx) + d * fx) * fz;

  function levelAt(x, z) {
    find(x, z);
    const dry = sel.swe_dry, a = k0, b = k0 + 1, c = k0 + P, d = c + 1;
    const wa = h[a] < dry ? 0 : 1, wb = h[b] < dry ? 0 : 1, wc = h[c] < dry ? 0 : 1, wd = h[d] < dry ? 0 : 1;
    if (wa + wb + wc + wd === 0) return -Infinity;
    const ea = h[a] + bed[a], eb = h[b] + bed[b], ec = h[c] + bed[c], ed = h[d] + bed[d];
    if (wa + wb + wc + wd === 4) return blendOf(ea, eb, ec, ed);
    const some = blendOf(wa, wb, wc, wd);
    const m = some > 0 ? blendOf(wa * ea, wb * eb, wc * ec, wd * ed) / some : Infinity;
    return blendOf(wa ? ea : Math.min(ea, m), wb ? eb : Math.min(eb, m), wc ? ec : Math.min(ec, m), wd ? ed : Math.min(ed, m));
  }
  const depth = (x, z) => Math.max(0, levelAt(x, z) - ground.height(x, z));

  function around(x, z, radius, times, each) {
    const r = Math.max(radius, wide), reach = r * times;
    const from = (v) => Math.ceil((v - reach + middle) / wide - 0.5);
    const to = (v) => Math.floor((v + reach + middle) / wide - 0.5);
    for (let j = from(z); j <= to(z); j++) {
      for (let i = from(x); i <= to(x); i++) {
        const ox = at(i) - x, oz = at(j) - z;
        each(i >= 0 && j >= 0 && i < N && j < N ? square(i, j) : -1, (ox * ox + oz * oz) / (r * r));
      }
    }
  }

  function change(k, by) {
    const was = h[k], now = Math.max(0, was + by);
    if (now < was && was > 0) { const left = now / was; qx[k] *= left; qz[k] *= left; }
    h[k] = now;
    return now - was;
  }

  const note = (what) => { done.push(what); actions++; if (done.length > 32) done.shift(); };

  function sum() {
    let s = 0, lost = 0;
    for (let j = 0; j < N; j++) {
      for (let k = square(0, j), end = k + N; k < end; k++) {
        const v = h[k] - lost, t = s + v;
        lost = t - s - v; s = t;
      }
    }
    return s;
  }

  function initWater() {
    readGround();
    h.fill(0); qx.fill(0); qz.fill(0);
    if (floodFromEdges) {
      const visited = new Uint8Array(N * N), queue = [];
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) {
          if ((i === 0 || i === N - 1 || j === 0 || j === N - 1) && bed[square(i, j)] < level) {
            visited[j * N + i] = 1;
            queue.push(j * N + i);
          }
        }
      }
      while (queue.length) {
        const idx = queue.pop(), i = idx % N, j = (idx - i) / N;
        h[square(i, j)] = Math.max(0, level - bed[square(i, j)]);
        for (const [ni, nj] of [[i - 1, j], [i + 1, j], [i, j - 1], [i, j + 1]]) {
          if (ni >= 0 && ni < N && nj >= 0 && nj < N && !visited[nj * N + ni] && bed[square(ni, nj)] < level) {
            visited[nj * N + ni] = 1;
            queue.push(nj * N + ni);
          }
        }
      }
    } else {
      for (let j = 0; j < N; j++) {
        for (let i = 0; i < N; i++) h[square(i, j)] = Math.max(0, level - bed[square(i, j)]);
      }
    }
  }

  initWater();
  let start = sum() * area;

  return {
    phase: "water",
    size,
    cells,
    ground,
    level,
    get steps() { return steps; },
    step(t, dt) {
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
    setOn() {},
    dispose() {},

    surface: (x, z) => Math.max(ground.height(x, z), levelAt(x, z)),
    depth,
    isWet: (x, z) => depth(x, z) > sel.swe_dry,
    flow(x, z, to = []) {
      to[0] = to[1] = 0;
      if (!(depth(x, z) > sel.swe_dry)) return to;
      let some = 0;
      for (const [k, wt] of [[k0, (1 - fx) * (1 - fz)], [k0 + 1, fx * (1 - fz)], [k0 + P, (1 - fx) * fz], [k0 + P + 1, fx * fz]]) {
        if (h[k] < sel.swe_dry) continue;
        some += wt;
        to[0] += wt * qx[k] / h[k];
        to[1] += wt * qz[k] / h[k];
      }
      if (some > 0) { to[0] /= some; to[1] /= some; }
      return to;
    },

    setEdgeLevel(name, metres) {
      if (!EDGES.includes(name)) throw new RangeError(`unknown edge ${name}`);
      edge[name] = metres;
    },
    add(x, z, radius, volume) {
      let shares = 0, moved = 0;
      around(x, z, radius, 1, (k, r2) => { shares += sel.swe_heap(r2); });
      around(x, z, radius, 1, (k, r2) => { if (k >= 0 && shares > 0) moved += change(k, volume * sel.swe_heap(r2) / (shares * area)); });
      moved *= area;
      if (moved > 0) added += moved; else removed -= moved;
      if (moved !== 0) note({ what: "add", x, z, radius: Math.max(radius, wide), volume: moved });
      return moved;
    },
    strike(x, z, radius, push) {
      let taken = 0, room = 0;
      const wet = (k) => k >= 0 && h[k] >= sel.swe_dry;
      around(x, z, radius, 2, (k, r2) => { if (wet(k) && push * sel.swe_dent(r2) < 0) room += Math.abs(sel.swe_dent(r2)); });
      if (room === 0) return 0;
      const give = [];
      around(x, z, radius, 2, (k, r2) => { if (wet(k) && push * sel.swe_dent(r2) < 0) give.push([k, Math.abs(sel.swe_dent(r2)) / room]); });
      around(x, z, radius, 2, (k, r2) => { if (wet(k) && push * sel.swe_dent(r2) > 0) taken -= change(k, -push * sel.swe_dent(r2)); });
      for (const [k, part] of give) change(k, taken * part);
      if (taken > 0) note({ what: "strike", x, z, radius: Math.max(radius, wide), push });
      return taken * area;
    },
    resetWater() {
      seen = undefined;
      initWater();
      tideIn = tideOut = added = removed = 0;
      start = sum() * area;
    },
    since: (seenCount) => ({ actions, done: actions - seenCount > done.length ? null : done.slice(done.length - (actions - seenCount)) }),
    edgeLevels: () => ({ ...edge }),
    ledger: () => ({ start, tideIn, tideOut, added, removed, now: sum() * area }),
    state(to = {}) {
      for (const [name, from] of [["depth", h], ["flowX", qx], ["flowZ", qz], ["heights", bed]]) {
        const a = to[name] ??= new Float64Array(N * N);
        for (let j = 0; j < N; j++) a.set(from.subarray(square(0, j), square(0, j) + N), j * N);
      }
      return Object.assign(to, { size, cells: N });
    },
  };
}

// ---- 4. 3D Terrain-Deflected Wind & Ridge-Lift Vector Field (from island.sel) ------------------

export function makeIslandAir({ ground, law = makeLaw("earth"), seaLevel = 0 } = {}) {
  if (typeof ground?.height !== "function") throw new TypeError("air needs ground");
  function wind(x, y, z, t, out = [0, 0, 0]) {
    const b = ground.height(x, z), surfaceY = Math.max(b, seaLevel), agl = Math.max(0, y - surfaceY);
    const mask = sel.air_shore_mask(b, seaLevel);
    const gx = ground.gradX(x, z) * mask, gz = ground.gradZ(x, z) * mask;
    const ux = sel.air_wx(x, z, agl, t, law.w0, law.wz0, law.swirl);
    const uz = sel.air_wz(x, z, agl, t, law.w0, law.wz0, law.swirl);
    const uy = sel.air_wy(x, z, agl, t, ux, uz, gx, gz, law.swirl, law.thermal);
    out[0] = ux; out[1] = uy; out[2] = uz;
    return out;
  }
  const tmp = [0, 0, 0];
  return {
    phase: "air",
    wind,
    rise: (x, y, z, t) => wind(x, y, z, t, tmp)[1],
    ridgeUpdraft(x, y, z, t) {
      const b = ground.height(x, z), agl = Math.max(0, y - Math.max(b, seaLevel));
      const mask = sel.air_shore_mask(b, seaLevel);
      wind(x, y, z, t, tmp);
      return sel.ridge_updraft(tmp[0], tmp[2], ground.gradX(x, z) * mask, ground.gradZ(x, z) * mask, agl);
    },
    step() {},
    setOn() {},
    dispose() {},
  };
}

// ---- 5. Playable Ridge-Soaring Craft & @ Selection Auto-Soar Pilot -----------------------------

const BANK_RATE = 1.85;       // rad/s responsive roll authority
const SPEED_RATE = 7.5;       // m/s^2 responsive pitch/airspeed trim authority

export function createCraft(ground, law = makeLaw("earth")) {
  const vTrim = sel.glide_v_trim(law.g, law.rhoRel);
  const x = -168, z = -38, y = Math.max(0, ground.height(x, z)) + 54;
  return {
    position: [x, y, z],
    heading: 0.22,            // sweeping along the windward caldera amphitheatre overlooking the lagoon & sandbar
    bank: -0.18,
    pitch: -0.04,
    airspeed: clamp(vTrim * 1.05, 8, 42),
    climbRate: 0,
    airUpdraft: 0,
    sinkRate: 0,
    specificEnergy: sel.energy_height(y, clamp(vTrim * 1.05, 8, 42), law.g),
    autoSoar: false,
  };
}

/** Exact single-step glider polar integration using compiled `island.sel` functions. */
export function integrateGliderStep(state, cmdBank, cmdSpeed, t, dt, windFn, law, boost = 0) {
  const g = Math.max(0.1, law.g), rho = Math.max(0.05, law.rhoRel);
  const vMin = clamp(0.68 * sel.glide_v_trim(g, rho), 4.0, 22.0);
  const vMax = clamp(2.15 * sel.glide_v_trim(g, rho), 20.0, 52.0);
  const targetBank = clamp(cmdBank, -sel.glide_bank_max, sel.glide_bank_max);
  const targetSpeed = clamp(cmdSpeed, vMin, vMax);

  const v0 = state.airspeed, v1 = sel.glide_ramp(v0, targetSpeed, SPEED_RATE, dt), vMean = 0.5 * (v0 + v1);
  const b0 = state.bank, b1 = sel.glide_ramp(b0, targetBank, BANK_RATE, dt), bMean = 0.5 * (b0 + b1);
  const dHeading = sel.glide_turn(vMean, bMean, g) * dt, midHeading = state.heading + 0.5 * dHeading;

  const sink = sel.glide_sink(vMean, bMean, g, rho);
  const climbAir = sel.glide_climb(v0, v1, vMean, bMean, dt, g, rho) + boost;
  const horiz = sel.glide_horiz(vMean, Math.min(vMean * 0.92, Math.abs(climbAir)));
  const vx = horiz * Math.cos(midHeading), vz = horiz * Math.sin(midHeading);

  const w = windFn(state.position[0] + 0.5 * vx * dt, state.position[1] + 0.5 * climbAir * dt, state.position[2] + 0.5 * vz * dt, t + 0.5 * dt, [0, 0, 0]);
  const y0 = state.position[1];
  state.position[0] += (vx + w[0]) * dt;
  state.position[1] += (climbAir + w[1]) * dt;
  state.position[2] += (vz + w[2]) * dt;
  state.heading += dHeading;
  state.bank = b1;
  state.airspeed = v1;
  state.pitch = clamp(Math.atan2(climbAir, Math.max(horiz, 1)), -0.65, 0.65);
  state.climbRate = (state.position[1] - y0) / dt;
  state.airUpdraft = w[1];
  state.sinkRate = sink;
  state.specificEnergy = sel.energy_height(state.position[1], state.airspeed, g);
  return state;
}

/**
 * Solve the `.sel` `@` best-trim / 4-second lookahead ridge-soaring selection:
 * maximizes terminal specific energy height `E = y + V^2/(2g)` subject to `>= 16 m` terrain/water clearance.
 */
export function solveBestTrim(g, rhoRel) {
  const vTrim = sel.glide_v_trim(g, rhoRel);
  let bestV = vTrim, bestSink = Infinity;
  for (let i = 0; i <= 200; i++) {
    const v = 2 + (50 * i) / 200, s = sel.glide_sink(v, 0, g, rhoRel);
    if (s < bestSink) { bestSink = s; bestV = v; }
  }
  for (let step = 0.25; step > 1e-7; step *= 0.5) {
    for (const dir of [-1, 1]) {
      const v = clamp(bestV + dir * step, 2, 52), s = sel.glide_sink(v, 0, g, rhoRel);
      if (s < bestSink) { bestSink = s; bestV = v; }
    }
  }
  return { bank: 0, airspeed: bestV, sink: bestSink };
}

export function solveAutoSoar(craft, t, windFn, ground, water, law) {
  const g = Math.max(0.1, law.g), rho = Math.max(0.05, law.rhoRel);
  const vTrim = sel.glide_v_trim(g, rho);
  const floorAt = (x, z) => Math.max(ground.height(x, z), water ? water.surface(x, z) : 0);
  const sim = (bank, speed) => {
    const probe = {
      position: [...craft.position],
      heading: craft.heading,
      bank: craft.bank,
      pitch: craft.pitch,
      airspeed: craft.airspeed,
    };
    let minClear = probe.position[1] - floorAt(probe.position[0], probe.position[2]);
    const hDt = 0.5;
    for (let k = 0; k < 8; k++) {
      integrateGliderStep(probe, bank, speed, t + k * hDt, hDt, windFn, law, 0);
      const r = Math.hypot(probe.position[0], probe.position[2]);
      const boundaryPenalty = Math.max(0, r - 390) * 0.12;
      const clear = probe.position[1] - floorAt(probe.position[0], probe.position[2]) - boundaryPenalty;
      if (clear < minClear) minClear = clear;
    }
    return { bank, airspeed: speed, energy: probe.specificEnergy, clearance: minClear };
  };

  const banks = [-0.72, -0.48, -0.24, 0, 0.24, 0.48, 0.72];
  const speeds = [clamp(vTrim * 0.82, 5, 46), clamp(vTrim * 1.02, 6, 48), clamp(vTrim * 1.28, 8, 50)];
  let best = null;
  const better = (a, b) => {
    if (!b) return true;
    const ac = a.clearance >= 18, bc = b.clearance >= 18;
    if (ac !== bc) return ac;
    return ac ? a.energy > b.energy : a.clearance > b.clearance;
  };
  for (const b of banks) for (const sp of speeds) {
    const cand = sim(b, sp);
    if (better(cand, best)) best = cand;
  }
  for (let db = 0.14, dv = 2.0, iter = 0; iter < 4; iter++, db *= 0.5, dv *= 0.5) {
    for (const [ob, ov] of [[-db, 0], [db, 0], [0, -dv], [0, dv]]) {
      const cand = sim(clamp(best.bank + ob, -sel.glide_bank_max, sel.glide_bank_max), clamp(best.airspeed + ov, 5, 50));
      if (better(cand, best)) best = cand;
    }
  }
  return best;
}

/**
 * Advance the playable craft by `dt`.
 * `input`: `{ roll: -1..1, pitch: -1..1, boost: boolean }`.
 * When `craft.autoSoar` is true and no manual stick input is held, `@` selection guides the craft along ridge lift.
 */
export function stepCraft(craft, input, t, dt, air, ground, water, law, { cushion = true } = {}) {
  const manual = Math.abs(input.roll || 0) > 0.02 || Math.abs(input.pitch || 0) > 0.02;
  const vTrim = sel.glide_v_trim(law.g, law.rhoRel);
  let cmdBank, cmdSpeed;
  if (craft.autoSoar && !manual) {
    const pick = solveAutoSoar(craft, t, air.wind, ground, water, law);
    cmdBank = pick.bank;
    cmdSpeed = pick.airspeed;
  } else {
    cmdBank = clamp(input.roll || 0, -1, 1) * sel.glide_bank_max;
    // Pitch > 0 dives slightly to accelerate; pitch < 0 pulls up to trade speed for climb; neutral trims to best L/D
    const baseSpeed = manual ? craft.airspeed + (input.pitch || 0) * 14 * dt * 4 : clamp(vTrim * 1.02, 6, 42);
    cmdSpeed = (input.pitch || 0) !== 0
      ? clamp(craft.airspeed + (input.pitch || 0) * 11, 5, 50)
      : craft.airspeed + (clamp(vTrim * 1.02, 6, 42) - craft.airspeed) * Math.min(1, dt * 0.9);
  }
  const boost = input.boost ? 4.2 : 0;
  integrateGliderStep(craft, cmdBank, cmdSpeed, t, dt, air.wind, law, boost);

  if (cushion) {
    const surf = Math.max(ground.height(craft.position[0], craft.position[2]), water ? water.surface(craft.position[0], craft.position[2]) : 0);
    const minY = surf + 3.6;
    if (craft.position[1] < minY) {
      craft.position[1] = minY;
      craft.airspeed = Math.max(craft.airspeed, clamp(vTrim * 0.95, 6, 26));
      craft.pitch = Math.max(craft.pitch, 0.05);
      craft.specificEnergy = sel.energy_height(craft.position[1], craft.airspeed, law.g);
    }
    const r = Math.hypot(craft.position[0], craft.position[2]);
    if (r > 520) {
      const inward = Math.atan2(-craft.position[2], -craft.position[0]);
      const diff = Math.atan2(Math.sin(inward - craft.heading), Math.cos(inward - craft.heading));
      craft.heading += clamp(diff, -1.8 * dt, 1.8 * dt);
    }
  }
  return craft;
}

// ---- 6. Quadratic-Drag Wind-Relative Ballistic Meteors & Tracers (from island.sel) -------------

/**
 * Step a single ballistic projectile (`{ position: [x,y,z], velocity: [vx,vy,vz], dragK }`) by `dt`
 * using `island.sel`'s unconditionally dissipative `ballistic_vel` + trapezoidal position update.
 * When `dragK === 0` and `wind === 0`, reproduces Galileo's exact analytical parabola to `< 1e-13`.
 */
export function stepBallisticBody(body, t, dt, windFn, g) {
  const p = body.position, v = body.velocity, dragK = body.dragK ?? 0.0025;
  const SUB = dragK > 0 ? 8 : 1, h = dt / SUB, w = [0, 0, 0];
  for (let s = 0; s < SUB; s++) {
    const ts = t + s * h;
    const wa = windFn ? (windFn(p[0], p[1], p[2], ts, w) ?? w) : (w[0] = w[1] = w[2] = 0, w); w[0] = wa[0]; w[1] = wa[1]; w[2] = wa[2];
    const slip0 = Math.hypot(v[0] - w[0], v[1] - w[1], v[2] - w[2]);
    // Predictor half-step via sel.ballistic_vel to evaluate midpoint slip
    const vxm = sel.ballistic_vel(v[0], w[0], 0, slip0, dragK, 0.5 * h);
    const vym = sel.ballistic_vel(v[1], w[1], -g, slip0, dragK, 0.5 * h);
    const vzm = sel.ballistic_vel(v[2], w[2], 0, slip0, dragK, 0.5 * h);
    if (windFn) { const wb = windFn(p[0] + 0.5 * h * vxm, p[1] + 0.5 * h * vym, p[2] + 0.5 * h * vzm, ts + 0.5 * h, w) ?? w; w[0] = wb[0]; w[1] = wb[1]; w[2] = wb[2]; }
    const slipM = Math.hypot(vxm - w[0], vym - w[1], vzm - w[2]);
    const vx1 = sel.ballistic_vel(v[0], w[0], 0, slipM, dragK, h);
    const vy1 = sel.ballistic_vel(v[1], w[1], -g, slipM, dragK, h);
    const vz1 = sel.ballistic_vel(v[2], w[2], 0, slipM, dragK, h);
    p[0] += 0.5 * (v[0] + vx1) * h;
    p[1] += 0.5 * (v[1] + vy1) * h;
    p[2] += 0.5 * (v[2] + vz1) * h;
    v[0] = vx1; v[1] = vy1; v[2] = vz1;
  }
  return body;
}

export function stepProjectiles(projectiles, t, dt, air, ground, water, law, onImpact) {
  for (let i = projectiles.length - 1; i >= 0; i--) {
    const m = projectiles[i];
    const prev = [...m.position];
    stepBallisticBody(m, t, dt, air?.wind, law.g);
    m.age = (m.age ?? 0) + dt;
    m.trail?.push([...m.position]);
    if (m.trail && m.trail.length > 26) m.trail.shift();

    const floorY = (x, z) => Math.max(ground.height(x, z), water ? water.surface(x, z) : -Infinity);
    const over1 = m.position[1] - floorY(m.position[0], m.position[2]);
    if (over1 <= 0 || m.age > 14) {
      if (over1 <= 0) {
        // Bisect exact surface intersection along segment [prev, m.position]
        let lo = 0, hi = 1;
        for (let b = 0; b < 20; b++) {
          const mid = 0.5 * (lo + hi);
          const mx = prev[0] + (m.position[0] - prev[0]) * mid;
          const my = prev[1] + (m.position[1] - prev[1]) * mid;
          const mz = prev[2] + (m.position[2] - prev[2]) * mid;
          if (my > floorY(mx, mz)) lo = mid; else hi = mid;
        }
        const hx = clamp(prev[0] + (m.position[0] - prev[0]) * hi, -ISLAND_SIZE * 0.46, ISLAND_SIZE * 0.46);
        const hz = clamp(prev[2] + (m.position[2] - prev[2]) * hi, -ISLAND_SIZE * 0.46, ISLAND_SIZE * 0.46);
        const wasWet = Boolean(water?.isWet(hx, hz));
        const hy = floorY(hx, hz);
        if (m.kind !== "tracer") {
          const r = m.radius ?? law.craterRadius;
          const d = m.mode === "dam" ? -Math.abs(m.depth ?? law.craterDepth) : Math.abs(m.depth ?? law.craterDepth);
          ground.addImpulse(hx, hz, r, d);
          if (water && (wasWet || water.isWet(hx, hz))) {
            water.strike(hx, hz, r * 0.85, Math.min(3.4, Math.abs(d) * 0.36));
          }
        } else if (water && wasWet) {
          water.strike(hx, hz, 12, 0.9);
        }
        onImpact?.({ x: hx, y: hy, z: hz, wasWet, kind: m.kind ?? "meteor", mode: m.mode ?? "carve", radius: m.radius ?? law.craterRadius });
      }
      projectiles.splice(i, 1);
    }
  }
}

// ---- 7. Archimedes Buoyant & Hydro-Aerodynamic Floating Bodies (from island.sel) ---------------

export function createBuoy({ x, z, y, radius = 1.6, cWater = 3.4, cAir = 0.22, dampY = 3.8, kind = "buoy", hue = 0 } = {}) {
  return {
    position: [x, y, z],
    velocity: [0, 0, 0],
    radius,
    cWater,
    cAir,
    dampY,
    kind,
    hue,
    heading: 0,
    submerged: 0,
  };
}

/**
 * Step a floating buoy / skiff under coupled Archimedes buoyancy (`buoy_submerged`, `buoy_vy`),
 * shallow-water current drag (`water.flow`), and 3D wind drift (`air.wind`), plus gentle slope sliding on dry land.
 */
export function stepBuoyBody(buoy, t, dt, air, ground, water, law) {
  const p = buoy.position, v = buoy.velocity, g = Math.max(0.1, law.g);
  const bedY = ground.height(p[0], p[2]);
  const wet = water ? water.isWet(p[0], p[2]) : false;
  const waterY = wet ? water.surface(p[0], p[2]) : -1e6;
  const sub = wet ? sel.buoy_submerged(p[1], waterY, buoy.radius) : 0;
  buoy.submerged = sub;

  const flow = wet ? water.flow(p[0], p[2], [0, 0]) : [0, 0];
  const wind = air ? air.wind(p[0], Math.max(p[1], bedY) + 1.5, p[2], t, [0, 0, 0]) : [0, 0, 0];

  const vy1 = sel.buoy_vy(v[1], g, sub, law.buoyRatio ?? 2.0, buoy.dampY, dt);
  const vx1 = sel.buoy_vh(v[0], flow[0], wind[0], sub, buoy.cWater, buoy.cAir, dt);
  const vz1 = sel.buoy_vh(v[2], flow[1], wind[2], sub, buoy.cWater, buoy.cAir, dt);

  p[0] += 0.5 * (v[0] + vx1) * dt;
  p[1] += 0.5 * (v[1] + vy1) * dt;
  p[2] += 0.5 * (v[2] + vz1) * dt;
  v[0] = vx1; v[1] = vy1; v[2] = vz1;

  const floor = bedY + buoy.radius * 0.45;
  if (p[1] < floor) {
    p[1] = floor;
    if (v[1] < 0) v[1] = -0.25 * v[1];
    // Slide gently down steep dry ground into the lagoon/crater pool
    const gx = ground.gradX(p[0], p[2]), gz = ground.gradZ(p[0], p[2]);
    v[0] = (v[0] - g * gx * dt * 0.6) * Math.exp(-2.2 * dt);
    v[2] = (v[2] - g * gz * dt * 0.6) * Math.exp(-2.2 * dt);
  }
  const speedH = Math.hypot(v[0], v[2]);
  if (speedH > 0.08) {
    const targetH = Math.atan2(v[2], v[0]);
    const diff = Math.atan2(Math.sin(targetH - buoy.heading), Math.cos(targetH - buoy.heading));
    buoy.heading += diff * Math.min(1, dt * 3.5);
  } else if (Math.hypot(wind[0], wind[2]) > 0.2) {
    const windH = Math.atan2(wind[2], wind[0]);
    const diff = Math.atan2(Math.sin(windH - buoy.heading), Math.cos(windH - buoy.heading));
    buoy.heading += diff * Math.min(1, dt * 1.2);
  }
  p[0] = clamp(p[0], -ISLAND_SIZE * 0.47, ISLAND_SIZE * 0.47);
  p[2] = clamp(p[2], -ISLAND_SIZE * 0.47, ISLAND_SIZE * 0.47);
  return buoy;
}

export function stepBuoys(buoys, t, dt, air, ground, water, law) {
  for (const b of buoys) stepBuoyBody(b, t, dt, air, ground, water, law);
}
