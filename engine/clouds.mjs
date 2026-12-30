// The clouds of a world, drawn: the four layers of cloud-grid.mjs as one bank with depth, and the shade they throw.
// The bank's shape and light are hair trigger's, by the same author, MIT.
import * as THREE from "three";
import { CELLS, makeCloudGrid, sample, SPAN, STEP } from "./cloud-grid.mjs";

const LOW = 285, HIGH = 595, REACH = 6200;                   // the bank, and how far from the eye it is drawn, in metres
const ALL = CELLS * CELLS, SIDE = 64;                        // SIDE: the block of noise, in cells
const WEIGH = [0.36, 0.30, 0.22, 0.12];                      // how much of the shade each layer makes
const smooth = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

/** Three kinds of noise in one block that repeats: lumps, round billows, and grain. */
function lumps(random) {
  const out = new Uint8Array(SIDE ** 3 * 4);
  const layer = (waves) => {
    const at = Float32Array.from({ length: waves ** 3 }, random.next), values = new Float32Array(SIDE ** 3);
    const place = Array.from({ length: SIDE }, (_, i) => { const x = i / SIDE * waves, a = Math.floor(x), f = x - a; return [a, (a + 1) % waves, f * f * (3 - 2 * f)]; });
    let n = 0;
    for (const [z0, z1, w] of place) for (const [y0, y1, v] of place) for (const [x0, x1, u] of place) {
      const row = (y, z) => { const r = (z * waves + y) * waves; return at[r + x0] * (1 - u) + at[r + x1] * u; };
      values[n++] = (row(y0, z0) * (1 - v) + row(y1, z0) * v) * (1 - w) + (row(y0, z1) * (1 - v) + row(y1, z1) * v) * w;
    }
    return values;
  };
  const [a, b, c, d, round] = [4, 8, 16, 32, 9].map(layer);
  for (let i = 0; i < a.length; i++) {
    out[4 * i] = 255 * (0.54 * a[i] + 0.26 * b[i] + 0.13 * c[i] + 0.07 * d[i]);
    out[4 * i + 1] = 255 * (1 - Math.abs(2 * round[i] - 1));
    out[4 * i + 2] = 256 * random.next();                    // where along its first stride a pixel starts, or strides would show as bands
  }
  return out;
}

const VERTEX = `varying vec3 at;
void main() { vec4 p = modelMatrix * vec4(position, 1.0); at = p.xyz; gl_Position = projectionMatrix * viewMatrix * p; }`;
const FRAGMENT = `precision highp sampler3D;
varying vec3 at;
uniform sampler2D before, after; uniform sampler3D lumps;
uniform float blend, sunlight; uniform vec2 drift, lean; uniform vec3 sun, sunColour, skyColour, haze;
const float LOW = ${LOW}.0, HIGH = ${HIGH}.0, REACH = ${REACH}.0;

vec4 layers(vec2 p) { p = p / ${SPAN}.0 + 0.5; return mix(texture(before, p), texture(after, p), blend); }
float edge(vec2 p) { return 1.0 - smoothstep(0.62 * REACH, 0.97 * REACH, distance(p, cameraPosition.xz)); }
float phase(float mu, float g) { return (1.0 - g * g) / (12.566 * pow(max(0.05, 1.0 + g * g - 2.0 * g * mu), 1.5)); }

float thick(vec3 p) {
  float far = edge(p.xz);
  if (far <= 0.005) return 0.0;
  float h = clamp((p.y - LOW) / (HIGH - LOW), 0.0, 1.0), s = h * 3.0;
  vec4 w = layers(p.xz);
  float water = s < 1.0 ? mix(w.r, w.g, s) : s < 2.0 ? mix(w.g, w.b, s - 1.0) : mix(w.b, w.a, s - 2.0);
  float mask = smoothstep(0.15, 0.90, water);
  if (mask <= 0.004) return 0.0;
  float body = smoothstep(0.0, 0.13, h) * (1.0 - smoothstep(0.30 + 0.68 * mask, 1.0, h));
  if (body <= 0.004) return 0.0;
  // the lumps are carried along with the bank, and lean with height by a fixed amount
  vec3 q = vec3(p.x - drift.x - lean.x * h, p.y, p.z - drift.y - lean.y * h);
  vec2 n = texture(lumps, vec3(q.x / 2400.0, q.y / 600.0, q.z / 2400.0)).rg;
  float shape = mask * body * 1.36 - (1.0 - clamp(n.x * 2.0 - 0.5, 0.0, 1.0)) * 0.72 - (1.0 - n.y) * 0.16 * (0.4 + 0.6 * h);
  if (shape <= -0.10) return 0.0;
  // small wisps eat into its edges
  shape -= (1.0 - texture(lumps, vec3(q.x / 480.0, q.y / 200.0, q.z / 480.0)).r) * 0.85 * (1.0 - clamp(shape, 0.0, 1.0)) - 0.28;
  return clamp(shape * 2.45, 0.0, 1.0) * far;
}

void main() {
  vec3 from = cameraPosition, way = normalize(at - from);
  float mu = dot(way, sun), facing = mix(0.22, 1.0, clamp(phase(mu, 0.58) * 1.9 + phase(mu, -0.25) * 0.5, 0.0, 1.8));
  vec3 bright = sunColour * sunlight * 0.30 + skyColour * 0.34, belly = skyColour * 0.20 + haze * 0.42;
  vec3 colour = vec3(0.0); float left = 1.0, sum = 0.0, far = 0.0;
#ifdef DEPTH
  float up = abs(way.y) < 1e-5 ? 1e-5 : way.y, a = (LOW - from.y) / up, b = (HIGH - from.y) / up;
  float start = max(min(a, b), 0.0), end = min(min(max(a, b), length(at - from)), start + 3400.0);
  if (end <= start + 1.0 || start > REACH * 1.4) discard;
  float stride = (end - start) / float(STEPS), first = texelFetch(lumps, ivec3(ivec2(gl_FragCoord.xy) * ivec2(37, 23) % 64, int(gl_FragCoord.x / 64.0 + gl_FragCoord.y / 7.0) % 64), 0).b;
  for (int i = 0; i < STEPS; i++) {
    if (left < 0.025) break;
    float t = start + (float(i) + first) * stride;
    vec3 p = from + way * t;
    float d = thick(p);
    if (d <= 0.006) continue;
    float h = clamp((p.y - LOW) / (HIGH - LOW), 0.0, 1.0), through = exp(-thick(p + sun * 68.0) * 2.85);
    float light = clamp(through * (1.0 - 0.55 * exp(-d * 4.2)) * (0.45 + 0.75 * facing), 0.0, 1.45);
    vec3 c = mix(belly * (0.68 + 0.44 * h), bright, clamp(light * 0.82 + h * 0.22, 0.0, 1.0));
    c += sunColour * sunlight * 0.10 * pow(max(mu, 0.0), 5.0) * through * (1.0 - d * 0.55);
    float stay = exp(-d * stride * 0.0135), w = left * (1.0 - stay);
    colour += c * w; far += t * w; sum += w; left *= stay;
  }
#else
  for (int i = 0; i < 4; i++) {                              // four flat sheets, the nearest first
    int k = way.y > 0.0 ? i : 3 - i;
    float t = (305.0 + 85.0 * float(k) - from.y) / way.y;
    if (!(t > 0.0) || t > REACH * 1.4) continue;
    vec3 p = from + way * t;
    vec2 n = texture(lumps, vec3((p.x - drift.x) / 2400.0, p.y / 600.0, (p.z - drift.y) / 2400.0)).rg;
    float w = left * 0.6 * edge(p.xz) * smoothstep(0.30, 0.75, layers(p.xz)[k] - 0.3 * (1.0 - n.x));
    colour += mix(belly, bright, 0.45 + 0.15 * float(k)) * w; far += t * w; sum += w; left -= w;
  }
#endif
  float cover = min(1.0 - left, 0.96);
  if (cover < 0.010) discard;
  colour = mix(colour / sum, haze, min(1.0 - exp(-pow(far / sum * 0.000135, 1.55)), 0.80));
  gl_FragColor = vec4(colour, cover);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

/**
 * A world part. wind(x, y, z, t, out) carries the clouds, ground has the hills that lift them, and sun(t, out) is where
 * their light comes from. cover, from 0 to 1, is how much of the sky they take. Effects: layers, the clouds themselves;
 * depth, without which they are four flat sheets; and shadows, without which shade is 0. It draws in the light and haze
 * the stage has at that moment, whoever set them.
 */
export function makeClouds(stage, { wind, ground, sun, random, cover = 0.5 }) {
  const grid = makeCloudGrid({ wind, ground, random, cover }), detail = random.stream("cloud detail"), block = lumps(detail);
  const on = { layers: true, depth: true, shadows: true }, s = [0, 1, 0], light = [0, 1, 0];
  let drawn = true, made = null, shown = -1, last = 0;
  const u = {
    before: { value: null }, after: { value: null }, lumps: { value: null }, blend: { value: 0 }, sunlight: { value: 1 },
    drift: { value: new THREE.Vector2() }, lean: { value: new THREE.Vector2() },
    sun: { value: new THREE.Vector3() }, sunColour: { value: new THREE.Color() }, skyColour: { value: new THREE.Color() }, haze: { value: new THREE.Color(0.4, 0.6, 0.75) },
  };

  function build() {
    const sheet = () => {
      const t = new THREE.DataTexture(new Uint16Array(ALL * 4), CELLS, CELLS, THREE.RGBAFormat, THREE.HalfFloatType);
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.magFilter = t.minFilter = THREE.LinearFilter;
      return t;
    };
    const noise = new THREE.Data3DTexture(block, SIDE, SIDE, SIDE);
    noise.wrapS = noise.wrapT = noise.wrapR = THREE.RepeatWrapping;
    noise.magFilter = noise.minFilter = THREE.LinearFilter;
    noise.needsUpdate = true;
    const look = (defines) => new THREE.ShaderMaterial({ uniforms: u, defines, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, depthWrite: false, side: THREE.BackSide, fog: false });
    made = { sheets: [sheet(), sheet()], noise, deep: look({ DEPTH: 1, STEPS: 36 }), flat: look({}) };
    made.mesh = new THREE.Mesh(new THREE.BoxGeometry(2 * REACH, HIGH - LOW, 2 * REACH), made.deep);
    made.mesh.name = "clouds";
    made.mesh.frustumCulled = false;
    made.mesh.renderOrder = 4;
    made.mesh.visible = drawn && on.layers;
    // the light of this very picture, though a sky that sets it may be drawn after this part
    made.mesh.onBeforeRender = () => {
      u.sunColour.value.copy(stage.sunLight.color);
      u.sunlight.value = stage.sunLight.intensity;
      u.skyColour.value.copy(stage.skyLight.color).multiplyScalar(stage.skyLight.intensity);
      if (stage.scene.background?.isColor) u.haze.value.copy(stage.scene.background);
      for (const m of [made.deep, made.flat]) m.uniformsNeedUpdate = true;
    };
    u.lumps.value = noise;
    shown = -1;
    stage.scene.add(made.mesh);
  }
  function drop() {
    if (!made) return;
    stage.scene.remove(made.mesh);
    for (const thing of [...made.sheets, made.noise, made.deep, made.flat, made.mesh.geometry]) thing.dispose();
    u.before.value = u.after.value = u.lumps.value = null;
    made = null;
  }
  function fill(texture, water) {
    const { data } = texture.image, half = THREE.DataUtils.toHalfFloat;
    for (let i = 0; i < ALL; i++) for (let k = 0; k < 4; k++) data[4 * i + k] = half(water[k * ALL + i]);
    texture.needsUpdate = true;
  }

  build();
  return {
    phase: "air",
    grid,
    /** How much of the sun the clouds keep from a place on the ground or the sea, from 0 to 1, as of the last step. */
    shade(x, z) {
      if (!on.shadows || !on.layers || s[1] <= 0) return 0;
      const far = Math.max(0, 390 - Math.max(0, ground.height(x, z))) / Math.max(0.18, s[1]), a = x + s[0] * far, b = z + s[2] * far, k = grid.blend;
      let water = 0;
      for (let n = 0; n < 4; n++) water += WEIGH[n] * (sample(grid.before, a, b, n * ALL) * (1 - k) + sample(grid.after, a, b, n * ALL) * k);
      return smooth(0.18, 0.72, water) * smooth(0, 0.1, s[1]);
    },
    setEffect(name, value) {
      if (!Object.hasOwn(on, name)) throw new Error(`clouds have no effect called ${name}; they have ${Object.keys(on).join(", ")}`);
      on[name] = Boolean(value);
      if (made) made.mesh.visible = drawn && on.layers;
    },
    step(t, dt) {
      last = dt;
      grid.step(t, dt);
      sun(t + dt, s);
    },
    draw({ t, blend, camera }) {
      if (shown !== grid.version) {
        if (shown === grid.version - 1) made.sheets.reverse(); else fill(made.sheets[0], grid.before);
        fill(made.sheets[1], grid.after);
        [u.before.value, u.after.value] = made.sheets;
        shown = grid.version;
      }
      // blend is where the drawn moment is in the last step; the grid counts from the end of it
      const k = grid.blend - (1 - blend) * last / STEP, [a, b] = grid.drift;
      u.blend.value = Math.max(0, k);
      u.drift.value.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k);
      u.lean.value.set(b[0] - a[0], b[1] - a[1]).multiplyScalar(9.5 / STEP);
      u.sun.value.fromArray(sun(t, light));
      made.mesh.material = on.depth ? made.deep : made.flat;
      made.mesh.position.set(camera.position.x, (LOW + HIGH) / 2, camera.position.z);
    },
    setOn(value) { if (value) build(); else drop(); },
    setDrawn(value) { drawn = value; if (made) made.mesh.visible = value && on.layers; },
    dispose: drop,
  };
}
