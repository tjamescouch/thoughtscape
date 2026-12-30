// Light, smoke and debris: a world part that shows what others tell it of. Smoke goes with the shared wind and lies over
// the shared ground. Nothing here decides an outcome. The curves are in sel/effects.sel.
//
// Nothing flashes more than twice a second, wherever it is and however much is asked for at once: a fire brightens once,
// softly, and one that follows another within GAP is drawn as some smoke with hardly any light.
import * as THREE from "three";
import * as s from "./gen/effects.mjs";

// How many puffs of smoke each effect may have at once. While all are in use no more are made: one that went while it
// could be seen would flicker.
const PUFFS = { blast: 360, burst: 60, mushroom: 330, steam: 150, smoke: 440, dressCrater: 240 };
const SPARKS = 160, BEAMS = 16, TRAILS = 24, POINTS = 640, RINGS = 6, GLOWS = 6, MARKS = 24, SMOULDER = 6, SHAKES = 4;
const NAMES = ["blast", "burst", "mushroom", "beam", "shake", "steam", "smoke", "trail", "showPieces", "dressCrater", "glow", "rotor"];
const GAP = 1, HARDLY = 0.12;                                // seconds from one bright fire to the next, and how bright one between is
const ASK = 8;                                               // each puff asks the wind every eighth step, an eighth of them in each
const EMBERS = 40;                                           // seconds that a crater smoulders

const clip = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + k * (b - a);
const numbers = (what, ...values) => { for (const v of values.flat()) if (!Number.isFinite(v)) throw new TypeError(`${what} must be numbers, not ${v}`); };
const place = (what, at) => { if (!(at?.length >= 3)) throw new TypeError(`${what} needs a place, [x, y, z]`); numbers(`${what}'s place`, at[0], at[1], at[2]); return [at[0], at[1], at[2]]; };
const above0 = (what, v) => { if (!(v > 0 && v < Infinity)) throw new RangeError(`${what} must be above 0, not ${v}`); return v; };

/**
 * wind(x, y, z, t, out) and ground are the shared ones, and random the part's own. calm is for whoever asks for less motion:
 * fires hardly light up, there are no sparks, and the camera does not shake.
 */
export function makeEffects(stage, { wind, ground, random, calm = false }) {
  const streams = Object.fromEntries(NAMES.map((n) => [n, random.stream(n)])), on = Object.fromEntries(NAMES.map((n) => [n, true]));
  const w = [0, 0, 0];
  let clock = 0, steps = 0, drawn = true, made = null;

  // ---- who may light up ----
  const lit = { fire: -Infinity, beam: -Infinity };
  function brightness(what) {
    if (clock - lit[what] < GAP) return HARDLY;
    lit[what] = clock;
    return calm ? 0.3 : 1;
  }

  // ---- puffs: soft balls of smoke, steam, dust and fire ----
  const total = Object.values(PUFFS).reduce((a, b) => a + b, 0), pools = {};
  { let from = 0; for (const [name, size] of Object.entries(PUFFS)) { pools[name] = { from, size, next: 0, until: -Infinity }; from += size; } }
  const puffs = Array.from({ length: total }, () => null);

  /** One puff: how is where it goes besides with the wind. It gives [x, y, z] from its centre, for its age. */
  function puff(name, { at, velocity = [0, 0, 0], size, life, tint, thick = 0.8, heat = null, soak = 1.6, lift = 0, how = null, seen = s.puff_seen, grown = s.puff_grown }) {
    const pool = pools[name], i = pool.from + pool.next, range = streams[name].range, seed = range(0, 1), turn = range(-0.25, 0.25);
    if (puffs[i] && clock - puffs[i].born < 0.9 * puffs[i].life) return;
    pool.next = (pool.next + 1) % pool.size;
    pool.until = Math.max(pool.until, clock + life);
    puffs[i] = { name, centre: [...at], velocity: [...velocity], air: null, was: [...at], now: [...at], size, life, born: clock, tint, thick: calm ? 0.4 * thick : thick, heat, soak, lift, how, seen, grown, seed, turn };
    const p = puffs[i];
    if (how) { how(0, p.now); for (let k = 0; k < 3; k++) p.was[k] = p.now[k] += p.centre[k]; }
  }
  const away = [0, 0, 0];
  function stepPuffs(t, dt) {
    for (const pool of Object.values(pools)) {
      if (pool.until < t) continue;                          // all of them are gone
      for (let i = pool.from; i < pool.from + pool.size; i++) {
        const p = puffs[i];
        if (!p) continue;
        const age = t + dt - p.born;
        if (age >= p.life + dt) { puffs[i] = null; continue; }
        const c = p.centre;
        if (!p.air || (i + steps) % ASK === 0) {
          p.air = wind(p.now[0], p.now[1], p.now[2], t, p.air ?? [0, 0, 0]);
          p.floor = ground.height(p.now[0], p.now[2]) + 0.35 * p.size * p.grown(age / p.life);
        }
        for (let k = 0; k < 3; k++) {
          p.velocity[k] = s.carried(p.velocity[k], p.air[k] + (k === 1 ? p.lift : 0), p.soak, dt);
          c[k] += p.velocity[k] * dt;
          p.was[k] = p.now[k];
        }
        if (p.how) p.how(age, away); else away.fill(0);
        for (let k = 0; k < 3; k++) p.now[k] = c[k] + away[k];
        if (p.now[1] < p.floor) { if (!p.how) c[1] += p.floor - p.now[1]; p.now[1] = p.floor; }
      }
    }
  }

  // ---- what lasts a moment: sparks, beams, rings, light on the ground, shakes ----
  let sparks = [], beams = [], rings = [], glares = [], shakes = [];
  const shaken = [0, 0, 0];
  const add = (list, item, most) => { list.push(item); if (list.length > most) list.shift(); };
  const direction = (range, up = -1) => { const y = range(up, 1), a = range(0, 2 * Math.PI), r = Math.sqrt(1 - y * y); return [r * Math.cos(a), y, r * Math.sin(a)]; };

  function sparkle(name, at, size, count, bright, up) {
    if (calm) return;
    const { range } = streams[name];
    for (let i = 0; i < count; i++) {
      const way = direction(range, up), fast = size * range(2.2, 4.6);
      add(sparks, { name, from: at, velocity: way.map((v) => v * fast), wide: 0.018 * size, born: clock, life: range(0.5, 1.15), bright: 0.8 * bright }, SPARKS);
    }
  }
  const sparkAt = (p, age, out) => { const k = (1 - Math.exp(-1.4 * age)) / 1.4; for (let i = 0; i < 3; i++) out[i] = p.from[i] + p.velocity[i] * k; out[1] -= 4.9 * age * age; return out; };

  // ---- the actions ----
  const FIRE = [0.10, 0.085, 0.075], DUST = [0.33, 0.28, 0.22], STEAM = [0.86, 0.88, 0.9], SMOKE = [0.13, 0.125, 0.125];
  const parts = {
    blast(at, size) {
      at = place("blast", at); above0("a blast's size", size);
      const { range } = streams.blast, k = size / s.blast_size, bright = brightness("fire"), whole = bright > HARDLY;
      for (let i = 0; i < (whole ? 26 : 7); i++) {
        const way = direction(range, -0.15), reach = range(0.25, 0.8) * k;
        puff("blast", { at, size: size * range(0.4, 0.66), life: range(3.2, 5.6), tint: FIRE.map((v) => v * range(0.8, 1.5)), lift: range(0.35, 0.75) * Math.sqrt(size), soak: 1.1,
          heat: (age) => bright * s.blast_light(age), how: (age, out) => { const r = reach * s.blast_core(clip(age / s.blast_time)); for (let j = 0; j < 3; j++) out[j] = way[j] * r; } });
      }
      if (!whole) return;
      for (let i = 0; i < 18; i++) {                         // dust, thrown out along the ground
        const a = 2 * Math.PI * (i + range(-0.4, 0.4)) / 18, x = Math.cos(a), z = Math.sin(a), reach = range(0.7, 1) * k;
        puff("blast", { at, size: size * range(0.3, 0.5), life: range(2, 3.4), tint: DUST, thick: 0.5, lift: 0.4, soak: 0.9,
          how: (age, out) => { const r = reach * s.blast_ring(clip(age / s.blast_time)); out[0] = x * r; out[1] = 0; out[2] = z * r; } });
      }
      add(rings, { name: "blast", at, k, born: clock, life: s.blast_time, flat: true, strength: 0.3 }, RINGS);
      add(glares, { name: "blast", at, wide: 4.5 * size, born: clock, bright, fresh: true }, 3);
      sparkle("blast", at, size, 14, bright, 0.05);
    },
    burst(at, size) {
      at = place("burst", at); above0("a burst's size", size);
      const { range } = streams.burst, bright = brightness("fire");
      if (bright === HARDLY) { puff("burst", { at, size: 0.5 * size, life: 1.8, tint: [0.5, 0.49, 0.48], thick: 0.35, soak: 2 }); return; }
      for (let i = 0; i < 5; i++) puff("burst", { at, size: size * range(0.3, 0.5), life: range(1.1, 2), tint: [0.5, 0.49, 0.48], thick: 0.45, velocity: direction(range).map((v) => v * size * 0.7), soak: 2, heat: (age) => 0.7 * bright * s.blast_light(1.6 * age) });
      add(rings, { name: "burst", at, k: size / 16.7, born: clock, life: 1.1, flat: false, strength: 0.4 * bright }, RINGS);
      sparkle("burst", at, size, 16, bright, -1);
    },
    mushroom(at, size) {
      at = place("mushroom", at); above0("a mushroom cloud's size", size);
      const { range } = streams.mushroom, k = size / s.mushroom_top, bright = brightness("fire"), life = s.mushroom_time;
      const cloud = { at, life, soak: 0.7, seen: (u) => clip(u * 30) * s.mushroom_seen(u), grown: () => 1 };
      for (let i = 0; i < 84; i++) {                         // the cap: a ring that rolls over itself
        const a = range(0, 2 * Math.PI), roll = range(0, 2 * Math.PI), tube = range(0.2, 0.5), x = Math.cos(a), z = Math.sin(a), inside = i % 3 === 0;
        puff("mushroom", { ...cloud, size: k * range(17, 25), tint: FIRE.map((v) => v * range(1.1, 2.4)), thick: 0.85, heat: (age) => bright * (inside ? 0.95 : 0.6) * s.mushroom_heat(age),
          how: (age, out) => { const u = age / life, r = k * s.cap_radius(u), turned = roll - 1.1 * age, over = r * (inside ? 0.35 : 0.62) + r * tube * Math.cos(turned); out[0] = x * over; out[1] = k * s.cap_height(u) + 0.55 * r * tube * Math.sin(turned) - 0.2 * r; out[2] = z * over; } });
      }
      for (let i = 0; i < 40; i++) {                         // the stem
        const a = range(0, 2 * Math.PI), up = (i + 0.5) / 40, out_ = range(0.1, 0.8), x = Math.cos(a) * out_, z = Math.sin(a) * out_;
        puff("mushroom", { ...cloud, size: k * range(9, 15), tint: FIRE.map((v) => v * range(1.1, 2.1)), heat: (age) => 0.55 * bright * up * s.mushroom_heat(age),
          how: (age, out) => { const u = age / life, r = k * s.stem_radius(u) * (1 + 0.8 * (1 - up) ** 6); out[0] = x * r; out[1] = up * k * s.cap_height(u); out[2] = z * r; } });
      }
      for (let i = 0; i < 40; i++) {                         // dust drawn in along the ground
        const a = range(0, 2 * Math.PI), far = range(20, 62), x = Math.cos(a), z = Math.sin(a);
        puff("mushroom", { ...cloud, size: k * range(9, 16), tint: DUST, thick: 0.55, how: (age, out) => { const r = k * far * (0.35 + 0.65 * s.mushroom_rise(age / life)); out[0] = x * r; out[1] = 0; out[2] = z * r; } });
      }
      add(rings, { name: "mushroom", at, k: 7 * k, born: clock, life: 2.6, flat: true, strength: 0.3 }, RINGS);
      add(glares, { name: "mushroom", at, wide: 1.1 * size, born: clock, bright: 0.8 * bright, fresh: true, slow: 3 }, 3);
    },
    beam(from, to, seconds) {
      above0("a beam's seconds", seconds);
      add(beams, { from: place("beam", from), to: place("beam", to), seconds, born: clock, bright: mix(0.2, 0.8, brightness("beam")) }, BEAMS);
    },
    shake(at, strength) {
      at = place("shake", at); above0("a shake's strength", strength);
      if (!calm) add(shakes, { at, strength, born: clock }, SHAKES);
    },
  };

  // ---- the effects that last until they are stopped ----
  const lasting = new Set();
  const keep = (name, item) => { const one = { name, born: clock, owed: 0, ...item }; lasting.add(one); return { stop() { if (one.stop) one.stop(); else lasting.delete(one); } }; };
  /** Calls make as often a second as rate says. */
  function emit(one, rate, dt, make) { one.owed += rate * dt; while (one.owed >= 1) { one.owed -= 1; make(); } }

  parts.steam = (at, rate) => {
    place("steam", at); above0("steam's rate", rate);
    const { range } = streams.steam;
    return keep("steam", { step(t, dt) { emit(this, rate, dt, () => puff("steam", { at: [at[0], at[1], at[2]], velocity: [range(-0.4, 0.4), range(4, 6), range(-0.4, 0.4)], size: range(2.6, 4.2), life: range(4, 6), tint: STEAM, thick: 0.6, lift: 2.2, soak: 0.6 })); } });
  };
  // many thin puffs and not a few thick ones, which would darken what is behind them one after another, and flicker
  const smoking = (name, at, size, rate, thick) => (one, dt) => {
    const { range } = streams[name];
    emit(one, rate, dt, () => puff(name, { at: [at[0] + range(-0.2, 0.2) * size, at[1], at[2] + range(-0.2, 0.2) * size], velocity: [0, range(1, 2), 0], size: size * range(0.8, 1.25), life: range(4.5, 7), tint: SMOKE.map((v) => v * range(0.8, 1.5)), thick: calm ? 0.45 * thick : thick, lift: range(1.4, 2.2), soak: 1 }));
  };
  parts.smoke = (at, size, seconds) => {
    place("smoke", at); above0("smoke's size", size); above0("smoke's seconds", seconds);
    const more = smoking("smoke", at, 1.5 * size, 18, 0.4);
    return keep("smoke", { step(t, dt) { if (t - this.born >= seconds) lasting.delete(this); else more(this, dt); } });
  };

  // a trail is a row of points; the pieces between them are drawn from a ring of places on the card
  const freeTrails = Array.from({ length: TRAILS }, (_, i) => i);
  parts.trail = (position, seconds) => {
    place("trail", position); above0("a trail's seconds", seconds);
    const slot = freeTrails.shift();
    if (slot === undefined) return { stop() {} };            // all are taken
    const one = { slot, seconds, every: seconds / (POINTS - 40), last: [...position], lastAt: clock, was: [...position], now: [...position], next: 0, rows: [], ended: Infinity, at: clock,
      step(t, dt) {
        if (t >= this.ended + seconds) { lasting.delete(this); freeTrails.push(slot); this.rows = []; wipe(slot); return; }
        if (t >= this.ended) return;
        for (let k = 0; k < 3; k++) { this.was[k] = this.now[k]; this.now[k] = position[k]; }
        if (t - this.at > 1.5 * dt) { this.was = [...this.now]; this.last = [...this.now]; this.lastAt = t; }      // it was off meanwhile: no line across
        this.at = t + dt;
        if (t + dt - this.lastAt >= this.every && Math.hypot(...this.now.map((v, k) => v - this.last[k])) > 0.02) this.mark(t + dt);
      },
      mark(t) {
        const at = slot * POINTS + this.next, row = [...this.last, this.lastAt, ...this.now, t, seconds];
        this.rows[this.next] = row;
        this.next = (this.next + 1) % POINTS;
        this.last = [...this.now]; this.lastAt = t;
        putTrail(at, row);
      },
      stop() { if (this.ended === Infinity) this.ended = clock; },
    };
    return keep("trail", one);
  };

  parts.showPieces = (pieces) => {
    if (!(pieces?.count > 0) || !(pieces.position?.length >= 3 * pieces.count)) throw new TypeError("showPieces needs pieces: { count, position, velocity, landed }");
    const n = pieces.count, { range } = streams.showPieces, size = Float64Array.from({ length: n }, (_, i) => pieces.size?.[i] ?? range(0.35, 0.8));
    const one = { pieces, size, was: Float64Array.from(pieces.position), now: Float64Array.from(pieces.position), axis: Array.from({ length: n }, () => new THREE.Vector3(...direction(range))), squash: Array.from({ length: n }, () => [range(0.7, 1.2), range(0.6, 1), range(0.7, 1.2)]),
      turnWas: new Float64Array(n), turn: Float64Array.from({ length: n }, () => range(0, 6)), ended: Infinity, dirty: true, still: false,
      step(t, dt) {
        if (t >= this.ended + 1) { lasting.delete(this); this.drop(); return; }
        let moved = false;
        for (let i = 0; i < n; i++) {
          this.turnWas[i] = this.turn[i];
          for (let k = 3 * i; k < 3 * i + 3; k++) { this.was[k] = this.now[k]; this.now[k] = pieces.position[k]; moved ||= this.was[k] !== this.now[k]; }
          if (!pieces.landed?.[i]) this.turn[i] += 0.35 * Math.min(25, Math.hypot(pieces.velocity[3 * i], pieces.velocity[3 * i + 1], pieces.velocity[3 * i + 2])) * dt / size[i];
        }
        this.still = !moved && this.ended === Infinity;
        if (!this.still) this.dirty = true;
      },
      stop() { if (this.ended === Infinity) this.ended = clock; },
      drop() { if (this.mesh) { made?.group.remove(this.mesh); this.mesh.dispose(); this.mesh = null; } } };
    one.turnWas.set(one.turn);
    return keep("showPieces", one);
  };

  let marks = [];                                            // the craters' burnt marks, the newest last
  parts.dressCrater = (x, z, radius, depth) => {
    numbers("a crater's place", x, z); above0("a crater's radius", radius); numbers("a crater's depth", depth);
    const at = [x, ground.height(x, z), z], mark = { at, radius, born: clock, seed: streams.dressCrater.range(0, 1), smoke: smoking("dressCrater", at, 0.13 * radius + 0.6, 6, 0.2), owed: 0, version: ground.version, mesh: null };
    marks.push(mark);
    const gone = (m) => { marks = marks.filter((o) => o !== m); drop(m); };
    if (marks.length > MARKS) gone(marks[0]);
    return { stop: () => gone(mark) };
  };
  const smoulders = (i, t) => i >= marks.length - SMOULDER && t - marks[i].born < EMBERS;

  parts.glow = (object, velocity) => {
    if (!object?.position) throw new TypeError("glow needs an object with a position");
    const speed = () => Math.hypot(velocity[0], velocity[1], velocity[2]);
    return keep("glow", { object, was: s.glow(speed()), now: s.glow(speed()), step() { this.was = this.now; this.now = mix(this.now, s.glow(speed()), 0.1); } });
  };
  parts.rotor = (object, at, radius) => {
    if (!object?.rotation) throw new TypeError("rotor needs an object to turn");
    place("rotor", at); above0("a rotor's radius", radius);
    object.rotation.order = "YXZ";
    let yaw = object.rotation.y, spin = object.rotation.z;
    return keep("rotor", { object, was: [yaw, spin], now: [yaw, spin], step(t, dt) {
      wind(at[0], at[1], at[2], t, w);
      const speed = Math.hypot(w[0], w[2]);
      if (speed > 1e-3) { const left = Math.atan2(-w[0], -w[2]) - yaw; yaw += Math.atan2(Math.sin(left), Math.cos(left)) * s.rotor_turns(dt); }
      spin -= (calm ? 0.4 : 1) * s.rotor_spin(speed, radius) * dt;
      this.was = this.now; this.now = [yaw, spin];
    } });
  };

  // ---- what is on the card ----
  const instanced = (count, sizes) => {
    const g = new THREE.InstancedBufferGeometry(), a = {};
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [name, size] of Object.entries(sizes)) g.setAttribute(name, a[name] = new THREE.InstancedBufferAttribute(new Float32Array(count * size), size).setUsage(THREE.DynamicDrawUsage));
    g.instanceCount = 0;
    return { g, a };
  };
  const sent = (attributes, count) => { for (const a of Object.values(attributes)) { a.clearUpdateRanges(); a.addUpdateRange(0, count * a.itemSize); a.needsUpdate = true; } };

  function build() {
    const group = new THREE.Group(), things = [], own = (thing) => { things.push(thing); return thing; };
    group.name = "effects";
    group.visible = drawn;
    const { next } = random.stream("noise"), N = 64, grain = new Float32Array(N * N);
    for (let cells = 4, much = 0.5; cells <= 32; cells *= 2, much /= 2) {
      const at = Float32Array.from({ length: cells * cells }, next), soft = (v) => v * v * (3 - 2 * v);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = x * cells / N, v = y * cells / N, i = Math.floor(u), j = Math.floor(v), a = soft(u - i), b = soft(v - j), of = (p, q) => at[(q % cells) * cells + p % cells];
        grain[y * N + x] += much * mix(mix(of(i, j), of(i + 1, j), a), mix(of(i, j + 1), of(i + 1, j + 1), a), b);
      }
    }
    const noise = own(new THREE.DataTexture(Uint8Array.from(grain, (v) => 255 * clip(v / 0.94)), N, N, THREE.RedFormat));
    noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
    noise.magFilter = THREE.LinearFilter; noise.minFilter = THREE.LinearMipmapLinearFilter; noise.generateMipmaps = true;
    noise.needsUpdate = true;

    const u = { noise: { value: noise }, sunWay: { value: new THREE.Vector3() }, sunLight: { value: new THREE.Color() }, above: { value: new THREE.Color() }, below: { value: new THREE.Color() }, now: { value: 0 }, view: { value: new THREE.Vector2(1, 1) } };
    const material = (vertex, fragment, more = {}, uniforms = {}) => {
      const m = own(new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: `${fragment}`, transparent: true, depthWrite: false, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, ...more, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...uniforms } }));
      Object.assign(m.uniforms, u);
      return m;
    };
    const show = (geometry, m, order) => { const mesh = new THREE.Mesh(own(geometry), m); mesh.frustumCulled = false; mesh.renderOrder = order; mesh.visible = false; group.add(mesh); return mesh; };
    // out of the lit colour c and how much a hides: the film curve, the fog, and light that adds rather than hides
    const FINISH = `gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      #include <fog_fragment>
      gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - adds));`;

    const p = instanced(total + GLOWS, { spot: 4, tint: 4, more: 4 });
    const puffMesh = show(p.g, material(`
      attribute vec4 spot, tint, more; varying vec2 at; varying vec4 colour; varying vec3 rest;
      #include <fog_pars_vertex>
      void main() {
        at = position.xy; colour = tint; rest = more.xyz;
        vec4 mvPosition = viewMatrix * vec4(spot.xyz, 1.0);
        float near = -mvPosition.z;
        colour.a *= smoothstep(0.6, 2.2, near / spot.w);          // one that the camera is about to enter fades, so that nothing fills the picture
        mvPosition.xy += position.xy * spot.w;
        gl_Position = projectionMatrix * mvPosition;
        // it is a ball and not a card: let it reach over the ground it stands on
        vec4 front = projectionMatrix * vec4(mvPosition.xy, mvPosition.z + min(0.8 * spot.w, 0.5 * near), 1.0);
        gl_Position.z = front.z / front.w * gl_Position.w;
        #include <fog_vertex>
      }`, `
      precision highp float;
      uniform sampler2D noise; uniform vec3 sunWay, sunLight, above, below; varying vec2 at; varying vec4 colour; varying vec3 rest;
      #include <common>
      #include <fog_pars_fragment>
      void main() {
        float r = dot(at, at);
        if (r > 1.0) discard;
        float heat = rest.x, turn = rest.y, seed = rest.z, a, adds = 0.0;
        vec3 c;
        if (seed < 0.0) { a = heat * pow(1.0 - sqrt(r), 2.4); c = colour.rgb; adds = 0.9; }      // a glow and not a puff
        else {
          vec2 p = mat2(cos(turn), sin(turn), -sin(turn), cos(turn)) * at;
          float n = 0.62 * texture2D(noise, p * 0.23 + seed * vec2(7.1, 3.7)).r + 0.38 * texture2D(noise, p * 0.61 + seed * vec2(1.9, 5.3)).r;
          a = colour.a * smoothstep(1.0, 0.25, sqrt(r) + 1.1 * (n - 0.42));
          a *= smoothstep(1.0, 0.75, r);
          vec3 out_ = normalize(vec3(at + 1.4 * (n - 0.5) * p, 0.35 + sqrt(1.0 - r)));
          float day = 0.5 + 0.5 * dot(out_, (viewMatrix * vec4(sunWay, 0.0)).xyz), up = 0.5 + 0.5 * dot(out_, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);
          c = colour.rgb * (sunLight * day * day + mix(below, above, up)) * (0.75 + 0.5 * n);
          float h = heat * smoothstep(0.15, 0.75, 1.15 - 0.75 * sqrt(r) - 0.7 * n + 0.3 * heat);
          c += h * mix(vec3(0.62, 0.17, 0.05), vec3(1.5, 0.78, 0.3), h);
          adds = 0.35 * h;
        }
        if (a < 0.004) discard;
        ${FINISH}
      }`), 9);

    const line = `
      attribute vec4 from, to, tint; attribute vec4 ends; uniform float now; uniform vec2 view; varying float across; varying vec4 colour;
      #include <fog_pars_vertex>
      float old(float born) { float u = clamp((now - born) / ends.z, 0.0, 1.0); return smoothstep(0.0, 0.02, u) * (1.0 - u) * (1.0 - u); }
      void main() {
        float e = position.x * 0.5 + 0.5;
        vec4 a = viewMatrix * vec4(from.xyz, 1.0), b = viewMatrix * vec4(to.xyz, 1.0), mvPosition = mix(a, b, e);
        vec2 way = b.xy * max(-a.z, 0.1) - a.xy * max(-b.z, 0.1);     // as seen, to the right scale for its direction
        way = length(way) > 1e-6 ? normalize(way) : vec2(1.0, 0.0);
        bool ages = ends.z > 0.0;
        float wide = mix(from.w, to.w, e) * (ages ? 1.0 + 2.5 * clamp((now - mix(ends.x, ends.y, e)) / ends.z, 0.0, 1.0) : 1.0);
        float least = 1.3 * max(-mvPosition.z, 0.01) / (projectionMatrix[1][1] * view.y);              // never thinner than a pixel, only fainter
        float seen = ages ? mix(old(ends.x), old(ends.y), e) : mix(ends.x, ends.y, e);
        colour = vec4(tint.rgb, tint.a);
        across = position.y;
        colour.a *= seen * min(1.0, wide / least);
        mvPosition.xy += vec2(-way.y, way.x) * position.y * max(wide, least);
        if (mvPosition.z > -0.3) colour.a = 0.0;
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`;
    const lineEnd = (adds) => `
      precision highp float;
      varying float across; varying vec4 colour;
      #include <common>
      #include <fog_pars_fragment>
      void main() { float a = colour.a * (1.0 - across * across), adds = ${adds}; vec3 c = colour.rgb; if (a < 0.003) discard; ${FINISH} }`;
    const l = instanced(SPARKS + BEAMS + TRAILS, { from: 4, to: 4, tint: 4, ends: 4 }), lineMesh = show(l.g, material(line, lineEnd("0.8"), { side: THREE.DoubleSide }), 10);
    const t = instanced(TRAILS * POINTS, { from: 4, to: 4, tint: 4, ends: 4 }), trailMesh = show(t.g, material(line, lineEnd("0.0"), { side: THREE.DoubleSide }), 8);

    // rings and the light a fire throws: flat meshes laid over the ground
    const sheet = (rings, around) => {
      const g = new THREE.BufferGeometry(), n = (rings + 1) * (around + 1), index = [], polar = new Float32Array(2 * n);
      for (let i = 0; i <= rings; i++) for (let j = 0; j <= around; j++) {
        polar.set([i / rings, j / around * 2 * Math.PI], 2 * (i * (around + 1) + j));
        if (i < rings && j < around) { const a = i * (around + 1) + j, b = a + around + 1; index.push(a, a + 1, b, b, a + 1, b + 1); }
      }
      g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(3 * n), 3));
      g.setAttribute("polar", new THREE.BufferAttribute(polar, 2));
      g.setIndex(index);
      return g;
    };
    const LAID = `
      attribute vec2 polar; uniform float over; varying vec2 at;
      #include <fog_pars_vertex>
      void main() {
        at = polar;
        vec4 mvPosition = viewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        vec4 front = projectionMatrix * vec4(mvPosition.xyz * (1.0 - min(0.04, over / max(-mvPosition.z, 1.0)) ), 1.0);      // over ground that is drawn a little higher
        gl_Position.z = front.z / front.w * gl_Position.w;
        #include <fog_vertex>
      }`;
    const laid = (body, uniforms) => material(LAID, `
      precision highp float;
      uniform sampler2D noise; uniform float much, seed, shown; varying vec2 at;
      #include <common>
      #include <fog_pars_fragment>
      void main() { float a, adds = 0.0; vec3 c; ${body} if (a < 0.003) discard; ${FINISH} }`, { side: THREE.DoubleSide }, { much: { value: 0 }, seed: { value: 0 }, shown: { value: 1 }, over: { value: 0.6 }, ...uniforms });
    const ringMeshes = Array.from({ length: RINGS }, () => show(sheet(2, 48), laid("a = much * pow(sin(at.x * PI), 1.5); c = vec3(0.62, 0.56, 0.48); adds = 0.3;"), 7));
    const glareMeshes = Array.from({ length: 3 }, () => show(sheet(18, 60), laid("a = much * pow(1.0 - at.x, 2.0); c = vec3(1.0, 0.5, 0.2); adds = 1.0;", { over: { value: 4 } }), 6));
    const markMeshes = Array.from({ length: MARKS }, () => show(sheet(10, 32), laid(`
      float n = texture2D(noise, vec2(cos(at.y), sin(at.y)) * at.x * 0.7 + seed).r, r = at.x + 0.5 * (n - 0.5);
      a = 0.86 * shown * (1.0 - smoothstep(0.3, 0.95, r)) * (1.0 - smoothstep(0.9, 1.0, at.x));
      c = mix(vec3(0.012, 0.010, 0.010), vec3(0.05, 0.04, 0.034), n);
      c += much * smoothstep(0.42, 0.7, n) * (1.0 - smoothstep(0.1, 0.4, at.x)) * vec3(0.75, 0.24, 0.07);`), 5));
    const stone = own(new THREE.IcosahedronGeometry(0.5, 0)), stoneMaterial = own(new THREE.MeshStandardMaterial({ color: 0x84735f, roughness: 0.95, flatShading: true }));
    stage.scene.add(group);
    made = { group, things, u, p, l, t, puffMesh, lineMesh, trailMesh, ringMeshes, glareMeshes, markMeshes, freeMarks: [...markMeshes], stone, stoneMaterial, trailFrom: Infinity, trailTo: -1 };
    for (const one of lasting) if (one.name === "trail") for (const [i, row] of one.rows.entries()) if (row) putTrail(one.slot * POINTS + i, row);
  }
  function putTrail(i, row) {
    if (!made) return;
    const { from, to, tint, ends } = made.t.a;
    if (row) { from.array.set([row[0], row[1], row[2], 0.22], 4 * i); to.array.set([row[4], row[5], row[6], 0.22], 4 * i); tint.array.set([0.8, 0.8, 0.8, 0.55], 4 * i); ends.array.set([row[3], row[7], row[8], 0], 4 * i); }
    else tint.array[4 * i + 3] = 0;
    made.trailFrom = Math.min(made.trailFrom, i); made.trailTo = Math.max(made.trailTo, i);
  }
  function wipe(slot) { for (let i = 0; i < POINTS; i++) putTrail(slot * POINTS + i, null); }
  function drop(mark) { if (mark.mesh && made) { mark.mesh.visible = false; made.freeMarks.push(mark.mesh); } mark.mesh = null; }
  function takeDown() {
    if (!made) return;
    for (const one of lasting) one.drop?.();
    for (const m of marks) m.mesh = null;
    stage.scene.remove(made.group);
    for (const thing of made.things) thing.dispose();
    made = null;
  }

  /** Lay a sheet over the ground, from `inner` to `outer` metres round a place. */
  function lay(mesh, [x, , z], inner, outer, lift) {
    const { position, polar } = mesh.geometry.attributes;
    for (let i = 0; i < polar.count; i++) {
      const r = mix(inner, outer, polar.array[2 * i]), a = polar.array[2 * i + 1], px = x + r * Math.cos(a), pz = z + r * Math.sin(a);
      position.array[3 * i] = px; position.array[3 * i + 1] = ground.height(px, pz) + lift; position.array[3 * i + 2] = pz;
    }
    position.needsUpdate = true;
  }

  // ---- drawing ----
  const right = new THREE.Vector3(), upward = new THREE.Vector3(), order = [], matrix = new THREE.Matrix4(), turned = new THREE.Quaternion(), spot = new THREE.Vector3(), scaled = new THREE.Vector3(), head = [0, 0, 0], tail = [0, 0, 0];

  function drawPuffs(t, blend, camera) {
    const { spot: S, tint: T, more: M } = made.p.a, eye = camera.position;
    let n = 0;
    order.length = 0;
    for (const [name, pool] of Object.entries(pools)) {
      if (!on[name] || pool.until < t) continue;
      for (let i = pool.from; i < pool.from + pool.size; i++) {
        const p = puffs[i], age = p && t - p.born;
        if (!p || age < 0 || age >= p.life) continue;
        const x = mix(p.was[0], p.now[0], blend), y = mix(p.was[1], p.now[1], blend), z = mix(p.was[2], p.now[2], blend);
        order.push({ p, age, x, y, z, far: (x - eye.x) ** 2 + (y - eye.y) ** 2 + (z - eye.z) ** 2 });
      }
    }
    order.sort((a, b) => b.far - a.far);
    for (const { p, age, x, y, z } of order) {
      const u = age / p.life, a = 4 * n++;
      S.array[a] = x; S.array[a + 1] = y; S.array[a + 2] = z; S.array[a + 3] = p.size * p.grown(u);
      T.array[a] = p.tint[0]; T.array[a + 1] = p.tint[1]; T.array[a + 2] = p.tint[2]; T.array[a + 3] = p.thick * p.seen(u);
      M.array[a] = p.heat ? p.heat(age) : 0; M.array[a + 1] = 6.28 * p.seed + p.turn * age; M.array[a + 2] = p.seed;
    }
    let glows = 0;
    for (const one of lasting) {
      if (one.name !== "glow" || !on.glow || glows === GLOWS) continue;
      const much = mix(one.was, one.now, blend);
      if (much < 0.02) continue;
      const a = 4 * n++, { x, y, z } = one.object.position;
      glows++;
      S.array.set([x, y, z, 1.5 + 2.5 * much], a); T.array.set([1.3, 0.62, 0.25, 1], a); M.array.set([0.75 * much, 0, -1, 0], a);
    }
    made.puffMesh.visible = n > 0;
    made.p.g.instanceCount = n;
    if (n) sent(made.p.a, n);
  }

  function drawLines(t, blend) {
    const { from, to, tint, ends } = made.l.a;
    let n = 0;
    const put = (a, b, wideA, wideB, colour, seenA, seenB) => {
      const i = 4 * n++;
      from.array.set([a[0], a[1], a[2], wideA], i); to.array.set([b[0], b[1], b[2], wideB], i); tint.array.set(colour, i); ends.array.set([seenA, seenB, 0, 0], i);
    };
    for (const p of sparks) {
      const age = t - p.born;
      if (!on[p.name] || age <= 0 || age >= p.life) continue;
      const u = age / p.life, seen = p.bright * clip(8 * u) * (1 - u) ** 1.5;
      put(sparkAt(p, Math.max(0, age - 0.09), tail), sparkAt(p, age, head), 0.4 * p.wide, p.wide, [1.1, 0.5, 0.18, 1], 0, seen);
    }
    if (on.beam) for (const b of beams) {
      const age = t - b.born, seen = b.bright * s.ease(age / 0.08) * (1 - s.ease((age - b.seconds) / 0.4));
      if (age > 0 && seen > 0) put(b.from, b.to, 0.09, 0.09, [0.9, 1.1, 0.8, 1], seen, seen);
    }
    let pieces = 0;                                          // up to the last one there is, and none beyond: each costs the card, seen or not
    if (on.trail) for (const one of lasting) {
      if (one.name !== "trail") continue;
      pieces = Math.max(pieces, one.rows.length && one.slot * POINTS + one.rows.length);
      if (one.ended < Infinity) continue;
      put(one.last, one.now.map((v, k) => mix(one.was[k], v, blend)), 0.22, 0.22, [0.8, 0.8, 0.8, 0.55], 0.9, 0.2);
    }
    made.lineMesh.visible = n > 0;
    made.l.g.instanceCount = n;
    if (n) sent(made.l.a, n);
    made.trailMesh.visible = pieces > 0;
    made.t.g.instanceCount = pieces;
    if (pieces && made.trailTo >= 0) {
      for (const a of Object.values(made.t.a)) { a.clearUpdateRanges(); a.addUpdateRange(4 * made.trailFrom, 4 * (made.trailTo - made.trailFrom + 1)); a.needsUpdate = true; }
      made.trailFrom = Infinity; made.trailTo = -1;
    }
  }

  function drawLaid(t, camera) {
    made.ringMeshes.forEach((mesh, i) => {
      const r = rings[i], u = r ? (t - r.born) / r.life : 1;
      mesh.visible = Boolean(r && on[r.name] && u > 0 && u < 1);
      if (!mesh.visible) return;
      const outer = r.k * s.blast_ring(u), inner = outer * mix(0.55, 0.8, u);
      mesh.material.uniforms.much.value = r.strength * s.ring_seen(u);
      if (r.flat) { lay(mesh, r.at, inner, outer, 0.15); return; }
      right.setFromMatrixColumn(camera.matrixWorld, 0); upward.setFromMatrixColumn(camera.matrixWorld, 1);
      const { position, polar } = mesh.geometry.attributes;
      for (let k = 0; k < polar.count; k++) {
        const d = mix(inner, outer, polar.array[2 * k]), a = polar.array[2 * k + 1];
        spot.set(...r.at).addScaledVector(right, d * Math.cos(a)).addScaledVector(upward, d * Math.sin(a)).toArray(position.array, 3 * k);
      }
      position.needsUpdate = true;
    });
    made.glareMeshes.forEach((mesh, i) => {
      const g = glares[i], much = g ? 0.42 * g.bright * s.blast_light((t - g.born) / (g.slow ?? 1)) : 0;
      mesh.visible = Boolean(g && on[g.name] && much > 0.003);
      if (!mesh.visible) return;
      if (mesh.userData.of !== g) { lay(mesh, g.at, 0, g.wide, 0.12); mesh.userData.of = g; }
      mesh.material.uniforms.much.value = much;
    });
    for (let i = marks.length - 1, lays = 2; i >= 0; i--) {  // the ground has changed: two in each picture lie down anew
      const m = marks[i];
      if (!m.mesh) { m.mesh = made.freeMarks.pop(); m.version = NaN; }
      if (m.version !== ground.version && lays-- > 0) { lay(m.mesh, m.at, 0, 1.6 * m.radius, 0.08); m.version = ground.version; }
      m.mesh.visible = on.dressCrater && m.version === m.version;
      m.mesh.material.uniforms.seed.value = m.seed;
      m.mesh.material.uniforms.shown.value = s.ease((t - m.born) / 1.5);
      m.mesh.material.uniforms.much.value = smoulders(i, t) ? (1 - (t - m.born) / EMBERS) * s.ease((t - m.born) / 0.6) : 0;
    }
  }

  function drawPieces(t, blend) {
    for (const one of lasting) {
      if (one.name !== "showPieces") continue;
      if (!one.mesh) { one.mesh = new THREE.InstancedMesh(made.stone, made.stoneMaterial, one.pieces.count); one.mesh.name = "pieces"; one.mesh.frustumCulled = false; made.group.add(one.mesh); one.dirty = true; }
      one.mesh.visible = on.showPieces;
      if (!one.dirty || !on.showPieces) continue;
      const left = clip(1 - (t - one.ended));
      for (let i = 0; i < one.pieces.count; i++) {
        spot.set(mix(one.was[3 * i], one.now[3 * i], blend), mix(one.was[3 * i + 1], one.now[3 * i + 1], blend), mix(one.was[3 * i + 2], one.now[3 * i + 2], blend));
        one.mesh.setMatrixAt(i, matrix.compose(spot, turned.setFromAxisAngle(one.axis[i], mix(one.turnWas[i], one.turn[i], blend)), scaled.set(...one.squash[i]).multiplyScalar(one.size[i] * left)));
      }
      one.mesh.instanceMatrix.needsUpdate = true;
      if (one.still) one.dirty = false;                      // it lies where it was drawn, and costs nothing more
    }
  }

  function drawShake(t, camera) {
    shaken.fill(0);
    if (!on.shake || !shakes.length) return;
    right.setFromMatrixColumn(camera.matrixWorld, 0); upward.setFromMatrixColumn(camera.matrixWorld, 1);
    for (const { at, strength, born } of shakes) {
      const age = t - born;
      if (age <= 0 || age >= s.shake_time) continue;
      const felt = strength * s.shake_felt(camera.position.distanceTo(spot.set(...at))), side = felt * s.shake_side(age), up = felt * s.shake_up(age);
      shaken[0] += side * right.x + up * upward.x; shaken[1] += side * right.y + up * upward.y; shaken[2] += side * right.z + up * upward.z;
    }
  }

  build();
  const part = {
    phase: "effects",
    step(t, dt) {
      clock = t + dt;
      if (sparks.length) sparks = sparks.filter((p) => t - p.born < p.life);
      if (beams.length) beams = beams.filter((b) => t - b.born < b.seconds + 0.4);
      if (rings.length) rings = rings.filter((r) => t - r.born < r.life);
      if (glares.length) glares = glares.filter((g) => t - g.born < s.blast_time * (g.slow ?? 1));
      if (shakes.length) shakes = shakes.filter((q) => t - q.born < s.shake_time);
      for (const one of lasting) if (on[one.name] || one.ended !== undefined) one.step(t, dt);
      if (on.dressCrater) marks.forEach((m, i) => { if (smoulders(i, t)) m.smoke(m, dt); });
      stepPuffs(t, dt);
      steps++;
    },
    draw({ t, blend, camera }) {
      const { u } = made, sun = stage.sunLight, sky = stage.skyLight;
      u.now.value = t;
      stage.renderer.getDrawingBufferSize(u.view.value);
      u.sunWay.value.subVectors(sun.position, sun.target.position).normalize();
      u.sunLight.value.copy(sun.color).multiplyScalar(sun.intensity / Math.PI);
      u.above.value.copy(sky.color).multiplyScalar(sky.intensity / Math.PI); u.below.value.copy(sky.groundColor).multiplyScalar(sky.intensity / Math.PI);
      drawPuffs(t, blend, camera);
      drawLines(t, blend);
      drawLaid(t, camera);
      drawPieces(t, blend);
      drawShake(t, camera);
      if (on.rotor) for (const one of lasting) if (one.name === "rotor") { one.object.rotation.y = mix(one.was[0], one.now[0], blend); one.object.rotation.z = mix(one.was[1], one.now[1], blend); }
    },
    /** Where the camera is shaken to, [x, y, z] in metres from where it is. It is exactly none once the shake is over. */
    shakeOffset(out = []) { for (let k = 0; k < 3; k++) out[k] = shaken[k]; return out; },
    /** Turn an object, whose front is its +z, the way it flies. */
    pointAlong(object, velocity) {
      if (Math.hypot(velocity[0], velocity[1], velocity[2]) > 1e-6) object.quaternion.setFromUnitVectors(spot.set(0, 0, 1), scaled.set(velocity[0], velocity[1], velocity[2]).normalize());
      return object;
    },
    /** Show an effect or not, by the name of its function. What was short-lived is gone when it comes back; what lasts goes on. */
    setEffect(name, value) {
      if (!NAMES.includes(name)) throw new RangeError(`there is no effect called ${name}; there are ${NAMES.join(", ")}`);
      value = Boolean(value);
      if (on[name] === value) return;
      on[name] = value;
      if (value) return;
      const pool = pools[name];
      if (pool) { puffs.fill(null, pool.from, pool.from + pool.size); pool.until = -Infinity; }
      const others = (o) => o.name !== name;
      sparks = sparks.filter(others); rings = rings.filter(others); glares = glares.filter(others);
      if (name === "beam") beams = [];
      if (name === "shake") { shakes = []; shaken.fill(0); }
    },
    setOn(value) { if (value) build(); else { takeDown(); shaken.fill(0); } },
    setDrawn(value) { drawn = value; if (made) made.group.visible = value; },
    dispose() { takeDown(); lasting.clear(); marks = []; },
  };
  // an effect that is switched off is not asked for: a short one does nothing, and one that lasts waits to be shown
  for (const name of ["blast", "burst", "mushroom", "beam", "shake"]) part[name] = (...args) => { if (on[name]) parts[name](...args); };
  for (const name of ["steam", "smoke", "trail", "showPieces", "dressCrater", "glow", "rotor"]) part[name] = parts[name];
  return part;
}
