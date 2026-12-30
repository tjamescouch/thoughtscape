// The picture of the ground: one curved surface through its true heights, with rock, wet shore, shadows and plants.
// The look is hair trigger's, by the same author, MIT. Nothing here decides an outcome, and it reads no clock.
import * as THREE from "three";
import { makeRandom } from "./random.mjs";
import { character, makePlants } from "./terrain-plants-draw.mjs";
import { EVERYWHERE } from "./terrain.mjs";
import { DAYLIGHT } from "./world.mjs";

const RUNGS = [65, 129, 257, 385];                          // mesh points a side, coarsest first
const POINTS = 770;                                          // mesh points worked out in a step: a count, never a time
const CHANGED = 65 * 65, SAND = 129 * 129;                   // the most in a step where the ground has changed, and for loose sand, which is quick to look up
const TILE = 16;                                             // mesh squares a side of one drawn tile
const SHADOWS = 1024;                                        // cells a side of the map that shadows are walked over
const COVER = 128, COVER_ROWS = 8;                           // the map of water and cloud shade, and its rows read in a step
const DARKEST = 0.34;                                        // black sand is drawn at least this light, or no shape shows in it
const EFFECTS = ["refine", "smooth", "shadows", "material", "plants"];

// ---- shader text ----
// The mesh points are held in a texture: height, slope along x, slope along z, and how the one changes along the other.
// Between four of them runs the bicubic Hermite patch, so the surface has no crease and meets every point exactly.
const SURFACE = `
uniform highp sampler2D tsMesh;
uniform float tsSide, tsHalf, tsEven;
// metres from the middle at u, from -1 to 1, and how fast that grows. Points are closer together in the middle.
vec2 tsAlong(vec2 u) { return tsHalf * (tsEven * u + (1.0 - tsEven) * u * u * u); }
vec2 tsStretch(vec2 u) { return tsHalf * (tsEven + 3.0 * (1.0 - tsEven) * u * u) * 2.0 / (tsSide - 1.0); }
// at g, counted in mesh squares: the place in xyz, and the slopes along x and z in slope
vec3 tsSurface(vec2 g, out vec2 slope) {
  vec2 c = clamp(floor(g), vec2(0.0), vec2(tsSide - 2.0)), f = g - c, u = g * 2.0 / (tsSide - 1.0) - 1.0;
  ivec2 i = ivec2(c);
  vec2 s0 = tsStretch(c * 2.0 / (tsSide - 1.0) - 1.0), s1 = tsStretch((c + 1.0) * 2.0 / (tsSide - 1.0) - 1.0);
  vec4 a = texelFetch(tsMesh, i, 0) * vec4(1.0, s0.x, s0.y, s0.x * s0.y);
  vec4 b = texelFetch(tsMesh, i + ivec2(1, 0), 0) * vec4(1.0, s1.x, s0.y, s1.x * s0.y);
  vec4 d = texelFetch(tsMesh, i + ivec2(0, 1), 0) * vec4(1.0, s0.x, s1.y, s0.x * s1.y);
  vec4 e = texelFetch(tsMesh, i + ivec2(1, 1), 0) * vec4(1.0, s1.x, s1.y, s1.x * s1.y);
  vec2 f2 = f * f, f3 = f2 * f;
  vec2 p1 = 3.0 * f2 - 2.0 * f3, p0 = 1.0 - p1, m0 = f3 - 2.0 * f2 + f, m1 = f3 - f2;
  vec2 q1 = 6.0 * (f - f2), n0 = 3.0 * f2 - 4.0 * f + 1.0, n1 = 3.0 * f2 - 2.0 * f;
  vec2 near = p0.x * a.xz + p1.x * b.xz + m0.x * a.yw + m1.x * b.yw, far = p0.x * d.xz + p1.x * e.xz + m0.x * d.yw + m1.x * e.yw;
  vec2 nearX = q1.x * (b.xz - a.xz) + n0.x * a.yw + n1.x * b.yw, farX = q1.x * (e.xz - d.xz) + n0.x * d.yw + n1.x * e.yw;
  float h = p0.y * near.x + p1.y * far.x + m0.y * near.y + m1.y * far.y;
  slope = vec2(p0.y * nearX.x + p1.y * farX.x + m0.y * nearX.y + m1.y * farX.y,
               q1.y * (far.x - near.x) + n0.y * near.y + n1.y * far.y) / tsStretch(u);
  vec2 xz = tsAlong(u);
  return vec3(xz.x, h, xz.y);
}
`;

// Hair trigger's shadows and soft occlusion, walked over a map of the ground with its trees, r, and without, g.
// Its lengths are for an island 3400 m wide; on another ground they grow or shrink with it.
const LIGHT = `
uniform sampler2D tsHigh;
uniform float tsShadows, tsTop, tsSize;
uniform vec3 tsSun;
float tsHighAt(vec2 xz) { return texture2D(tsHigh, xz / tsSize + 0.5).r; }
float tsLift(vec3 p) { return max(p.y, texture2D(tsHigh, p.xz / tsSize + 0.5).g); }
// 1 in the sun, 0 in shadow. The steps grow with distance, so near edges stay sharp and far ridges go soft.
float tsSunlit(vec3 p, vec3 n) {
  float k = tsSize / 3400.0;
  if (tsShadows < 0.5 || tsSun.y <= 0.0 || max(abs(p.x), abs(p.z)) > 0.497 * tsSize) return 1.0;
  vec3 o = vec3(p.x, tsLift(p), p.z) + n * 1.2 * k;
  float seen = 1.0, t = 2.0;
  for (int i = 0; i < 22; i++) {
    vec3 q = o + tsSun * t * k;
    if (q.y > tsTop || max(abs(q.x), abs(q.z)) > 0.5 * tsSize) break;
    seen = min(seen, 0.5 + 0.5 * ((q.y - tsHighAt(q.xz)) / k + 0.6 + t * 0.012) / (0.35 + t * 0.035));
    if (seen <= 0.0) return 0.0;
    t = t * 1.185 + 1.6;
  }
  seen = clamp(seen, 0.0, 1.0);
  return seen * seen * (3.0 - 2.0 * seen);
}
float tsOpen(vec3 p) {
  float k = tsSize / 3400.0, o = 0.0;
  if (tsShadows < 0.5 || max(abs(p.x), abs(p.z)) > 0.47 * tsSize) return 1.0;
  p.y = tsLift(p);
  for (int i = 0; i < 8; i++) {
    float a = float(i) * 0.7853982 + 0.3;
    vec2 way = vec2(cos(a), sin(a)) * k;
    o += clamp(((tsHighAt(p.xz + way * 9.0) - p.y) / k - 1.5) / 14.0, 0.0, 1.0) * 0.5;
    o += clamp(((tsHighAt(p.xz + way * 70.0) - p.y) / k - 4.0) / 90.0, 0.0, 1.0) * 0.8;
  }
  return clamp(1.0 - o / 8.0 * 1.15, 0.25, 1.0);
}
`;
/** Three.js's loop over the lights, with the one that stands where the sun does scaled by how much of it gets here. */
const lights = (seen) => {
  const at = "getDirectionalLightInfo( directionalLight, directLight );", chunk = THREE.ShaderChunk.lights_fragment_begin;
  if (!chunk.includes(at)) throw new Error("terrain-draw.mjs is written for three.js 0.160.0");
  return `float tsSeen = ${seen};\nvec3 tsSunView = normalize((viewMatrix * vec4(tsSun, 0.0)).xyz);\n`
    + chunk.replace(at, `${at}\n\t\tif (dot(directLight.direction, tsSunView) > 0.9995) directLight.color *= tsSeen;`);
};

const NOISE = `
float tsHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float tsNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(tsHash(i), tsHash(i + vec2(1.0, 0.0)), u.x), mix(tsHash(i + vec2(0.0, 1.0)), tsHash(i + vec2(1.0, 1.0)), u.x), u.y);
}
const mat2 tsTurn = mat2(0.80, -0.60, 0.60, 0.80), tsTurn2 = mat2(0.60, 0.80, -0.80, 0.60);
float tsRough(vec2 p) {
  float s = 0.54 * tsNoise(p); p = tsTurn * p * 2.13 + vec2(7.3, 19.1);
  s += 0.29 * tsNoise(p); p = tsTurn * p * 2.17 + vec2(31.7, 11.4);
  return s + 0.17 * tsNoise(p);
}
// how high the grain of the ground stands close by: ripples in sand, clods in a forest, ridges in snow, grit elsewhere
float tsGrain(vec2 wp, float steep, float wMed, float wFine, float wMicro) {
  vec2 p0 = tsTurn * (wp * 0.95), warp = vec2(tsNoise(p0 * 0.55 + vec2(3.1, 7.4)), tsNoise(p0 * 0.55 + vec2(11.8, 2.9))) - 0.5;
  p0 += warp * 0.75;
  float n0 = tsRough(p0), n1 = tsRough(tsTurn2 * (wp * 3.8 + warp * 0.55) + vec2(17.3, 9.1));
  float n2 = tsNoise(tsTurn * (wp * 16.5) + vec2(41.7, 23.5)), n3 = tsNoise(tsTurn2 * (wp * 54.0) + vec2(13.9, 57.2));
  float ridge0 = 1.0 - abs(n0 * 2.0 - 1.0), ridge1 = 1.0 - abs(n1 * 2.0 - 1.0), h;
  if (tsGround < 0.5) {
    float patchy = smoothstep(0.48, 0.66, tsNoise(wp * 0.045 + 4.7)) * (1.0 - smoothstep(0.05, 0.16, steep));
    h = mix(sin(p0.x * 7.2 + p0.y * 2.6 + n0 * 4.2) * 0.08 * patchy + (n0 - 0.5) * 0.50, ridge0 - 0.5, steep);
  } else if (tsGround < 1.5) {
    h = (ridge0 - 0.5) * 0.55 + (n1 - 0.5) * 0.45;
  } else if (tsGround < 2.5) {
    float patchy = smoothstep(0.50, 0.70, tsNoise(wp * 0.04 + 9.2)) * (1.0 - smoothstep(0.05, 0.18, steep));
    h = mix(sin(p0.x * 3.1 - p0.y * 4.0 + n0 * 5.6) * 0.07 * patchy + (n0 - 0.5) * 0.34, ridge0 - 0.5, steep);
  } else {
    h = (ridge0 - 0.5) * 0.58 + (n0 - 0.5) * 0.42;
  }
  float layers = (0.5 - abs(tsNoise(tsTurn * vec2(wp.x * 2.2 + wp.y * 1.8, wp.y * 7.8)) * 2.0 - 1.0)) * steep * 0.48;
  return (h + layers) * wMed + ((n1 - 0.5) * 0.65 + (ridge1 - 0.5) * 0.35) * 0.38 * wFine + ((n2 - 0.5) * 0.62 + (n3 - 0.5) * 0.38) * 0.24 * wMicro;
}
`;

const GROUND_HEAD = `
varying vec3 tsAt;
varying vec3 tsUp;
uniform float tsMaterial, tsGround, tsLush, tsTime, tsReach;
uniform vec3 tsSand, tsLeaf, tsSnow, tsRockDark, tsRockLight, tsShallow, tsSea;
uniform sampler2D tsCover;                                   // r: height of the water times g, g: whether there is any, b: cloud shade
${LIGHT}${NOISE}
// the ground's own colour by height: shore, the land above it, and the tops
vec3 tsBands(vec3 p) {
  float h = p.y + 1.6 * tsReach * sin(p.x * 0.048 + p.z * 0.037) + 0.85 * tsReach * cos(p.x * 0.14 - p.z * 0.11);
  vec3 land = mix(mix(tsSand, tsSnow, 0.3), tsLeaf, tsLush), c = mix(tsSand, land, smoothstep(3.5, 38.0, h));
  c = mix(c, mix(land, tsSnow, 0.25), smoothstep(38.0, 125.0, h));
  c = mix(c, tsSnow, smoothstep(125.0, 240.0, h));
  return c * mix(1.0, 0.45, clamp(-p.y / 7.0, 0.0, 1.0));
}
`;
const GROUND_COLOUR = `
  diffuseColor.rgb *= tsBands(tsAt);
  #ifdef FLAT_SHADED
    vec3 tsFace = normalize(cross(dFdx(tsAt), dFdy(tsAt)));
  #else
    vec3 tsFace = normalize(tsUp);
  #endif
  float tsFar = length(tsAt - cameraPosition), tsSteep = clamp(1.0 - abs(tsFace.y), 0.0, 1.0), tsGrit = 0.0, tsRock = 0.0, tsWet = 0.0, tsSunk = 0.0;
  float tsMed = 0.0, tsFine = 0.0, tsMicro = 0.0;
  vec4 tsOver = texture2D(tsCover, tsAt.xz / tsSize + 0.5);
  if (tsMaterial > 0.5) {
    float wide = max(fwidth(tsAt.x), fwidth(tsAt.z));
    tsMed = 1.0 - smoothstep(24.0, 105.0, tsFar);
    tsFine = (1.0 - smoothstep(10.0, 44.0, tsFar)) * (1.0 - smoothstep(0.42, 1.15, wide * 6.4));
    tsMicro = (1.0 - smoothstep(3.5, 19.0, tsFar)) * (1.0 - smoothstep(0.42, 1.15, wide * 26.0));
    // rock breaks through on steep faces, in level layers and with a ragged edge; broad drifts keep it from looking flat
    float broad = tsRough(tsAt.xz * 0.0065), mid = tsRough(tsAt.xz * 0.045 + 13.0);
    tsRock = smoothstep(0.17, 0.30, tsSteep + (mid - 0.5) * 0.20 + (broad - 0.5) * 0.08) * tsReach;
    float layer = tsNoise(vec2(tsAt.y * 0.16 + mid * 2.4, broad * 3.0));
    diffuseColor.rgb *= 0.74 + 0.52 * mix(broad, mid, 0.45);
    diffuseColor.rgb = mix(diffuseColor.rgb, mix(tsRockDark, tsRockLight, clamp(layer * 0.75 + (mid - 0.5) * 0.7, 0.0, 1.0)), tsRock);
    if (tsMed > 0.001) {
      tsGrit = tsGrain(tsAt.xz, tsSteep, tsMed, tsFine, tsMicro);
      diffuseColor.rgb *= mix(vec3(0.94, 0.96, 1.03), vec3(1.05, 1.01, 0.94), clamp(0.5 + tsGrit * 1.4, 0.0, 1.0)) * clamp(1.0 + tsGrit * (0.30 + 0.18 * tsMicro), 0.68, 1.36);
    }
    // wet just above the water, and seen through it below
    float under = tsOver.r / max(tsOver.g, 0.001) - tsAt.y;
    tsWet = smoothstep(-0.75 * tsReach, 0.12 * tsReach, under) * smoothstep(0.02, 0.15, tsOver.g);
    if (tsWet > 0.001) {
      diffuseColor.rgb *= mix(1.0, 0.58, tsWet);
      if (under > 0.0) {
        tsSunk = tsWet * smoothstep(0.0, 0.3 * tsReach, under);
        vec2 a = tsAt.xz * 0.34 + vec2(tsTime * 0.21, -tsTime * 0.15), b = mat2(0.8, -0.6, 0.6, 0.8) * (tsAt.xz * 0.39) + vec2(-tsTime * 0.17, tsTime * 0.19);
        float glow = pow(clamp(1.0 - abs(tsNoise(a) + tsNoise(b) - 1.0), 0.0, 1.0), 3.6) * smoothstep(0.0, 0.3, under) * (1.0 - smoothstep(0.3, 12.0, under));
        vec3 bed = diffuseColor.rgb + mix(tsShallow, vec3(0.95, 0.98, 1.0), 0.55) * glow * 0.52 * tsReach;
        bed = mix(bed * exp(-vec3(0.34, 0.10, 0.065) * min(under, 26.0)), mix(tsShallow, tsSea, smoothstep(0.0, 18.0, under)), clamp(1.0 - exp(-under * 0.16), 0.0, 0.90));
        diffuseColor.rgb = mix(diffuseColor.rgb, bed, tsWet);
      }
    }
  }
`;

/** A colour of a biome as the shader wants it. */
const linear = (c, by = 1) => new THREE.Color().setRGB(...c.map((v) => Math.min(1, v * by)), THREE.SRGBColorSpace);

/**
 * A part, of phase terrain, that draws ground. biome is one of biomes.mjs. sun(t, out), shade(x, z) and
 * water { surface(x, z), isWet(x, z) } are other parts' functions; without them the ground is dry, under a fixed sun
 * and no cloud. The mesh covers ground.size metres, 3400 if it does not say, about the origin.
 */
export function makeTerrainView(stage, ground, { biome, sun, shade, water } = {}) {
  if (!biome?.sand) throw new TypeError("a terrain view needs a biome, as biome(name) of biomes.mjs gives");
  const { scene, renderer } = stage, size = ground.size ?? 3400, half = size / 2, kind = character(biome);
  const even = ground.cells ? 1 : 0.6;                        // an island's points are closer in the middle, as in hair trigger
  const top = ground.cells ? RUNGS.find((n) => n > ground.cells) ?? RUNGS.at(-1) : RUNGS.at(-1);    // no finer than the ground is
  const changed = ground.cells ? SAND : CHANGED, calm = matchMedia("(prefers-reduced-motion: reduce)");
  const effects = Object.fromEntries(EFFECTS.map((e) => [e, true]));

  // ---- the mesh points ----
  function makeMesh(side) {
    const along = Float64Array.from({ length: side }, (_, i) => { const u = i * 2 / (side - 1) - 1; return half * (even * u + (1 - even) * u * u * u); });
    const data = new Float32Array(side * side * 4), texture = new THREE.DataTexture(data, side, side, THREE.RGBAFormat, THREE.FloatType);
    // which points must be worked out, and how many that is in each row and in all
    const due = new Uint8Array(side * side).fill(1), owed = new Int32Array(side).fill(side), done = new Uint8Array(side);
    let left = side * side, row = 0, never = side, highest = -Infinity, lowest = Infinity;

    function work(j) {
      for (let i = 0; i < side; i++) {
        if (!due[j * side + i]) continue;
        due[j * side + i] = 0;
        const k = (j * side + i) * 4, h = ground.height(along[i], along[j]);
        data[k] = h; data[k + 1] = ground.gradX(along[i], along[j]); data[k + 2] = ground.gradZ(along[i], along[j]);
        if (h > highest) highest = h;
        if (h < lowest) lowest = h;
      }
      left -= owed[j];
      owed[j] = 0;
      if (!done[j]) { done[j] = 1; never--; }
    }
    /** How the slope along x changes along z, from the rows on either side. */
    function twist(j) {
      const a = Math.max(0, j - 1), b = Math.min(side - 1, j + 1), over = along[b] - along[a];
      for (let i = 0; i < side; i++) data[(j * side + i) * 4 + 3] = (data[(b * side + i) * 4 + 1] - data[(a * side + i) * 4 + 1]) / over;
    }
    return {
      side, texture,
      get whole() { return never === 0; },
      /** Points still to be worked out. */
      get left() { return left; },
      get highest() { return highest; },
      get lowest() { return lowest; },
      stale([x0, z0, x1, z1]) {
        const first = along.findIndex((v) => v >= x0), last = along.findLastIndex((v) => v <= x1);
        if (first < 0 || last < first) return;
        for (let j = 0; j < side; j++) {
          if (along[j] < z0 || along[j] > z1) continue;
          for (let k = j * side + first; k <= j * side + last; k++) if (!due[k]) { due[k] = 1; owed[j]++; left++; }
        }
      },
      /** Work out rows until count points are spent, at least one row. Gives the points spent. */
      build(count) {
        const was = never, rows = [];
        let spent = 0;
        for (let looked = 0; looked < side && spent < count; looked++, row = (row + 1) % side) {
          if (!owed[row]) continue;
          spent += owed[row];
          work(row);
          rows.push(row);
        }
        if (never === 0 && rows.length) {
          const again = was ? Array.from({ length: side }, (_, j) => j) : new Set(rows.flatMap((j) => [j - 1, j, j + 1]).filter((j) => j >= 0 && j < side));
          for (const j of again) twist(j);
          texture.needsUpdate = true;
        }
        return spent;
      },
    };
  }

  const uniforms = {
    tsMesh: { value: null }, tsSide: { value: 0 }, tsHalf: { value: half }, tsEven: { value: even }, tsParts: { value: 1 },
    tsHigh: { value: null }, tsShadows: { value: 0 }, tsTop: { value: 0 }, tsSize: { value: size }, tsSun: { value: new THREE.Vector3(...DAYLIGHT) },
    tsCover: { value: null }, tsMaterial: { value: 1 }, tsGround: { value: kind.ground }, tsLush: { value: kind.lush }, tsTime: { value: 0 }, tsReach: { value: Math.min(1, size / 300) },
    tsSand: { value: linear(biome.sand, Math.max(1, DARKEST / Math.max(...biome.sand))) }, tsLeaf: { value: linear(biome.leaf) }, tsSnow: { value: linear(biome.snow) },
    tsRockDark: { value: linear(biome.rock, 0.77) }, tsRockLight: { value: linear(biome.rock, 1.23) },
    tsShallow: { value: linear(biome.shallow) }, tsSea: { value: linear(biome.sea) },
  };

  // ---- the surface ----
  const group = new THREE.Group();
  group.name = "terrain";
  const material = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0.06 });
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = `attribute vec2 tsTile;\nuniform float tsParts;\nvarying vec3 tsAt;\nvarying vec3 tsUp;\n${SURFACE}` + sh.vertexShader
      .replace("#include <beginnormal_vertex>", `vec2 tsSlope; vec3 tsPlace = tsSurface((tsTile * ${TILE}.0 * tsParts + position.xz) / tsParts, tsSlope);
        vec3 objectNormal = normalize(vec3(-tsSlope.x, 1.0, -tsSlope.y));`)
      .replace("#include <begin_vertex>", "vec3 transformed = tsPlace; tsAt = tsPlace; tsUp = objectNormal;");
    sh.fragmentShader = GROUND_HEAD + sh.fragmentShader
      .replace("#include <color_fragment>", GROUND_COLOUR)
      .replace("#include <roughnessmap_fragment>", `#include <roughnessmap_fragment>
        roughnessFactor = mix(clamp(roughnessFactor - tsGrit * 0.16 * tsFine, 0.30, 1.0), 0.22, tsWet * 0.85);`)
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
        // broad unevenness in the shading alone, so that the long even ripples of the hills do not read as corduroy
        vec2 tsUneven = (vec2(tsRough((tsAt.xz + vec2(3.0, 0.0)) * 0.03), tsRough((tsAt.xz + vec2(0.0, 3.0)) * 0.03)) - tsRough(tsAt.xz * 0.03)) / 3.0;
        if (tsMaterial > 0.5) normal = normalize(normal - (viewMatrix * vec4(tsUneven.x, 0.0, tsUneven.y, 0.0)).xyz * 7.0 * tsReach * smoothstep(-6.0, 0.0, tsAt.y));
        if (tsMed > 0.001) {
          float e = mix(0.010, 0.075, smoothstep(1.8, 36.0, tsFar));
          float hx = tsGrain(tsAt.xz + vec2(e, 0.0), tsSteep, tsMed, tsFine, tsMicro) - tsGrit, hz = tsGrain(tsAt.xz + vec2(0.0, e), tsSteep, tsMed, tsFine, tsMicro) - tsGrit;
          vec3 up = normalize(tsFace - vec3(hx / e, 0.0, hz / e) * (0.12 + 0.08 * tsFine));
          normal = normalize(mix(normal, normalize((viewMatrix * vec4(up, 0.0)).xyz), tsMed * 0.94));
        }`)
      .replace("#include <lights_fragment_begin>", lights("tsSunlit(tsAt, tsFace) * (1.0 - 0.75 * tsOver.b)"))
      .replace("#include <aomap_fragment>", `#include <aomap_fragment>
        float tsAir = tsOpen(tsAt);
        reflectedLight.indirectDiffuse *= tsAir;
        reflectedLight.indirectSpecular *= tsAir * (1.0 - 0.6 * tsRock);
        reflectedLight.directDiffuse *= mix(1.0, tsAir, 0.35);
        // wet ground shines in air. Under water it does not: the shine is the water's own, and the water draws it
        reflectedLight.directSpecular *= 1.0 - tsSunk;
        reflectedLight.indirectSpecular *= 1.0 - tsSunk;`);
  };
  material.customProgramCacheKey = () => "ts-terrain";

  // One tile, drawn once for each place it goes. Its corners only say which point of the surface they are.
  const tiles = new Map();                                    // parts a mesh square is split into -> geometry
  const most = ((RUNGS.at(-1) - 1) / TILE) ** 2;
  function tileOf(parts) {
    if (tiles.has(parts)) return tiles.get(parts);
    const n = TILE * parts, g = new THREE.InstancedBufferGeometry(), at = new Float32Array((n + 1) ** 2 * 3), index = [];
    for (let j = 0, k = 0; j <= n; j++) for (let i = 0; i <= n; i++, k++) {
      at[k * 3] = i; at[k * 3 + 2] = j;
      if (i < n && j < n) index.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2);
    }
    g.setAttribute("position", new THREE.BufferAttribute(at, 3));
    g.setIndex(index);
    g.setAttribute("tsTile", new THREE.InstancedBufferAttribute(new Float32Array(most * 2), 2));
    tiles.set(parts, g);
    return g;
  }
  const surface = new THREE.Mesh(tileOf(1), material);
  surface.receiveShadow = true;                               // where the stage draws any
  surface.frustumCulled = false;                              // the tiles are looked at one by one instead
  group.add(surface);

  let mesh = null, next = null;                               // the one drawn, and a finer one being worked out
  let high = null, highStale = true;                          // the map for shadows, and whether it must be drawn again
  let seenTiles = "";
  function show(m) {
    mesh?.texture.dispose();
    mesh = m;
    uniforms.tsMesh.value = m.texture;
    uniforms.tsSide.value = m.side;
    bend();
    highStale = true;
  }
  /** Curved between the points, or straight. */
  function bend() {
    const parts = !effects.smooth ? 1 : mesh.side <= 129 ? 4 : 2;
    uniforms.tsParts.value = parts;
    surface.geometry = tileOf(parts);
    seenTiles = "";
    if (material.flatShading === effects.smooth) { material.flatShading = !effects.smooth; material.needsUpdate = true; }
  }

  /** Hand the card only the tiles the camera can see. */
  const frustum = new THREE.Frustum(), matrix = new THREE.Matrix4(), box = new THREE.Box3();
  function look(camera) {
    const n = (mesh.side - 1) / TILE, at = surface.geometry.attributes.tsTile, edge = (i) => { const u = i * 2 / n - 1; return half * (even * u + (1 - even) * u * u * u); };
    const all = !camera || renderer.xr.isPresenting, slack = (mesh.highest - mesh.lowest) * 0.05;
    if (!all) { camera.updateMatrixWorld(); frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    const seen = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      box.min.set(edge(i), mesh.lowest - slack, edge(j)); box.max.set(edge(i + 1), mesh.highest + slack, edge(j + 1));
      if (all || frustum.intersectsBox(box)) seen.push(i, j);
    }
    const key = seen.join();
    if (key === seenTiles) return;
    seenTiles = key;
    at.array.set(seen);
    at.needsUpdate = true;
    surface.geometry.instanceCount = seen.length / 2;
  }

  // ---- plants ----
  const plantMaterial = (options) => {
    const m = new THREE.MeshStandardMaterial({ roughness: 0.88, vertexColors: true, ...options });
    m.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, uniforms);
      sh.vertexShader = "varying vec3 tsStem;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  tsStem = (instanceMatrix * vec4(0.0, 1.0, 0.0, 1.0)).xyz + vec3(0.0, 8.0, 0.0);");
      sh.fragmentShader = `varying vec3 tsStem;\nuniform sampler2D tsCover;\n${LIGHT}` + sh.fragmentShader
        .replace("#include <lights_fragment_begin>", lights("tsSunlit(tsStem, vec3(0.0, 1.0, 0.0)) * (1.0 - 0.75 * texture2D(tsCover, tsStem.xz / tsSize + 0.5).b)"));
    };
    m.customProgramCacheKey = () => "ts-plant";
    return m;
  };
  const plants = makePlants({ ground, size, biome, isWet: water && ((x, z) => water.isWet(x, z)), random: makeRandom(1).stream("terrain-plants"), material: plantMaterial });
  group.add(plants.group);

  // ---- the map that shadows are walked over: drawn on the card, only when the ground or a tree has changed ----
  const flat = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms,
    vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 at;\n${SURFACE}
      void main() {
        vec2 u = at, slope;
        for (int i = 0; i < 8; i++) u -= (tsEven * u + (1.0 - tsEven) * u * u * u - at) / (tsEven + 3.0 * (1.0 - tsEven) * u * u);
        float h = tsSurface((clamp(u, -1.0, 1.0) + 1.0) * 0.5 * (tsSide - 1.0), slope).y;
        gl_FragColor = vec4(h, h, 0.0, 1.0);
      }`,
  }));
  const crowns = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms,
    vertexShader: "varying vec3 way; uniform float tsSize; void main() { way = vec3(position.xy, instanceMatrix[1][1]); gl_Position = vec4((instanceMatrix[3].xz + position.xy * instanceMatrix[0][0]) * 2.0 / tsSize, 0.0, 1.0); }",
    fragmentShader: "varying vec3 way; void main() { gl_FragColor = vec4(way.z * clamp(1.25 * (1.0 - length(way.xy)), 0.0, 1.0), 0.0, 0.0, 0.0); }",
  }), Math.max(1, plants.most));
  flat.frustumCulled = crowns.frustumCulled = false;
  crowns.renderOrder = 1;
  const highScene = new THREE.Scene(), nobody = new THREE.Camera();
  highScene.add(flat, crowns);
  function drawHigh() {
    high ??= new THREE.WebGLRenderTarget(SHADOWS, SHADOWS, { format: THREE.RGFormat, type: THREE.HalfFloatType, depthBuffer: false });
    const cell = size / SHADOWS, trees = effects.plants ? plants.trees() : [];
    trees.forEach(({ x, z, scale }, i) => crowns.setMatrixAt(i, matrix.makeScale(Math.max(2.3 * scale[0], 0.8 * cell) + cell, 7.5 * scale[1], 1).setPosition(x, 0, z)));
    crowns.count = trees.length;
    crowns.visible = trees.length > 0;
    crowns.instanceMatrix.needsUpdate = true;
    const was = [renderer.getRenderTarget(), renderer.xr.enabled, renderer.autoClear];
    renderer.xr.enabled = false; renderer.autoClear = true;
    renderer.setRenderTarget(high);
    renderer.render(highScene, nobody);
    renderer.setRenderTarget(was[0]); renderer.xr.enabled = was[1]; renderer.autoClear = was[2];
    uniforms.tsHigh.value = high.texture;
    uniforms.tsTop.value = mesh.highest + (trees.length ? 14 : 0) + size * 0.003;
    highStale = false;
  }

  // ---- water and cloud over the ground: other parts' functions, read a few rows a step ----
  const cover = new THREE.DataTexture(new Uint16Array(COVER * COVER * 4), COVER, COVER, THREE.RGBAFormat, THREE.HalfFloatType);
  cover.minFilter = cover.magFilter = THREE.LinearFilter;
  uniforms.tsCover.value = cover;
  cover.needsUpdate = true;
  let coverRow = 0;
  function readCover(rows) {
    if (!water && !shade) return;
    const { toHalfFloat } = THREE.DataUtils, data = cover.image.data, at = (i) => ((i + 0.5) / COVER - 0.5) * size;
    for (; rows > 0; rows--, coverRow = (coverRow + 1) % COVER) for (let i = 0; i < COVER; i++) {
      const x = at(i), z = at(coverRow), k = (coverRow * COVER + i) * 4, wet = Boolean(water?.isWet(x, z));
      data[k] = toHalfFloat(wet ? water.surface(x, z) : 0);
      data[k + 1] = toHalfFloat(wet ? 1 : 0);
      data[k + 2] = toHalfFloat(shade ? Math.min(1, Math.max(0, shade(x, z))) : 0);
    }
    cover.needsUpdate = true;
  }

  // ---- the part ----
  let seen = ground.version;
  const coarsest = () => { show(makeMesh(RUNGS[0])); mesh.build(Infinity); };
  coarsest();
  look(null);
  readCover(COVER);
  scene.add(group);

  /** Take up what has changed in the ground since the last time. */
  function follow() {
    if (ground.version === seen) return;
    const places = ground.changedSince?.(seen) ?? [EVERYWHERE];
    seen = ground.version;
    for (const place of places) {
      mesh.stale(place);
      next?.stale(place);
      plants.settle(place);
    }
  }
  function free() {
    for (const g of tiles.values()) g.dispose();
    for (const d of [material, mesh.texture, cover, flat.geometry, flat.material, crowns.geometry, crowns.material, crowns, high]) d?.dispose();
    plants.free();
    high = null;
    uniforms.tsHigh.value = null;
    highStale = true;
  }

  return {
    phase: "terrain",
    /** Mesh points a side of what is drawn now: 65 at first. */
    get side() { return mesh.side; },
    /** What stands on the ground now: { trees, boulders }. */
    get plants() { return plants.counts(); },

    step() {
      follow();
      const spent = mesh.build(changed);
      if (spent) highStale = true;
      if (!next && effects.refine && mesh.side < top) next = makeMesh(RUNGS[RUNGS.indexOf(mesh.side) + 1]);
      if (next) {
        // Once whole it has only to catch up with what changed meanwhile, in what the drawn mesh leaves of the step. It is
        // shown when nothing is left to do: if the ground changes too much in every step for that, when the changes ease.
        next.build(Math.max(1, (next.whole ? changed : POINTS) - spent));
        if (next.whole && !next.left) {
          const m = next;
          next = null;
          show(m);
        }
      }
      if (effects.plants) plants.grow();
      readCover(COVER_ROWS);
    },

    draw({ t = 0, camera } = {}) {
      if (!calm.matches) uniforms.tsTime.value = t;          // or the light under water holds still
      if (sun) uniforms.tsSun.value.fromArray(sun(t, []));
      if (plants.moved()) highStale = true;
      if (effects.shadows && highStale) drawHigh();
      uniforms.tsShadows.value = effects.shadows ? 1 : 0;
      look(camera);
    },

    /** refine: more points than 65 a side. smooth: curved between them. shadows: the sun's, and soft occlusion. material: rock, grain and wet shore. plants: trees and boulders. */
    setEffect(name, wanted) {
      if (!Object.hasOwn(effects, name)) throw new Error(`the ground has no effect called ${name}; it has ${EFFECTS.join(", ")}`);
      wanted = Boolean(wanted);
      if (effects[name] === wanted) return;
      effects[name] = wanted;
      if (name === "refine" && !wanted) { next = null; if (mesh.side !== RUNGS[0]) coarsest(); }
      else if (name === "smooth") bend();
      else if (name === "material") uniforms.tsMaterial.value = Number(wanted);
      else if (name === "plants") { plants.group.visible = wanted; highStale = true; if (!wanted) plants.free(); }
      else if (name === "shadows" && !wanted) { high?.dispose(); high = null; uniforms.tsHigh.value = null; highStale = true; }
    },

    /** Off, it holds no memory of the card. On again, it goes on with the points it had. */
    setOn(on) {
      if (on) scene.add(group);
      else { group.removeFromParent(); free(); }
    },
    setDrawn(on) { group.visible = on; },
    dispose() { group.removeFromParent(); free(); },
  };
}
