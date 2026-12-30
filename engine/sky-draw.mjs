// The sky: day and night, sun, moon, stars and aurora, far mountains and mist, and the light they give a scene. The
// colours and shapes are hair trigger's, by the same author, MIT.
import * as THREE from "three";
import { makeDay, sunAt } from "./air.mjs";
import { BIOME_NAMES, biome as named } from "./biomes.mjs";
import { daylight, dusk, sine_of } from "./gen/air.mjs";
import { makeRandom } from "./random.mjs";
import { DAYLIGHT } from "./world.mjs";

/** What a biome's own colours do not say: the glow about the sun, how thick the haze is, snow on far peaks, aurora. */
const MORE = {
  beach: { glow: [0.38, 0.24, 0.10], haze: 0.00018, snow: 0.55 }, desert: { glow: [0.34, 0.16, 0.04], haze: 0.00021, snow: 0 },
  jungle: { glow: [0.26, 0.24, 0.12], haze: 0.00022, snow: 0 }, volcanic: { glow: [0.28, 0.07, 0.03], haze: 0.00021, snow: 0 },
  arctic: { glow: [0.14, 0.26, 0.32], haze: 0.00019, snow: 1, aurora: 1 }, martian: { glow: [0.32, 0.10, 0.05], haze: 0.00022, snow: 0 },
};
/** A world may have changed its colours, so it is the biome whose horizon is nearest. */
function moreOf({ fog }) {
  const far = (name) => named(name).fog.reduce((s, v, i) => s + (v - fog[i]) ** 2, 0);
  return MORE[BIOME_NAMES.reduce((a, b) => (far(b) < far(a) ? b : a))];
}

const SUN = 4.1, MOON = 0.95, SKY = 1.35;                     // how strong each light is at its strongest
const NIGHT = 0.32, AFTERGLOW = 0.75;                         // the share of the sky's light that is left at night, and what twilight adds
const clamp = (v) => Math.min(1, Math.max(0, v)), mix = (a, b, k) => a + (b - a) * k;
const smooth = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); };
/** What the stage's film curve, three.js's ACESFilmicToneMapping, makes of a colour. three.js puts fog in after the curve, so the sky's own fog has been through it already. */
function filmed(c, exposure) {
  const k = exposure / 0.6, { r, g, b } = c, curve = (v) => (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081);
  const x = curve(k * (0.59719 * r + 0.35458 * g + 0.04823 * b)), y = curve(k * (0.07600 * r + 0.90834 * g + 0.01566 * b)), z = curve(k * (0.02840 * r + 0.13383 * g + 0.83777 * b));
  return c.setRGB(clamp(1.60475 * x - 0.53108 * y - 0.07367 * z), clamp(-0.10208 * x + 1.10813 * y - 0.00605 * z), clamp(-0.00327 * x - 0.07276 * y + 1.07602 * z));
}
const display = (c, out = new THREE.Color()) => out.setRGB(...c, THREE.SRGBColorSpace);

const NOISE = `
float skHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float skNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(skHash(i), skHash(i + vec2(1.0, 0.0)), f.x), mix(skHash(i + vec2(0.0, 1.0)), skHash(i + vec2(1.0, 1.0)), f.x), f.y); }
float skFbm(vec2 p) { return 0.5 * skNoise(p) + 0.27 * skNoise(p * 2.1 + 3.7) + 0.15 * skNoise(p * 4.3 + 9.1) + 0.08 * skNoise(p * 8.9 + 1.3); }`;
const FINISH = "#include <tonemapping_fragment>\n#include <colorspace_fragment>";

const DOME = { vertex: `varying vec3 way; void main() { way = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragment: `varying vec3 way;
uniform vec3 horizon, top, glow, tint, sun, moon, sunColour; uniform float day, warm, night, aurora, time;
${NOISE}
void main() {
  vec3 d = normalize(way);
  // level at the horizon, or a line would show there
  float e = 0.5 * (d.y + sqrt(d.y * d.y + 0.0009)), mu = max(dot(d, sun), 0.0);
  vec3 col = mix(horizon, top, 1.0 - exp(-e * 3.4)) + horizon * 0.22 * exp(-e * 16.0);
  float low = 1.0 - smoothstep(0.05, 0.55, sun.y);
  vec3 scatter = mix(glow, vec3(1.0, 0.42, 0.14), 0.75 * warm);
  col += scatter * day * (0.55 * pow(mu, 5.0) + 0.9 * pow(mu, 40.0)) * (0.55 + 0.9 * low);
  col += vec3(1.0, 0.38, 0.12) * warm * 0.34 * exp(-e * 6.0) * (0.35 + 0.65 * mu);
  // high streaks of ice; they stand still, for the shared wind stops being asked for far below them
  vec2 p = d.xz / (e + 0.085) * 1.12;
  col = mix(col, mix(horizon * 1.18 + 0.14, vec3(1.0, 0.74, 0.52), 0.55 * warm), smoothstep(0.48, 0.84, skFbm(vec2(p.x * 0.32, p.y * 1.45) + 21.0)) * 0.34 * smoothstep(0.06, 0.38, d.y));
  col *= tint;
  // 0.015 rad across the middle, and a glow about it
  float off = acos(clamp(dot(d, sun), -1.0, 1.0));
  col += sunColour * (6.0 * (1.0 - smoothstep(0.014, 0.018, off)) + 0.5 * exp(-off * 34.0));
  off = acos(clamp(dot(d, moon), -1.0, 1.0));
  float face = 1.0 - smoothstep(0.0085, 0.0105, off);
  col = mix(col, vec3(0.80, 0.88, 1.0) * (0.75 + 0.35 * skFbm(d.xy * 190.0)), face * night) + vec3(0.30, 0.40, 0.62) * 0.35 * night * exp(-off * 45.0);
  if (aurora * night > 0.01) {
    float a = atan(d.z, d.x), n = skNoise(vec2(a * 3.0, time * 0.02) + 4.0);
    float band = pow(max(0.0, sin(a * 5.0 + n * 5.0 + time * 0.03)), 3.0) * smoothstep(0.08, 0.26, d.y) * (1.0 - smoothstep(0.35, 0.8, d.y));
    col += mix(vec3(0.10, 0.95, 0.55), vec3(0.45, 0.30, 0.95), smoothstep(0.28, 0.62, d.y)) * band * (0.45 + 0.55 * skNoise(vec2(a * 60.0, 1.0))) * night * aurora * 0.55;
  }
  gl_FragColor = vec4(col, 1.0);
  ${FINISH}
}` };

const FAR = `varying vec3 at; varying float tall, ring; attribute float share, which;
void main() { vec4 p = modelMatrix * vec4(position, 1.0); at = position; tall = share; ring = which; gl_Position = projectionMatrix * viewMatrix * p; }`;
const MOUNTAINS = { vertex: FAR, fragment: `varying vec3 at; varying float tall, ring;
uniform vec3 mist, ridge, peak, light; uniform float snow, time, lit;
${NOISE}
float crest(vec2 p) { return 1.0 - abs(2.0 * skFbm(p) - 1.0); }
void main() {
  if (at.y < 0.0) discard;
  // gullies from noise on the sheet, lit by the sun
  float a = atan(at.z, at.x);
  vec2 q = vec2(a * mix(22.0, 30.0, ring), at.y * mix(0.0052, 0.0034, ring));
  q.x += (skFbm(q * 0.8) - 0.5) * 1.6;
  float h = crest(q), hx = crest(q + vec2(0.05, 0.0)), hy = crest(q + vec2(0.0, 0.05));
  vec3 n = normalize(vec3(-cos(a), 0.0, -sin(a)) * 0.8 + vec3(0.0, 0.75, 0.0) - vec3(-sin(a), 0.0, cos(a)) * (hx - h) * 5.0 - vec3(0.0, 1.0, 0.0) * (hy - h) * 2.5);
  vec3 rock = mix(ridge, peak * 0.72, clamp(tall * 0.55 + h * 0.35, 0.0, 1.0));
  rock = mix(rock, mist * 0.45 + 0.52 * dot(mist, vec3(0.6)), smoothstep(0.42, 0.60, tall + (h - 0.5) * 0.35) * snow);
  vec3 col = rock * (0.42 + 1.05 * max(dot(n, light), 0.0) * lit);
  // the far ring is deeper in the haze, which is thickest at the sea
  float veil = skFbm(vec2(a * 14.0 + time * 0.02, at.y * 0.006 - time * 0.006)), air = mix(0.58, 0.80, ring);
  air += (1.0 - air) * (1.0 - smoothstep(0.0, mix(190.0, 330.0, ring), at.y + (veil - 0.5) * 150.0)) * 0.92;
  gl_FragColor = vec4(pow(max(mix(col, mist, clamp(air, 0.0, 1.0)), 0.0), vec3(2.2)), 1.0);
  ${FINISH}
}` };
const MIST = { vertex: `varying vec2 v; varying vec3 at; varying float band; attribute float which;
void main() { v = uv; at = position; band = which; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`, fragment: `varying vec2 v; varying vec3 at; varying float band;
uniform vec3 mist, peak; uniform float time;
void main() {
  float a = atan(at.z, at.x), k = time * (0.045 - band * 0.012);
  float w = 0.48 * (0.5 + 0.5 * sin(a * 7.0 + k * 1.9 + sin(v.y * 4.5 + a * 3.0) * 1.4)) + 0.34 * (0.5 + 0.5 * cos(a * 17.0 - k * 1.3 + cos(v.y * 7.0 - a * 5.0) * 1.2)) + 0.18 * (0.5 + 0.5 * sin(a * 29.0 + k * 2.6));
  float thick = smoothstep(0.0, 0.28, v.y) * (1.0 - smoothstep(0.42, 1.0, v.y)) * smoothstep(0.26, 0.86, w) * (band < 0.5 ? 0.16 : band < 1.5 ? 0.30 : 0.26);
  if (thick < 0.004) discard;
  gl_FragColor = vec4(pow(max(mix(mist, peak, v.y * 0.10), 0.0), vec3(2.2)), thick);
  ${FINISH}
}` };

/** A ring of mountains, one sheet seen from inside. */
function range(radius, most, which, random) {
  const lattice = Float32Array.from({ length: 65536 }, random.next);
  const noise = (x, y) => {
    const i = Math.floor(x), j = Math.floor(y), u = (x - i) ** 2 * (3 - 2 * (x - i)), v = (y - j) ** 2 * (3 - 2 * (y - j)), at = (a, b) => lattice[(b & 255) * 256 + (a & 255)];
    return mix(mix(at(i, j), at(i + 1, j), u), mix(at(i, j + 1), at(i + 1, j + 1), u), v);
  };
  const layered = (x, y, n) => { let s = 0, a = 0.5, all = 0; for (; n > 0; n--) { s += a * noise(x, y); all += a; a *= 0.5; x = x * 2 + 17.3; y = y * 2 + 9.1; } return s / all; };
  const crest = (x, y, n) => 1 - Math.abs(2 * layered(x, y, n) - 1);
  const ROUND = 1200, UP = 14, place = [], share = [], ring = [], corners = [];
  for (let i = 0; i <= ROUND; i++) {
    const a = (i % ROUND) / ROUND * 2 * Math.PI, c = Math.cos(a), s = Math.sin(a), x = c * 3.2 + 11.7, z = s * 3.2 + 7.3;
    const chain = clamp((layered(x * 0.72, z * 0.72, 3) - 0.34) / 0.32) ** 1.15;
    const tall = clamp(chain * clamp(0.60 * crest(x * 2.1, z * 2.1, 4) + 0.30 * crest(x * 4.8 + 40, z * 4.8, 3) + 0.12 * crest(x * 17 + 80, z * 17, 4)) ** 1.45);
    for (let j = 0; j <= UP; j++) {
      const r = radius + j / UP * tall * 420;
      place.push(c * r, mix(-16, tall * most - 14, j / UP), s * r); share.push(tall * j / UP); ring.push(which);
      if (i < ROUND && j < UP) { const k = i * (UP + 1) + j; corners.push(k, k + 1, k + UP + 1, k + 1, k + UP + 2, k + UP + 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(place, 3));
  g.setAttribute("share", new THREE.Float32BufferAttribute(share, 1));
  g.setAttribute("which", new THREE.Float32BufferAttribute(ring, 1));
  g.setIndex(corners);
  return g;
}

/**
 * A world part, which takes over the stage's lights, background and fog while it is on. hour is from 0 to 24 and
 * dayLength is how many seconds a day takes; Infinity holds the sun still. Effects: day, stars, aurora and haze.
 * With day off it is always the daylight of a bare stage.
 */
export function makeSky(stage, { biome, hour, dayLength } = {}) {
  if (!Array.isArray(biome?.fog)) throw new TypeError("a sky needs a biome, as biome(name) gives it");
  const { scene, sunLight, skyLight } = stage, more = moreOf(biome), day = makeDay({ hour, dayLength }), random = makeRandom("the sky");
  const on = { day: true, stars: true, aurora: true, haze: true };
  const s = [0, 0, 0], colour = (v) => ({ value: new THREE.Color(v ?? 0) }), number = (v = 0) => ({ value: v }), vector = () => ({ value: new THREE.Vector3() });
  const u = {
    horizon: colour(), top: colour(), glow: colour(), tint: colour(), sun: vector(), moon: vector(), sunColour: colour(), light: vector(), lit: number(1),
    day: number(1), warm: number(), night: number(), aurora: number(), time: number(), snow: number(more.snow), mist: vector(), ridge: vector(), peak: vector(),
  };
  const horizon = display(biome.fog), top = display(biome.sky);
  display(more.glow.map((c) => c ** 0.86), u.glow.value);
  const raw = biome.fog.map((c) => c ** (1 / 0.86));         // hair trigger's skyHorizon
  const ridge = new THREE.Vector3(...biome.sea.map((c, i) => mix(c, raw[i] * 0.4, 0.45)));
  const peak = new THREE.Vector3(...raw.map((c, i) => clamp(mix(c, more.glow[i], 0.48) + 0.16)));
  const skyColour = display(raw.map((c) => 0.45 + 0.75 * c)), cool = new THREE.Color(0.55, 0.66, 1), sunrise = new THREE.Color(1, 0.55, 0.32), noon = new THREE.Color(1, 0.96, 0.90);
  const fog = new THREE.FogExp2(0, more.haze * 1.35), back = new THREE.Color(), glowing = new THREE.Color(), moonLight = new THREE.DirectionalLight(new THREE.Color(0.58, 0.70, 1), 0);
  const earth = display(biome.sand.map((c) => c * 0.8));

  let made = null, drawn = true, now = 0, found = null;
  function build() {
    const group = new THREE.Group(), far = new THREE.Group(), haze = new THREE.Group(), used = [];
    const keep = (x) => { used.push(x); return x; };
    const look = (shader, more = {}) => keep(new THREE.ShaderMaterial({ uniforms: u, vertexShader: shader.vertex, fragmentShader: shader.fragment, fog: false, ...more }));
    const add = (to, geometry, material, order) => { const m = new THREE.Mesh(keep(geometry), material); m.frustumCulled = false; m.renderOrder = order; to.add(m); return m; };
    group.name = "sky";
    add(far, new THREE.SphereGeometry(22000, 56, 36), look(DOME, { side: THREE.BackSide, depthWrite: false }), -3);

    const places = [], starry = random.stream("stars");
    for (let i = 0; i < 900; i++) {
      const y = 0.06 + 0.94 * starry.next(), r = Math.sqrt(1 - y * y), a = starry.next() * 2 * Math.PI;
      places.push(Math.cos(a) * r * 20500, y * 20500, Math.sin(a) * r * 20500);
    }
    const points = keep(new THREE.BufferGeometry());
    points.setAttribute("position", new THREE.Float32BufferAttribute(places, 3));
    const stars = new THREE.Points(points, keep(new THREE.PointsMaterial({ color: 0xdfe8ff, size: 1.8 * stage.renderer.getPixelRatio(), sizeAttenuation: false, transparent: true, depthWrite: false, fog: false })));
    stars.frustumCulled = false;
    stars.renderOrder = -2;
    far.add(stars);

    const rock = look(MOUNTAINS, { side: THREE.DoubleSide });
    add(haze, range(6400, 520, 0, random.stream("near mountains")), rock, -1);
    add(haze, range(11200, 980, 1, random.stream("far mountains")), rock, -1);
    const veil = look(MIST, { side: THREE.DoubleSide, transparent: true, depthWrite: false });
    [[2350, -9, 145], [5350, -11, 340], [9400, 45, 620]].forEach(([radius, low, high], i) => {
      const g = new THREE.CylinderGeometry(radius, radius * 1.04, high, 128, 1, true).translate(0, low + high / 2, 0);
      g.setAttribute("which", new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count).fill(i), 1));
      add(i ? haze : group, g, veil, 3);                     // the nearest hangs off the island's beaches, the rest far from the eye
    });
    group.add(far, haze);
    return { group, far, haze, stars, near: group.children.find((c) => c.isMesh), used };
  }

  function takeOver() {
    found = {
      sun: [sunLight.position.clone(), sunLight.color.clone(), sunLight.intensity], sky: [skyLight.color.clone(), skyLight.groundColor.clone(), skyLight.intensity],
      background: scene.background, fog: scene.fog,
    };
    made = build();
    made.group.visible = drawn;
    scene.add(made.group, moonLight, moonLight.target);
    light(now, null);
  }
  function giveBack() {
    if (!made) return;
    sunLight.position.copy(found.sun[0]); sunLight.color.copy(found.sun[1]); sunLight.intensity = found.sun[2];
    skyLight.color.copy(found.sky[0]); skyLight.groundColor.copy(found.sky[1]); skyLight.intensity = found.sky[2];
    scene.background = found.background;
    scene.fog = found.fog;
    scene.remove(made.group, moonLight, moonLight.target);
    for (const thing of made.used) thing.dispose();
    made = found = null;
  }

  function sun(t, out = []) {
    if (!on.day) { out[0] = DAYLIGHT[0]; out[1] = DAYLIGHT[1]; out[2] = DAYLIGHT[2]; return out; }
    return sunAt(day.hourAt(t), out);
  }

  /** The light and the colours of one moment: hair trigger's htDnApplyState. */
  function light(t, camera) {
    sun(t, s);
    const sine = on.day ? sine_of(s[1]) : 1, bright = on.day ? daylight(sine) : 1, warm = on.day ? dusk(sine) : 0, night = 1 - bright;
    const tint = [(0.40 + 0.60 * bright) * (1 + 0.10 * warm), (0.44 + 0.56 * bright) * (1 - 0.10 * warm), (0.57 + 0.43 * bright) * (1 - 0.24 * warm)];
    u.sun.value.set(...s);
    u.moon.value.set(-s[0], Math.max(0.38, -s[1]), 0.6).normalize();   // never straight overhead, where it would show no shapes
    u.light.value.copy(night > 0.5 ? u.moon.value : u.sun.value);
    u.lit.value = Math.abs(2 * bright - 1);                  // so that the light on the mountains does not jump as it changes sides
    u.day.value = bright; u.warm.value = warm; u.night.value = night; u.time.value = t;
    u.aurora.value = on.aurora && more.aurora ? 1 : 0;
    u.tint.value.setRGB(...tint.map((c) => c ** 2.2));
    // colours are paler at night, or a blue sky would be a strong royal blue
    const pale = 0.45 * night;
    for (const [name, base] of [["horizon", horizon], ["top", top]]) { const grey = 0.2126 * base.r + 0.7152 * base.g + 0.0722 * base.b; u[name].value.setRGB(mix(base.r, grey, pale), mix(base.g, grey, pale), mix(base.b, grey, pale)); }
    for (const [name, base] of [["ridge", ridge], ["peak", peak]]) {
      const grey = 0.2126 * base.x + 0.7152 * base.y + 0.0722 * base.z;
      u[name].value.set(mix(base.x, grey, pale) * tint[0], mix(base.y, grey, pale) * tint[1], mix(base.z, grey, pale) * tint[2]);
    }

    sunLight.color.lerpColors(sunrise, noon, smooth(0.02, 0.45, sine));
    sunLight.intensity = SUN * bright * smooth(0, 0.08, sine);                     // none of it from below the horizon
    u.sunColour.value.copy(sunLight.color).multiplyScalar(smooth(-0.10, 0.10, sine));
    sunLight.position.set(...s).multiplyScalar(800).add(sunLight.target.position);
    moonLight.intensity = MOON * night;
    moonLight.position.copy(u.moon.value).multiplyScalar(800);
    skyLight.color.copy(skyColour).lerp(cool, 0.55 * night);
    skyLight.groundColor.copy(earth);
    // the moon stands lowest just after sunset and lights level ground least then. The sky makes up for it, and glows a
    // while after the sun is gone, or twilight would be darker than midnight
    skyLight.intensity = SKY * (NIGHT + (1 - NIGHT) * bright) + (1 - smooth(0, 0.45, sine)) * 2.3 * MOON * (0.95 - u.moon.value.y)
      + AFTERGLOW * smooth(-0.5, 0.25, sine) * (1 - smooth(0.2, 0.7, sine));

    back.copy(u.horizon.value).multiply(u.tint.value);
    back.r += 0.004 * night; back.g += 0.007 * night; back.b += 0.018 * night;
    // the far sea and land go over into the sky just above them, which is a little brighter than the horizon's own colour
    fog.color.copy(u.horizon.value).multiplyScalar(1.22).add(glowing.setRGB(0.17 * warm, 0.065 * warm, 0.02 * warm)).multiply(u.tint.value);
    u.mist.value.set(...fog.color.toArray().map((c) => c ** (1 / 2.2)));        // and so do the feet of the mountains
    if (stage.renderer.toneMapping === THREE.ACESFilmicToneMapping) filmed(fog.color, stage.renderer.toneMappingExposure);
    scene.background = back;
    scene.fog = on.haze ? fog : null;
    made.haze.visible = made.near.visible = on.haze;
    made.stars.visible = on.stars && night > 0.02;
    made.stars.material.opacity = 0.85 * night * night;
    made.stars.rotation.y = (on.day ? day.hourAt(t) : 12) / 24 * 2 * Math.PI;
    if (camera) for (const g of [made.far, made.haze]) g.position.set(camera.position.x, g === made.far ? camera.position.y : 0, camera.position.z);
  }

  takeOver();
  return {
    phase: "air",
    /** The unit vector towards the sun; its y is below 0 at night. */
    sun,
    /** Make it this hour at the time t. A world gives its own t, so there setHour(hour) is right even while this is off or hidden. */
    setHour(h, t = now) { day.set(h, t); },
    setEffect(name, value) {
      if (!Object.hasOwn(on, name)) throw new Error(`a sky has no effect called ${name}; it has ${Object.keys(on).join(", ")}`);
      on[name] = Boolean(value);
    },
    step(t, dt) { now = t + dt; },
    draw({ t, camera }) { light(t, camera); },
    setOn(value) { if (value) takeOver(); else giveBack(); },
    setDrawn(value) { drawn = value; if (made) made.group.visible = value; },
    dispose: giveBack,
  };
}
