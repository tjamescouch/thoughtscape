// Grass that bends in the wind at each tuft, and streamers that go with the air. Both ask the shared wind. The tuft's
// shape and where it grows are hair trigger's, by the same author, MIT.
import * as THREE from "three";
import { glsl } from "./gen/air.glsl.mjs";
import { lean } from "./gen/air.mjs";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

// ---- grass ----
const GROUPS = 24;                                           // each step asks the wind of one group of tufts in turn
const TALL = 0.85;
const LAP = 2 * Math.PI * 600;                               // the card is told the time within a lap of this many seconds: it counts in 32 bits

/** Seven thin blades that lean outwards from one root, of unequal height, rooted 28 cm down so that no slope shows their feet. */
function tuft() {
  const place = [], BLADES = 7;
  for (let b = 0; b < BLADES; b++) {
    const a = b * 2.4, c = Math.cos(a), s = Math.sin(a), out = 0.10 + 0.05 * (b % 3), tall = TALL * (1 - 0.13 * (b % 4)), wide = 0.085;
    const at = (r, y, side) => [c * r - s * side, y, s * r + c * side];   // r out from the root, side across the blade
    const l = at(out, -0.28, -wide), r = at(out, -0.28, wide), ml = at(out * 1.9, 0.5 * tall, -0.75 * wide), mr = at(out * 1.9, 0.5 * tall, 0.75 * wide);
    place.push(...l, ...r, ...mr, ...l, ...mr, ...ml, ...ml, ...mr, ...at(out * 3.6, tall, 0));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  // they take the light of the ground they stand on, a little rounded, or half of every tuft would be black
  g.setAttribute("normal", new THREE.Float32BufferAttribute(place.map((v, i) => (i % 3 === 1 ? 1 : 0.5 * v)), 3));
  return g;
}

/** Smooth noise from 0 to 1, for the meadows and the clearings between them. */
function patches(random) {
  const at = Float32Array.from({ length: 4096 }, random.next);
  return (x, z) => {
    x *= 0.018; z *= 0.018;
    const i = Math.floor(x), j = Math.floor(z), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (z - j) ** 2 * (3 - 2 * (z - j)), n = (a, b) => at[(b & 63) * 64 + (a & 63)];
    return (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v;
  };
}

/**
 * A world part: up to count tufts, on dry land of a middling height and slope. wind(x, y, z, t, out) bends each. shade(x, z),
 * if there is one, darkens each. area is [width, depth] in metres, about the origin.
 */
export function makeGrass(stage, { ground, wind, biome, count = 7200, random, shade, area = [2350, 1850] }) {
  const { leaf, grass: green } = biome, base = new THREE.Color().setRGB(...green, THREE.SRGBColorSpace), lush = clamp((leaf[1] - Math.max(leaf[0], leaf[2]) - 0.11) / 0.06);
  // green biomes are full of it, dry ones have scrub, the cold one tussocks, and where leaves would be red nothing grows
  const barren = leaf[0] > 1.5 * leaf[1], cold = leaf[2] > leaf[1], share = barren ? 0 : cold ? 0.52 : 0.3 + 0.7 * lush, highest = 82 + 50 * lush;
  const spots = random.stream("grass places"), patch = patches(random.stream("grass patches")), places = [];
  for (let tries = 0; places.length < Math.floor(count * share) && tries < count * 6; tries++) {
    const x = spots.range(-0.5, 0.5) * area[0], z = spots.range(-0.5, 0.5) * area[1], y = ground.height(x, z), p = patch(x + 1700, z + 1700);
    const sizes = [spots.next(), spots.next(), spots.next(), spots.next(), spots.next()];
    if (y < 1.6 || y > highest || p < 0.34 || Math.hypot(ground.gradX(x, z), ground.gradZ(x, z)) > 0.9) continue;
    places.push({ x, y, z, patch: p, sizes });
  }
  const n = places.length, group = (i) => Math.floor(i * GROUPS / n), starts = Array.from({ length: GROUPS + 1 }, (_, g) => Math.ceil(g * n / GROUPS));
  // for each tuft the wind it was last asked, the one it will have a round later, and the time of the last
  const from = new Float32Array(n * 2), to = new Float32Array(n * 2), dark = new Float32Array(n * 2), when = new Float64Array(n), lap = new Float32Array(n);
  const w = [0, 0, 0], tilt = new THREE.Matrix4();
  let turn = 0, version = ground.version, drawn = true, made = null, started = false, moved = false, round = 1;

  function ask(i, t, field) {
    const { x, y, z } = places[i];
    wind(x, y + 1, z, t, w);
    field[2 * i] = w[0]; field[2 * i + 1] = w[2];
  }
  function stand(i) {
    const { x, y, z, patch: p, sizes: [a, b, c, d, e] } = places[i], wide = (0.95 + 0.3 * lush) * (0.65 + p * 1.15) * (0.75 + a * 0.65);
    tilt.makeRotationFromEuler(new THREE.Euler((b - 0.5) * 0.18, c * 2 * Math.PI, (d - 0.5) * 0.18));
    tilt.scale(new THREE.Vector3(wide, wide * (0.8 + e * 0.75), wide)).setPosition(x, y - 0.08, z);
    made.mesh.setMatrixAt(i, tilt);
  }

  function build() {
    const geometry = tuft(), material = new THREE.MeshStandardMaterial({ roughness: 0.78, metalness: 0.04, side: THREE.DoubleSide }), data = {};
    for (const [name, list, size] of [["windFrom", from, 2], ["windTo", to, 2], ["shadeAt", dark, 2], ["askedAt", lap, 1]]) {
      geometry.setAttribute(name, data[name] = new THREE.InstancedBufferAttribute(list, size).setUsage(THREE.DynamicDrawUsage));
    }
    const u = { now: { value: 0 }, round: { value: 1 } };
    material.onBeforeCompile = (sh) => {
      sh.fragmentShader = sh.fragmentShader.replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\n  normal = normalize(vNormal);");   // the same from behind
      Object.assign(sh.uniforms, { grassNow: u.now, grassRound: u.round });
      sh.vertexShader = `attribute vec2 windFrom, windTo, shadeAt; attribute float askedAt; uniform float grassNow, grassRound; varying float grassLight;
${glsl.lean}
${sh.vertexShader}`.replace("#include <project_vertex>", `
        // the blade is a bow of the same length whatever the wind: its tip leans by lean() of the wind here
        float since = clamp(mod(grassNow - askedAt + 1.0, ${LAP}) - 1.0, 0.0, grassRound) / grassRound, up = clamp(position.y / ${TALL}, 0.0, 1.0);
        vec2 blow = mix(windFrom, windTo, since);
        float speed = length(blow), beat = 1.0 + 0.10 * sin(grassNow * 5.0 + instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2] * 2.3);
        float bend = air_lean(speed * beat) * up;
        vec4 place = instanceMatrix * vec4(transformed, 1.0);
        float high = max(place.y - instanceMatrix[3][1], 0.0);
        place.xz += blow / max(speed, 0.001) * high * sin(bend);
        place.y -= high * (1.0 - cos(bend));
        grassLight = (0.22 + 0.50 * up) * (1.0 - 0.6 * mix(shadeAt.x, shadeAt.y, since));
        vec4 mvPosition = viewMatrix * modelMatrix * place;
        gl_Position = projectionMatrix * mvPosition;`);
      sh.fragmentShader = `varying float grassLight;\n${sh.fragmentShader}`.replace("#include <color_fragment>", "#include <color_fragment>\n  diffuseColor.rgb *= grassLight;");
    };
    const mesh = new THREE.InstancedMesh(geometry, material, n), colour = new THREE.Color(), shift = random.stream("grass colours");
    made = { mesh, material, geometry, data, u };
    mesh.name = "grass";
    mesh.frustumCulled = false;
    mesh.visible = drawn;
    for (let i = 0; i < n; i++) {
      stand(i);
      const k = shift.range(-0.06, 0.06), g = (places[i].patch - 0.6) * 0.16;
      mesh.setColorAt(i, colour.setRGB(clamp(base.r + k, 0.04), clamp(base.g + k + g, 0.08), clamp(base.b + k * 0.7, 0.04)));
    }
    stage.scene.add(mesh);
  }
  function drop() {
    if (!made) return;
    stage.scene.remove(made.mesh);
    made.mesh.dispose(); made.geometry.dispose(); made.material.dispose();
    made = null;
  }
  const fresh = (...names) => { for (const name of names) made.data[name].needsUpdate = true; };

  build();
  return {
    phase: "air",
    count: n,
    /** For one tuft: where it stands, the wind it bends to at the time t, and how far it leans, in radians. */
    tuft(i, t) {
      const k = clamp((t - when[i]) / round), a = from[2 * i] + (to[2 * i] - from[2 * i]) * k, b = from[2 * i + 1] + (to[2 * i + 1] - from[2 * i + 1]) * k;
      return { x: places[i].x, z: places[i].z, wind: [a, b], lean: lean(Math.hypot(a, b)) };
    },
    step(t, dt) {
      round = GROUPS * dt;
      if (!started) {                                        // as if every group had been asked in its turn before now
        started = true;
        for (let i = 0; i < n; i++) {
          when[i] = t + (group(i) - GROUPS) * dt;
          lap[i] = when[i] % LAP;
          ask(i, when[i], from); ask(i, when[i] + round, to);
          if (shade) dark[2 * i] = dark[2 * i + 1] = shade(places[i].x, places[i].z);
        }
      }
      if (ground.version !== version) {
        version = ground.version;
        for (let i = 0; i < n; i++) { places[i].y = ground.height(places[i].x, places[i].z); stand(i); }
        made.mesh.instanceMatrix.needsUpdate = true;
      }
      const again = Math.abs(when[starts[turn]] + round - t) > dt / 2;   // it was off for a while
      for (let i = starts[turn]; i < starts[turn + 1]; i++) {
        if (again) ask(i, t, from); else { from[2 * i] = to[2 * i]; from[2 * i + 1] = to[2 * i + 1]; }
        ask(i, t + round, to);
        when[i] = t;
        lap[i] = t % LAP;
        dark[2 * i] = dark[2 * i + 1];
        if (shade) dark[2 * i + 1] = shade(places[i].x, places[i].z);
      }
      turn = (turn + 1) % GROUPS;
      moved = true;
    },
    draw({ t }) {
      if (moved) fresh("windFrom", "windTo", "shadeAt", "askedAt");
      moved = false;
      made.u.now.value = t % LAP;
      made.u.round.value = round;
    },
    setOn(value) { if (value) build(); else drop(); },
    setDrawn(value) { drawn = value; if (made) made.mesh.visible = value; },
    dispose: drop,
  };
}

// ---- streamers ----
const ASK = 4;                                               // each asks the wind anew every fourth step, a quarter of them in each
const BACK = 2, POINTS = 5;                                  // each shows where its air was over the last 2 s

/** A world part: threads of air. Each is carried by wind(x, y, z, t, out) at the air's own speed, and starts again elsewhere once it leaves the area. */
export function makeStreamers(stage, { wind, ground, count = 1100, random, area = [1850, 1280] }) {
  const start = random.stream("streamers"), w = [0, 0, 0];
  // for each: its head after the last two steps, the wind it goes with, and where it was at each fifth of BACK before
  const head = new Float64Array(count * 3), was = new Float64Array(count * 3), speed = new Float64Array(count * 3), trail = new Float32Array(count * POINTS * 3);
  const floor = (x, z) => Math.max(0, ground.height(x, z));
  let drawn = true, made = null, clock = 0, steps = 0;

  function begin(i) {
    const x = start.range(-0.5, 0.5) * area[0], z = start.range(-0.5, 0.5) * area[1], y = floor(x, z) + 5 + start.next() * 140;
    [x, y, z].forEach((v, k) => { head[3 * i + k] = was[3 * i + k] = v; for (let p = 0; p < POINTS; p++) trail[3 * (i * POINTS + p) + k] = v; });
    speed[3 * i] = NaN;                                      // it has not asked yet
  }
  for (let i = 0; i < count; i++) begin(i);

  function build() {
    const geometry = new THREE.BufferGeometry(), lines = [], ends = new Float32Array(count * (POINTS + 1));
    for (let i = 0; i < count; i++) for (let p = 0; p <= POINTS; p++) { ends[i * (POINTS + 1) + p] = p / POINTS; if (p < POINTS) lines.push(i * (POINTS + 1) + p, i * (POINTS + 1) + p + 1); }
    geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * (POINTS + 1) * 3), 3).setUsage(THREE.DynamicDrawUsage));
    geometry.setAttribute("back", new THREE.BufferAttribute(ends, 1));
    geometry.setIndex(lines);
    const material = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false }), seen = { value: 1 };
    material.onBeforeCompile = (sh) => {
      sh.uniforms.seen = seen;
      sh.vertexShader = `attribute float back; varying float along;\n${sh.vertexShader}`.replace("#include <begin_vertex>", "#include <begin_vertex>\n  along = 1.0 - back;");
      sh.fragmentShader = `varying float along; uniform float seen;\n${sh.fragmentShader}`.replace("#include <color_fragment>", "diffuseColor = vec4(mix(vec3(0.24, 0.30, 0.36), vec3(0.78, 0.84, 0.88), along), 0.5 * along * seen);");
    };
    const lines_ = new THREE.LineSegments(geometry, material);
    lines_.name = "streamers";
    lines_.frustumCulled = false;
    lines_.renderOrder = 5;
    lines_.visible = drawn;
    lines_.onBeforeRender = () => { seen.value = clamp(stage.skyLight.intensity / 1.35, 0.2); };   // fainter at night
    made = { lines: lines_, geometry, material };
    stage.scene.add(lines_);
  }
  function drop() {
    if (!made) return;
    stage.scene.remove(made.lines);
    made.geometry.dispose(); made.material.dispose();
    made = null;
  }

  build();
  return {
    phase: "air",
    /** The head of each after the last step and before it: three numbers each. */
    head, was,
    step(t, dt) {
      const mark = Math.floor((clock + dt) / (BACK / POINTS) + 1e-6) > Math.floor(clock / (BACK / POINTS) + 1e-6);
      clock = (clock + dt) % BACK;
      for (let i = 0; i < count; i++) {
        const a = 3 * i, x = head[a], y = head[a + 1], z = head[a + 2], asks = (i + steps) % ASK === 0 || speed[a] !== speed[a];
        was[a] = x; was[a + 1] = y; was[a + 2] = z;
        if (asks) {                                          // for the middle of the time it will be used
          wind(x, y, z, t + ASK / 2 * dt, w);
          speed[a] = w[0]; speed[a + 1] = w[1]; speed[a + 2] = w[2];
        }
        head[a] = x + speed[a] * dt; head[a + 1] = y + speed[a + 1] * dt; head[a + 2] = z + speed[a + 2] * dt;
        if (mark) {
          const from = a * POINTS;
          trail.copyWithin(from + 3, from, from + 3 * (POINTS - 1));
          trail[from] = x; trail[from + 1] = y; trail[from + 2] = z;
        }
        if (!asks) continue;
        const over = head[a + 1] - floor(head[a], head[a + 2]);
        if (Math.abs(head[a]) > area[0] / 2 + 35 || Math.abs(head[a + 2]) > area[1] / 2 + 20 || over < 0.5 || over > 220) begin(i);
      }
      steps++;
    },
    draw({ blend }) {
      const place = made.geometry.attributes.position, to = place.array;
      for (let i = 0; i < count; i++) {
        const o = i * (POINTS + 1) * 3;
        for (let k = 0; k < 3; k++) to[o + k] = was[3 * i + k] + blend * (head[3 * i + k] - was[3 * i + k]);
        for (let k = 0; k < POINTS * 3; k++) to[o + 3 + k] = trail[i * POINTS * 3 + k];
      }
      place.needsUpdate = true;
    },
    setOn(value) { if (value) build(); else drop(); },
    setDrawn(value) { drawn = value; if (made) made.lines.visible = value; },
    dispose: drop,
  };
}
