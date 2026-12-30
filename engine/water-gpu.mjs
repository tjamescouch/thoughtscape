// Water stepped on the graphics card, for the picture only: a finer copy of the plain flow, and waves near a shore by
// the wave equation. The maths is sel/water.sel's. Neither has a surface, depth, flow or isWet, so nothing that decides
// an outcome can ask them. Moved from hair trigger's page, by the same author, MIT. No three.js in here.
import { glsl } from "./gen/water.glsl.mjs";
import { g } from "./gen/water.mjs";
import { swell } from "./water.mjs";

const REACH = 0.2;               // how much of a square the fastest wave of the plain flow may cross in a short step: the finer copy's are faster
const APART = 0.05;              // metres the finer copy's surface may be from the plain one's
const texts = (...names) => names.map((name) => glsl[name]).join("\n");

/**
 * Shader text that reads a sheet of water: a texture of cells x cells squares, each its depth, its two flows and its
 * ground, over size metres. waterLevel is the level that surface() of water-flow.mjs stands on: a dry square counts as
 * the level of the wet ones beside it, or as its ground if that is lower. some is how much of the place is wet.
 */
export const SHEET = `
${texts("dry")}
vec4 waterBlend(vec4 a, vec4 b, vec4 c, vec4 d, vec2 f) { return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
float waterLevel(vec4 a, vec4 b, vec4 c, vec4 d, vec2 f, out float some) {
  vec4 deep = vec4(a.x, b.x, c.x, d.x), bed = vec4(a.w, b.w, c.w, d.w), e = deep + bed, wet = step(water_dry, deep);
  vec4 share = vec4((1.0 - f.x) * (1.0 - f.y), f.x * (1.0 - f.y), (1.0 - f.x) * f.y, f.x * f.y);
  some = dot(wet, share);
  float all = dot(wet, vec4(1.0)), m = some > 0.0 ? dot(wet * e, share) / some : all > 0.0 ? dot(wet, e) / all : 1e6;
  return dot(mix(min(e, vec4(m)), e, wet), share);
}`;

function targetSize(cells, what) {
  if (cells !== 256 && cells !== 512) throw new RangeError(`${what} has 256 or 512 cells a side, not ${cells}`);
  return cells;
}

const FLOW = `
uniform sampler2D now, start;
uniform float ratio, w;
uniform vec4 sea, open;          // beyond -x, +x, -z, +z: its level, and whether there is one or a wall
${texts("dry", "film", "speed", "gentle", "above", "quick", "through", "push", "carried", "step_push", "bed_push", "stage")}
// a square as (depth, speed along the axis, speed across it, surface); beyond an edge a mirror or still water
vec4 square(ivec2 p, bool alongX) {
  int n = textureSize(now, 0).x, i = alongX ? p.x : p.y, side = (alongX ? 0 : 2) + (i < 0 ? 0 : 1);
  bool past = i < 0 || i >= n;
  int q = i < 0 ? -1 - i : i >= n ? 2 * n - 1 - i : i;
  if (past && open[side] > 0.5) {
    ivec2 edge = clamp(p, ivec2(0), ivec2(n - 1));
    float bed = texelFetch(now, edge, 0).w, h = max(0.0, sea[side] - bed);
    return vec4(h, 0.0, 0.0, h + bed);
  }
  if (alongX) p.x = q; else p.y = q;
  vec4 c = texelFetch(now, p, 0);
  vec2 v = vec2(water_speed(c.x, c.y), water_speed(c.x, c.z));
  if (!alongX) v = v.yx;
  return vec4(c.x, past ? -v.x : v.x, v.y, c.x + c.w);
}
vec4 half_(vec4 a, vec4 b, vec4 c) {
  if (min(a.x, min(b.x, c.x)) < water_film) return vec4(0.0);
  vec4 m = b - a, p = c - b;
  return 0.5 * vec4(water_gentle(m.x, p.x), water_gentle(m.y, p.y), water_gentle(m.z, p.z), water_gentle(m.w, p.w));
}
// through the face between l and r: water, the push that l feels, the push that r feels, and the sideways motion carried
vec4 face(vec4 l, vec4 r) {
  float bl = l.w - l.x, br = r.w - r.x, hl = water_above(l.x, l.w, bl, br), hr = water_above(r.x, r.w, bl, br);
  float a = water_quick(hl, l.y, hr, r.y), push = water_push(hl, l.y, hr, r.y, a);
  return vec4(water_through(hl, l.y, hr, r.y, a), push + water_step_push(l.x, hl), push + water_step_push(r.x, hr), water_carried(hl, l.y, l.z, hr, r.y, r.z, a));
}
// what leaves the square less what enters it: water, motion along the axis, motion across it
vec3 leaves(ivec2 p, bool alongX) {
  ivec2 s = alongX ? ivec2(1, 0) : ivec2(0, 1);
  vec4 a = square(p - 2 * s, alongX), b = square(p - s, alongX), c = square(p, alongX), d = square(p + s, alongX), e = square(p + 2 * s, alongX);
  vec4 sb = half_(a, b, c), sc = half_(b, c, d), sd = half_(c, d, e), low = face(b + sb, c - sc), high = face(c + sc, d - sd);
  return vec3(high.x - low.x, high.y - low.z + water_bed_push(c.x, 2.0 * sc.w, 2.0 * sc.x), high.w - low.w);
}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy);
  vec4 c = texelFetch(now, p, 0), c0 = texelFetch(start, p, 0);
  vec3 x = leaves(p, true), z = leaves(p, false), gone = vec3(x.x + z.x, x.y + z.z, x.z + z.y);
  result = vec4(max(0.0, water_stage(c0.x, c.x, gone.x, ratio, w)), water_stage(c0.y, c.y, gone.y, ratio, w), water_stage(c0.z, c.z, gone.z, ratio, w), c.w);
}`;

// The bed's drag. Then back toward the plain flow: not at all where the surfaces are within half of apart, wholly where
// they are apart or more, and ever harder between. Were it all at once, a square would drift off and snap back several
// times a second, and the sun's glints would flash with it.
const SETTLE = `
uniform sampler2D now, plain;
uniform float dt, drag, apart;
${SHEET}
${texts("speed")}
void main() {
  vec4 c = texelFetch(now, ivec2(gl_FragCoord.xy), 0);
  float h = c.x, fast = length(vec2(water_speed(h, c.y), water_speed(h, c.z)));
  c.yz = h < water_dry ? vec2(0.0) : c.yz / (1.0 + dt * drag * fast / h);
  int n = textureSize(plain, 0).x;
  vec2 g = clamp(gl_FragCoord.xy / float(textureSize(now, 0).x) * float(n) - 0.5, vec2(0.0), vec2(n - 1)), f = g - min(floor(g), vec2(n - 2));
  ivec2 i = ivec2(g - f + 0.5);
  vec4 p = texelFetch(plain, i, 0), q = texelFetch(plain, i + ivec2(1, 0), 0), r = texelFetch(plain, i + ivec2(0, 1), 0), s = texelFetch(plain, i + ivec2(1, 1), 0);
  float some, level = waterLevel(p, q, r, s, f, some), wet = some > 0.0 ? max(0.0, level - c.w) : 0.0;
  float off = abs(wet - c.x), back = off >= apart ? 1.0 : smoothstep(0.5 * apart, apart, off);
  if (back > 0.0) {
    vec4 m = waterBlend(p, q, r, s, f);
    vec2 run = m.x > water_dry && wet > water_dry ? m.yz / m.x : vec2(0.0), own = c.x > water_dry ? c.yz / c.x : run;
    c.x = mix(c.x, wet, back);
    c.yz = mix(own, run, back) * c.x;
  }
  result = c;
}`;

const ACT = `
uniform sampler2D now;
uniform vec4 place;              // x, z, radius, and metres added in the middle, or pressed down
uniform float size;
uniform bool striking;
${texts("dry", "heap", "dent")}
void main() {
  vec4 c = texelFetch(now, ivec2(gl_FragCoord.xy), 0);
  vec2 o = ((gl_FragCoord.xy / float(textureSize(now, 0).x) - 0.5) * size - place.xy) / place.z;
  float r2 = dot(o, o), was = c.x, h = max(0.0, was + place.w * (striking ? (was < water_dry ? 0.0 : -water_dent(r2)) : water_heap(r2)));
  if (h < was) c.yz *= h / was;
  c.x = h;
  result = c;
}`;

const REBED = `
uniform sampler2D now, bed;
void main() { ivec2 p = ivec2(gl_FragCoord.xy); result = vec4(texelFetch(now, p, 0).xyz, texelFetch(bed, p, 0).x); }`;
const COPY = "uniform sampler2D now;\nvoid main() { result = texelFetch(now, ivec2(gl_FragCoord.xy), 0); }";

const EVERYWHERE = [[-Infinity, -Infinity, Infinity, Infinity]];

/** The ground at the middles of the squares, sampled again only where it has changed. */
function groundSampler(ground, size, cells) {
  const heights = new Float32Array(cells * cells * 4), wide = size / cells, at = (i) => (i + 0.5) * wide - size / 2;
  let seen;
  return {
    heights,
    /** Says whether anything had changed. */
    refresh() {
      const { version } = ground;
      if (version !== undefined && version === seen) return false;
      const places = (seen === undefined || version === undefined ? null : ground.changedSince?.(seen)) ?? EVERYWHERE;
      const first = (v) => Math.max(0, Math.ceil((v + size / 2) / wide - 0.5)), last = (v) => Math.min(cells - 1, Math.floor((v + size / 2) / wide - 0.5));
      for (const [x0, z0, x1, z1] of places) for (let j = first(z0); j <= last(z1); j++) for (let i = first(x0); i <= last(x1); i++) heights[(j * cells + i) * 4] = ground.height(at(i), at(j));
      seen = version;
      return true;
    },
  };
}

/**
 * A part, of phase water, that repeats flow, of makeFlow, on finer squares: its ground, its edges, what is added to it
 * and what strikes it. It starts from flow, again after a pause, and is drawn back to it at any square where the two
 * surfaces come near to 5 cm apart. before and after are its last two steps, as SHEET reads them. Add it to a world as visual.
 */
export function makeFlowPicture(gpu, flow, { cells = 256 } = {}) {
  targetSize(cells, "a flow's picture");
  if (typeof flow?.since !== "function") throw new TypeError("a flow's picture needs a flow, as makeFlow gives");
  const { size, ground } = flow, bed = groundSampler(ground, size, cells), coarse = new Float32Array(flow.cells ** 2 * 4);
  let on = true, own = null, seenSteps = -1, seenActions = 0, state;

  function build() {
    const target = () => gpu.target(cells, cells);
    own = {
      programs: Object.fromEntries(Object.entries({ flow: FLOW, settle: SETTLE, act: ACT, rebed: REBED, copy: COPY }).map(([k, v]) => [k, gpu.program(v)])),
      plain: gpu.target(flow.cells, flow.cells), bed: target(), before: target(), after: target(), spare: [target(), target()],
    };
    seenSteps = -1;
  }
  function free() {
    if (!own) return;
    for (const p of Object.values(own.programs)) p.dispose();
    for (const t of [own.plain, own.bed, own.before, own.after, ...own.spare]) t.dispose();
    own = null;
  }
  /** Run a program on the newest state and make its result the newest. */
  function pass(name, inputs) {
    const to = own.spare.pop();
    gpu.run(own.programs[name], to, { now: own.after, ...inputs });
    own.spare.unshift(own.after);
    own.after = to;
  }
  function readPlain() {
    state = flow.state(state);
    const { depth, flowX, flowZ, heights } = state;
    let most = 0;
    for (let k = 0; k < depth.length; k++) {
      const h = depth[k];
      coarse[k * 4] = h; coarse[k * 4 + 1] = flowX[k]; coarse[k * 4 + 2] = flowZ[k]; coarse[k * 4 + 3] = heights[k];
      if (h > 0.001) most = Math.max(most, Math.max(Math.abs(flowX[k]), Math.abs(flowZ[k])) / h + Math.sqrt(g * h));
    }
    own.plain.write(coarse);
    return most;
  }
  const settle = (dt, apart) => pass("settle", { plain: own.plain, dt, drag: flow.drag, apart });
  function rebed() {
    if (!bed.refresh() && seenSteps >= 0) return;
    own.bed.write(bed.heights);
    pass("rebed", { bed: own.bed });
  }

  /** Take the plain flow as it is now. */
  function begin() {
    readPlain();
    if (cells === flow.cells) { own.after.write(coarse); bed.refresh(); own.bed.write(bed.heights); } else { rebed(); settle(0, -1); }
    gpu.run(own.programs.copy, own.before, { now: own.after });
    seenSteps = flow.steps;
    seenActions = flow.since(Infinity).actions;
  }

  build();
  begin();
  return {
    phase: "water",
    size, cells,
    get before() { return own?.before; },
    get after() { return own?.after; },
    step(t, dt) {
      const due = flow.steps - seenSteps;
      if (due === 0) return;                                                  // by its name it goes before the flow: a step behind
      const { actions, done } = flow.since(seenActions);
      if (due !== 1 || !done) return begin();
      seenSteps = flow.steps; seenActions = actions;

      const old = own.before;                                                 // the last state is kept, and written on no more
      gpu.run(own.programs.copy, old, { now: own.after });
      rebed();
      for (const { what, x, z, radius, volume, push } of done) {
        pass("act", { size, striking: what === "strike", place: [x, z, radius, what === "strike" ? push : volume / (Math.PI * radius * radius / 3)] });
      }
      const wide = size / cells, levels = Object.values(flow.edgeLevels()), open = levels.map((v) => Number(v !== null)), sea = levels.map((v) => v ?? 0);
      const parts = Math.max(1, Math.ceil(dt * readPlain() / (REACH * wide))), ratio = dt / parts / wide;
      for (let n = 0; n < parts; n++) {
        const [to, once] = own.spare, first = own.after;
        gpu.run(own.programs.flow, once, { now: first, start: first, ratio, w: 0, sea, open });
        gpu.run(own.programs.flow, to, { now: once, start: first, ratio, w: 0.5, sea, open });
        own.after = to; own.spare = [once, first];
      }
      settle(dt, APART);
    },
    setOn(now) {
      if (now === on) return;
      on = now;
      if (on) { build(); begin(); } else free();
    },
    dispose: free,
  };
}

const WAVES = `
uniform sampler2D now, bed, edge;
uniform float level, inv_dx2, dt;
${texts("wave_c2", "wave_step")}
void main() {
  ivec2 p = ivec2(gl_FragCoord.xy), n = textureSize(now, 0) - 1;
  vec4 c = texelFetch(now, p, 0);
  if (p.x == 0 || p.y == 0 || p.x == n.x || p.y == n.y) {                      // the swell comes in at the edge
    result = vec4(texelFetch(edge, ivec2(p.x == 0 ? p.y : p.x == n.x ? p.y : p.x, p.x == 0 ? 0 : p.x == n.x ? 1 : p.y == 0 ? 2 : 3), 0).x, c.x, c.zw);
    return;
  }
  ivec2 N = p + ivec2(0, 1), S = p - ivec2(0, 1), E = p + ivec2(1, 0), W = p - ivec2(1, 0);
  float deep = level - texelFetch(bed, p, 0).x;
  float u = water_wave_step(c.x, c.y, texelFetch(now, N, 0).x, texelFetch(now, S, 0).x, texelFetch(now, E, 0).x, texelFetch(now, W, 0).x,
    water_wave_c2(deep), water_wave_c2(level - texelFetch(bed, N, 0).x), water_wave_c2(level - texelFetch(bed, S, 0).x), water_wave_c2(level - texelFetch(bed, E, 0).x), water_wave_c2(level - texelFetch(bed, W, 0).x),
    inv_dx2, dt, dt * mix(0.05, 3.0, 1.0 - smoothstep(0.0, 1.5, deep)), 0.0);  // waves die down slowly, and quickly on the shore
  result = vec4(u, c.x, 0.0, 0.0);
}`;

/**
 * A part, of phase water, that steps waves near the shore of sea, of makeSwellSea, by the wave equation, on 256 or 512
 * squares a side over size metres about the origin. The swell comes in at the edge, slows over the shallows and is
 * thrown back by the land. before and after hold the height above still sea at its last two steps, in x.
 */
export function makeWaves(gpu, { sea, size, cells = 256 } = {}) {
  targetSize(cells, "a sheet of waves");
  if (!(size > 0 && size < Infinity)) throw new RangeError(`the waves' size must be metres above 0, not ${size}`);
  if (!sea?.ground || !Number.isFinite(sea.w0)) throw new TypeError("waves need a sea, as makeSwellSea gives");
  const { ground, level, w0, wz0 } = sea, bed = groundSampler(ground, size, cells), wide = size / cells, at = (i) => (i + 0.5) * wide - size / 2;
  const edges = new Float32Array(cells * 4 * 4);
  let own = null, kept = null, fastest = 0;

  function build() {
    const target = () => gpu.target(cells, cells);
    own = { waves: gpu.program(WAVES), copy: gpu.program(COPY), edge: gpu.target(cells, 4), bed: target(), before: target(), after: target(), spare: target() };
    own.bed.write(bed.heights);
  }
  function free() {
    if (!own) return;
    for (const t of Object.values(own)) t.dispose();
    own = null;
  }
  function measure() {
    let deepest = 0;
    for (let k = 0; k < bed.heights.length; k += 4) deepest = Math.max(deepest, level - bed.heights[k]);
    fastest = Math.sqrt(g * (deepest + 0.1));
  }
  function comeIn(t) {
    for (let i = 0; i < cells; i++) for (const [row, x, z] of [[0, at(0), at(i)], [1, at(cells - 1), at(i)], [2, at(i), at(0)], [3, at(i), at(cells - 1)]]) edges[(row * cells + i) * 4] = swell(x, z, t, w0, wz0);
    own.edge.write(edges);
  }

  bed.refresh();
  measure();
  build();
  const first = new Float32Array(cells * cells * 4);
  for (let j = 0, k = 0; j < cells; j++) for (let i = 0; i < cells; i++, k += 4) if (bed.heights[k] < level) first[k] = first[k + 1] = swell(at(i), at(j), sea.now, w0, wz0);
  own.before.write(first);
  own.after.write(first);

  return {
    phase: "water",
    size, cells, waves: true,
    get before() { return own?.before; },
    get after() { return own?.after; },
    step(t, dt) {
      if (bed.refresh()) { own.bed.write(bed.heights); measure(); }
      const parts = Math.max(1, Math.ceil(dt * fastest / (0.6 * wide)));       // it is steady below 0.7
      comeIn(t + dt);
      gpu.run(own.copy, own.before, { now: own.after });
      for (let n = 0; n < parts; n++) {
        gpu.run(own.waves, own.spare, { now: own.after, bed: own.bed, edge: own.edge, level, inv_dx2: 1 / (wide * wide), dt: dt / parts });
        [own.after, own.spare] = [own.spare, own.after];
      }
    },
    setOn(on) {
      if (!on && own) { kept = [own.before.read(), own.after.read()]; free(); }
      if (on && !own) { build(); own.before.write(kept[0]); own.after.write(kept[1]); kept = null; }
    },
    dispose() { free(); kept = null; },
  };
}
