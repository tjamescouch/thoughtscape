// The picture of the water: depth colour, sea bed, caustics, glints, foam, and ribbons that follow the flow.
// The look is hair trigger's, by the same author, MIT. Nothing here decides an outcome, and it reads no clock.
import * as THREE from "three";
import { glsl } from "./gen/water.glsl.mjs";
import { makeRandom } from "./random.mjs";
import { SHEET } from "./water-gpu.mjs";
import { DAYLIGHT } from "./world.mjs";

const EFFECTS = ["foam", "ribbons", "caustics", "glints"];
const FAR = 14000;                                           // metres to the edge of the sheet
const NEAR = 2, WIDENS = 0.0303, RINGS = 200;                // the open sea's squares: metres wide beside the camera, how fast they widen, and how many out
const LIMIT = 0.034, LESS = 0.00025;                         // metres that waves of the wave equation may lift the swell by, and how much less for each metre from the camera, where the sheet itself is coarser
const COVER = 32, COVER_ROWS = 4;                            // the map of cloud shade, and its rows read in a step
const FADES = 5;                                             // seconds in which foam goes
const TURN = 8;                                              // seconds for which a copy of the ripples and foam is carried before it starts afresh, on water the size of hair trigger's
const LIFE = 6.5, TRAIL = 2.4, POINTS = 14;                  // a ribbon's life and the length of its trail in seconds, and the points it bends at

const texts = (...names) => names.map((name) => glsl[name]).join("\n");

// ---- shader text ----
const READ = `
uniform highp sampler2D tsBefore, tsAfter, tsBed;
uniform float tsBlend, tsCells, tsSize, tsBedCells, tsBedSize, tsTime, tsLevel, tsWaves, tsFine;
uniform vec2 tsWind, tsHere;
// How fast the water goes past the eye for the size of its ripples, and from 0 to 1 how much it rushes. From further off the ripples are too small to flash.
float tsPassing(float speed, float dist) { return speed / tsFine * (1.0 - smoothstep(100.0, 200.0, dist / tsFine)); }
float tsRush(float passing) { return smoothstep(0.4, 4.0, passing); }
${SHEET}
vec4 tsCell(ivec2 p) { return mix(texelFetch(tsBefore, p, 0), texelFetch(tsAfter, p, 0), tsBlend); }
ivec2 tsFind(vec2 xz, float size, float cells, out vec2 f) {
  vec2 g = clamp((xz / size + 0.5) * cells - 0.5, vec2(0.0), vec2(cells - 1.0)), c = min(floor(g), vec2(cells - 2.0));
  f = g - c;
  return ivec2(c);
}
#ifdef BED
float tsBedAt(vec2 xz) {
  vec2 f; ivec2 i = tsFind(xz, tsBedSize, tsBedCells, f);
  return mix(mix(texelFetch(tsBed, i, 0).r, texelFetch(tsBed, i + ivec2(1, 0), 0).r, f.x), mix(texelFetch(tsBed, i + ivec2(0, 1), 0).r, texelFetch(tsBed, i + ivec2(1, 1), 0).r, f.x), f.y);
}
#else
float tsBedAt(vec2 xz) {
  vec2 f; ivec2 i = tsFind(xz, tsSize, tsCells, f);
  return waterBlend(texelFetch(tsAfter, i, 0), texelFetch(tsAfter, i + ivec2(1, 0), 0), texelFetch(tsAfter, i + ivec2(0, 1), 0), texelFetch(tsAfter, i + ivec2(1, 1), 0), f).w;
}
#endif
#ifdef FLOWS
// the water at a place: its level, how much of the place is wet, and its speed
float tsWater(vec2 xz, out float wet, out vec2 flow) {
  vec2 f; ivec2 i = tsFind(xz, tsSize, tsCells, f);
  vec4 a = tsCell(i), b = tsCell(i + ivec2(1, 0)), c = tsCell(i + ivec2(0, 1)), d = tsCell(i + ivec2(1, 1)), m = waterBlend(a, b, c, d, f);
  float level = waterLevel(a, b, c, d, f, wet);
  flow = m.x > water_dry ? m.yz / m.x : vec2(0.0);
  return level;
}
vec2 tsSlopes(vec2 xz) {
  float e = 2.5 * tsSize / tsCells, w; vec2 v;
  return vec2(tsWater(xz + vec2(e, 0.0), w, v) - tsWater(xz - vec2(e, 0.0), w, v), tsWater(xz + vec2(0.0, e), w, v) - tsWater(xz - vec2(0.0, e), w, v)) / (2.0 * e);
}
#else
${texts("swell", "swell_gx", "swell_gz", "current_x", "current_z", "turned")}
float tsLeft(float deep) { return deep > 0.0 ? deep / (deep + 3.0) : 0.0; }
float tsWave(vec2 xz) {
  vec2 f; ivec2 i = tsFind(xz, tsSize, tsCells, f);
  return waterBlend(tsCell(i), tsCell(i + ivec2(1, 0)), tsCell(i + ivec2(0, 1)), tsCell(i + ivec2(1, 1)), f).x;
}
float tsInside(vec2 xz) { return tsWaves * (1.0 - smoothstep(0.42, 0.49, max(abs(xz.x), abs(xz.y)) / tsSize)); }
float tsWater(vec2 xz, out float wet, out vec2 flow) {
  float deep = tsLevel - tsBedAt(xz), swell = water_swell(xz.x, xz.y, tsTime, tsWind.x, tsWind.y), lift = 0.0, inside = tsInside(xz);
  float most = ${LIMIT} - ${LESS} * length(xz - tsHere);
  if (inside > 0.0 && most > 0.001) lift = inside * most * tanh((tsWave(xz) - swell) / most);
  wet = step(water_dry, deep);
  flow = vec2(0.0);
  if (wet > 0.0) {
    float e = tsBedSize / tsBedCells, u = water_current_x(xz.x, xz.y, tsTime, tsWind.x), w = water_current_z(xz.x, xz.y, tsTime, tsWind.y);
    vec2 g = vec2(0.0);
    if (deep < 14.0) g = vec2(tsBedAt(xz + vec2(e, 0.0)) - tsBedAt(xz - vec2(e, 0.0)), tsBedAt(xz + vec2(0.0, e)) - tsBedAt(xz - vec2(0.0, e))) / (2.0 * e);
    flow = deep < 14.0 ? vec2(water_turned(u, g.x, u, w, deep, g.x, g.y), water_turned(w, g.y, u, w, deep, g.x, g.y)) : vec2(u, w);
  }
  return tsLevel + tsLeft(deep) * (swell + lift);
}
vec2 tsSlopes(vec2 xz) {
  float inside = tsInside(xz), e = tsSize / tsCells;
  vec2 s = vec2(water_swell_gx(xz.x, xz.y, tsTime, tsWind.x, tsWind.y), water_swell_gz(xz.x, xz.y, tsTime, tsWind.x, tsWind.y));
  if (inside > 0.0) s = mix(s, 0.4 * s + vec2(tsWave(xz + vec2(e, 0.0)) - tsWave(xz - vec2(e, 0.0)), tsWave(xz + vec2(0.0, e)) - tsWave(xz - vec2(0.0, e))) / (2.0 * e), inside);
  return s * tsLeft(tsLevel - tsBedAt(xz));
}
#endif
`;

const VERTEX = `
varying vec3 tsAt;
varying vec2 tsSlope, tsFlow;
varying vec4 tsGone;                                          // how far the water has carried the two copies of the ripples and foam, in metres
varying float tsWet;
uniform highp sampler2D tsWasGone, tsNowGone;
uniform float tsMoves, tsPlain;
${READ}
#ifdef FLOWS
vec4 tsGoneCell(ivec2 p) { return mix(texelFetch(tsWasGone, p, 0), texelFetch(tsNowGone, p, 0), tsBlend); }
vec4 tsCarried(vec2 xz) {
  vec2 f; ivec2 i = tsFind(xz, tsSize, tsPlain, f);
  return waterBlend(tsGoneCell(i), tsGoneCell(i + ivec2(1, 0)), tsGoneCell(i + ivec2(0, 1)), tsGoneCell(i + ivec2(1, 1)), f);
}
#else
vec4 tsCarried(vec2 xz) { return tsFlow.xyxy * ${TURN}.0 * fract(tsTime / ${TURN}.0 + vec2(0.0, 0.5)).xxyy; }   // the open sea's current changes too slowly to need a memory
#endif
void main() {
  vec2 xz = position.xz + tsHere;
  tsAt = vec3(xz.x, tsWater(xz, tsWet, tsFlow), xz.y);
  tsSlope = tsSlopes(xz);
  tsGone = tsMoves * tsCarried(xz);
  gl_Position = projectionMatrix * viewMatrix * vec4(tsAt, 1.0);
}`;

const FRAGMENT = `
varying vec3 tsAt;
varying vec2 tsSlope, tsFlow;
varying vec4 tsGone;
varying float tsWet;
uniform float tsMoves;
uniform sampler2D tsFoam, tsCover;
uniform vec3 tsSun, tsShallow, tsDeep, tsSand, tsSky, tsHaze;
uniform float tsFoams, tsCaustics, tsGlints, tsCoverSize;
${READ}
float tsHash(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
vec3 tsNoise(vec2 p) {                                       // a value from 0 to 1, and its slopes
  vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = tsHash(i), b = tsHash(i + vec2(1.0, 0.0)), c = tsHash(i + vec2(0.0, 1.0)), d = tsHash(i + vec2(1.0));
  return vec3(a + (b - a) * u.x + (c - a) * u.y + (a - b - c + d) * u.x * u.y, du * vec2(b - a + (a - b - c + d) * u.y, c - a + (a - b - c + d) * u.x));
}
const mat2 R1 = mat2(0.8, -0.6, 0.6, 0.8), R2 = mat2(0.28, 0.96, -0.96, 0.28);
vec3 tsTurned(mat2 r, vec2 p) { vec3 n = tsNoise(r * p); return vec3(n.x, n.yz * r); }
vec4 tsEven(vec4 many) { return 1.0 - smoothstep(1.0, 3.0, many); }    // how much is left of a pattern of which so many pass in a second
void main() {
  float bed = tsBedAt(tsAt.xz), deep = tsAt.y - bed;
  if (tsWet < 0.02 || deep < 0.002) discard;
  float past = 0.0;
  #ifdef FLOWS
    past = length(max(abs(tsAt.xz) - 0.5 * tsSize, 0.0));    // beyond the squares the sea is taken to deepen, for its colour only
  #endif
  float k = 1.0 / tsFine, colourDeep = deep * sqrt(k) * (1.0 + 5.0 * past / tsSize), shoreDeep = deep * k;
  float dist = length(cameraPosition - tsAt), away = dist * k, wide = length(fwidth(tsAt.xz)) * k;
  vec3 look = (cameraPosition - tsAt) / dist;
  vec2 slope = tsSlope / (1.0 + away * 0.0004);

  // Ripples carried by the flow at its own speed: two copies that take turns, so that neither is ever stretched far.
  // Each goes by the way the water has come since the copy began, not by today's flow times its age: that would throw
  // the whole pattern about, and make the foam flash, whenever a wave changed the flow.
  float time = tsTime * tsMoves, one = fract(time / (${TURN}.0 * sqrt(tsFine))), mine = 1.0 - abs(2.0 * one - 1.0);
  vec2 breeze = 0.35 * sqrt(tsFine) * vec2(0.8, 0.6);        // and drift a little by themselves, or still water would look like glass
  vec2 p1 = (tsAt.xz - tsGone.xy - breeze * time) * k, p2 = (tsAt.xz - tsGone.zw - breeze * time) * k + vec2(37.0, 11.0);
  float speed = length(tsFlow), passing = tsPassing(speed, dist), quick = speed * inversesqrt(tsFine);
  vec2 q1 = p1 + vec2(0.6, -0.8) * time * 0.5 * sqrt(k), q2 = p2 + vec2(0.6, -0.8) * time * 0.5 * sqrt(k);
  // Ripples and foam of a size that the flow would carry past a place several times a second are evened out, as they blur to an eye: else they flicker.
  vec4 ripple = vec4(1.0, 0.6, 1.0, 0.55) * tsEven(vec4(0.036, 0.082, 0.14, 0.34) * passing);
  vec3 broad = mix(ripple.x * tsTurned(R1, p2 * 0.036) + ripple.y * tsTurned(R2, p2 * 0.082), ripple.x * tsTurned(R1, p1 * 0.036) + ripple.y * tsTurned(R2, p1 * 0.082), mine);
  vec3 small = mix(ripple.z * tsTurned(R1, p2 * 0.14) + ripple.w * tsTurned(R2, q2 * 0.34), ripple.z * tsTurned(R1, p1 * 0.14) + ripple.w * tsTurned(R2, q1 * 0.34), mine);
  float calm = smoothstep(0.0, 1.6, shoreDeep), rough = (0.5 + 0.8 * smoothstep(0.1, 1.35, quick)) * calm;
  // Water that rushes past close by is drawn with less contrast, or its foam, glints and light would flash as they pass.
  float rush = tsRush(passing);
  slope *= 1.0 - 0.6 * rush;
  slope += (broad.yz * 0.045 * (1.0 - smoothstep(4.0, 26.0, wide)) + small.yz * 0.085 * (1.0 - smoothstep(1.2, 7.0, wide))) * rough;
  vec3 n = normalize(vec3(-slope.x * 1.4, 1.0, -slope.y * 1.4));
  if (dot(n, look) < 0.0) n = normalize(n - 1.02 * dot(n, look) * look);
  float facing = clamp(dot(n, look), 0.0, 1.0), mirror = 0.02 + 0.98 * pow(1.0 - facing, 4.6);

  // the bed, seen bent through the surface, with the sun's web of light on it
  float day = smoothstep(-0.08, 0.3, tsSun.y), path = colourDeep / sqrt(max(0.22, 1.0 - 0.5625 * (1.0 - facing * facing)));
  vec2 seen = (tsAt.xz + n.xz * min(deep, 6.0) * 0.85) * k;
  float sand = 0.74 + 0.16 * sin(seen.x * 1.35 + seen.y * 0.85 + tsNoise(seen * 0.22).x * 4.2) * (1.0 - smoothstep(0.8, 3.0, wide)) + 0.22 * tsNoise(seen * 0.55).x;
  vec3 under = tsSand * sand;
  if (tsCaustics > 0.5) {
    float beat = sqrt(k) * time;
    float web = 1.0 - abs(tsNoise(seen * 0.28 + vec2(0.18, -0.13) * beat).x + tsNoise(R1 * seen * 0.31 + vec2(-0.15, 0.17) * beat).x - 1.0);
    under += vec3(1.0, 0.93, 0.76) * pow(clamp(web, 0.0, 1.0), 9.0) * smoothstep(0.1, 1.2, shoreDeep) * (1.0 - smoothstep(4.0, 16.0, colourDeep)) * (1.0 - smoothstep(1.5, 6.0, wide)) * 0.42 * day * (1.0 - 0.65 * rush);
  }
  vec3 body = mix(tsShallow, tsDeep, smoothstep(0.35, 20.0, colourDeep)), through = exp(-vec3(0.44, 0.135, 0.088) * min(path, 32.0));
  vec3 colour = under * through + body * (1.0 - through);
  colour += tsShallow * 0.28 * clamp(dot(slope, -normalize(look.xz + 1e-5)) * 1.6, 0.0, 1.0) * smoothstep(0.4, 5.0, colourDeep);   // light through the backs of waves
  float clear = mix(0.35, 1.0, smoothstep(0.35, 6.5, colourDeep));
  vec3 away_ = reflect(-look, n), sky = mix(tsHaze, tsSky, smoothstep(0.0, 0.55, away_.y));
  colour = mix(colour, sky, clamp(mirror * 0.9 * clear, 0.0, 0.78));
  if (tsGlints > 0.5) {
    float shine = max(0.0, dot(reflect(-tsSun, n), look));
    colour += vec3(1.0, 0.9, 0.72) * (pow(shine, 220.0) * 1.1 + pow(shine, 40.0) * 0.10) * calm * (1.0 - 0.65 * rush) * smoothstep(0.0, 0.1, tsSun.y) / (1.0 + away * 0.0003);
  }

  float white = 0.0;
  if (tsFoams > 0.5) {
    vec3 size = vec3(0.13, 0.37, 0.95), sharp = vec3(0.55, 0.3, 0.15) * tsEven((size * passing).xyzz).xyz;
    float lace = 0.5 + dot(sharp, mix(vec3(tsNoise(R1 * p2 * size.x).x, tsNoise(R2 * p2 * size.y).x, tsNoise(R1 * p2 * size.z).x), vec3(tsNoise(R1 * p1 * size.x).x, tsNoise(R2 * p1 * size.y).x, tsNoise(R1 * p1 * size.z).x), mine) - 0.5);
    lace = mix(lace, 0.5, smoothstep(2.0, 8.0, wide));
    float soft = max(fwidth(lace), 0.03);
    // the wash at the shore comes in lines
    float wash = 0.5 + 0.5 * sin(shoreDeep * 1.9 + time * 1.1 * sqrt(k) * 0.5 + 5.0 * lace), edge = smoothstep(3.4, 0.2, shoreDeep);
    white = edge * smoothstep(0.62 - 0.3 * edge - soft, 0.80 - 0.3 * edge + soft, lace + 0.22 * wash - 0.1) * mix(0.12, 0.62, smoothstep(0.1, 0.9, quick));   // still pools have none
    #ifdef FLOWS
      vec2 kept = texture2D(tsFoam, tsAt.xz / tsSize + 0.5).rg;
      float f = mix(kept.r, kept.g, tsBlend) / (1.0 + 4.0 * past / tsSize), at = 0.72 - 0.5 * f;
      white = max(white, smoothstep(at - 0.1 - soft, at + 0.14 + soft, lace) * smoothstep(0.03, 0.3, f) * 0.88);
    #else
      white = max(white, smoothstep(0.95, 1.75, tsAt.y - tsLevel) * smoothstep(0.42 - soft, 0.62 + soft, lace) * 0.6);
    #endif
    white *= 1.0 - 0.2 * rush;
    colour = mix(colour, vec3(0.93, 0.97, 0.99), white);
  }
  float shaded = texture2D(tsCover, tsAt.xz / tsCoverSize + 0.5).r;
  colour *= mix(0.16, 1.0, day) * (1.0 - 0.35 * shaded);
  float haze = 1.0 - exp(-pow(dist * 0.000165, 1.6));
  colour = mix(colour, tsHaze * mix(0.25, 1.0, day), clamp(haze, 0.0, 0.96));
  float solid = clamp(0.16 + 0.5 * smoothstep(0.0, 2.6, colourDeep) + 0.36 * smoothstep(2.0, 12.0, colourDeep) + white * 0.7 + mirror * 0.3 * clear + haze, 0.0, 0.99);
  gl_FragColor = vec4(colour, solid * smoothstep(0.0, 0.25, shoreDeep));       // display colours, as hair trigger's are
}`;

const RIBBON_VERTEX = `
attribute vec3 tsPart;                                        // which point of which ribbon, and which side of it
uniform highp sampler2D tsTrails, tsOldTrails;                // x, z, how near to the head from 0 to 1, and how bright
varying float tsShow, tsSpeed, tsPlainer;
varying vec2 tsOn;
${READ}
vec4 tsPoint(int i, int n) { return mix(texelFetch(tsOldTrails, ivec2(i, n), 0), texelFetch(tsTrails, ivec2(i, n), 0), tsBlend); }
void main() {
  int i = int(tsPart.x + 0.5), n = int(tsPart.y + 0.5);
  vec4 p = tsPoint(i, n);
  vec2 way = tsPoint(min(i + 1, ${POINTS - 1}), n).xy - tsPoint(max(i - 1, 0), n).xy, flow;
  float wet, level = tsWater(p.xy, wet, flow);
  tsSpeed = length(flow) * inversesqrt(tsFine);
  tsPlainer = 1.0 - 0.6 * tsRush(tsPassing(length(flow), distance(cameraPosition, vec3(p.x, level, p.y))));
  tsShow = p.w * wet;
  tsOn = vec2(p.z, tsPart.z);
  vec4 place = viewMatrix * vec4(p.x, level + 0.01 + 0.1 * tsFine, p.y, 1.0);
  float width = max(0.25 * tsFine, -place.z * 0.001) * (0.35 + 0.65 * p.z);
  vec2 seen = (viewMatrix * vec4(way.x, 0.0, way.y, 0.0)).xy;   // it faces the camera, or it would be too thin to see from low down
  if (length(seen) > 1e-5) place.xy += normalize(vec2(-seen.y, seen.x)) * tsPart.z * width;
  place.xyz *= 0.99;                                          // a little nearer, or the sheet would hide parts of it
  gl_Position = projectionMatrix * place;
}`;
const RIBBON_FRAGMENT = `
varying float tsShow, tsSpeed, tsPlainer;
varying vec2 tsOn;
uniform vec3 tsSun;
void main() {
  float a = tsShow * pow(tsOn.x, 1.35) * smoothstep(1.0, 0.88, tsOn.x) * (1.0 - tsOn.y * tsOn.y) * 0.6 * tsPlainer * mix(0.2, 1.0, smoothstep(-0.08, 0.3, tsSun.y));
  if (a < 0.01) discard;
  gl_FragColor = vec4(mix(vec3(0.36, 0.82, 0.96), vec3(0.92, 0.99, 1.0), smoothstep(0.2, 1.25, tsSpeed)), a);
}`;

/** The places of the points along one side of the sheet: two to a square of the plain flow, then ever wider to FAR. */
function along(size, cells) {
  const each = cells > 200 ? 1 : 2, n = cells * each, at = Array.from({ length: n + 1 }, (_, i) => (i / n - 0.5) * size), wide = size / cells;
  for (let step = wide, x = size / 2; x < FAR; step *= 1.8) { x += step; at.push(x); at.unshift(-x); }
  return at;
}
const alongSea = () => Array.from({ length: 2 * RINGS + 1 }, (_, i) => NEAR / WIDENS * Math.sinh(WIDENS * (i - RINGS)));

function sheetOf(at) {
  const n = at.length, places = new Float32Array(n * n * 3), index = new Uint32Array((n - 1) * (n - 1) * 6), g = new THREE.BufferGeometry();
  for (let j = 0, k = 0, q = 0; j < n; j++) for (let i = 0; i < n; i++, k++) {
    places[k * 3] = at[i]; places[k * 3 + 2] = at[j];
    if (i < n - 1 && j < n - 1) { index.set([k, k + n, k + 1, k + 1, k + n, k + n + 1], q); q += 6; }
  }
  g.setAttribute("position", new THREE.BufferAttribute(places, 3));
  g.setIndex(new THREE.BufferAttribute(index, 1));
  return g;
}

function ribbonsOf(count) {
  const g = new THREE.BufferGeometry(), part = [], index = [];
  for (let n = 0; n < count; n++) for (let i = 0; i < POINTS; i++) {
    const k = 2 * (n * POINTS + i);
    part.push(i, n, -1, i, n, 1);
    if (i) index.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  g.setAttribute("tsPart", new THREE.Float32BufferAttribute(part, 3));
  g.setIndex(index);
  return g;
}

/**
 * A part, of phase water, that draws water: a flow of makeFlow, or a sea of makeSwellSea. biome is one of biomes.mjs.
 * bed, { size, cells, heights, version, refresh() }, is the ground under a sea, which needs one; a flow brings its own.
 * picture is finer detail from water-gpu.mjs. sun(t, out) and shade(x, z) are other parts' functions; without them
 * there is a fixed sun and no cloud.
 */
export function makeWaterView(stage, water, { bed, picture, biome, sun, shade } = {}) {
  if (!biome?.shallow) throw new TypeError("a water view needs a biome, as biome(name) of biomes.mjs gives");
  const flows = typeof water?.state === "function";
  if (!flows && typeof water?.now !== "number") throw new TypeError("a water view needs a flow, as makeFlow gives, or a sea, as makeSwellSea gives");
  if (!flows && !bed) throw new TypeError("a sea's view needs a bed, { size, cells, heights, version, refresh() }");
  if (picture && Boolean(picture.waves) === flows) throw new TypeError(flows ? "a flow's picture is from makeFlowPicture" : "a sea's picture is from makeWaves");
  const effects = Object.fromEntries(EFFECTS.map((e) => [e, true]));
  const fine = flows ? Math.min(1, Math.max(0.05, water.size / 400)) : 1;      // ripples, foam and shallows are this much of hair trigger's, made for an island
  const span = flows ? water.size : bed.size, hurry = Math.min(14, Math.max(1, span / 250));
  const data = (numbers, n, format, type, filter, rows = n) => {
    const x = new THREE.DataTexture(numbers, n, rows, format, type);
    x.minFilter = x.magFilter = filter;
    x.needsUpdate = true;
    return x;
  };

  // ---- the plain water, copied each step ----
  const N = flows ? water.cells : 0;
  let state, before = null, after = null;
  function copyInto(texture) {
    state = water.state(state);
    const to = texture.image.data, { depth, flowX, flowZ, heights } = state;
    for (let k = 0; k < N * N; k++) { to[k * 4] = depth[k]; to[k * 4 + 1] = flowX[k]; to[k * 4 + 2] = flowZ[k]; to[k * 4 + 3] = heights[k]; }
    texture.needsUpdate = true;
  }
  if (flows) {
    [before, after] = [0, 1].map(() => data(new Float32Array(N * N * 4), N, THREE.RGBAFormat, THREE.FloatType, THREE.NearestFilter));
    copyInto(before); copyInto(after);
  }

  // ---- foam, which the plain flow makes where it is steep, fast for its depth or washing up, and carries off ----
  const foamBytes = new Uint8Array(Math.max(1, N * N) * 2), foamTexture = data(foamBytes, Math.max(1, N), THREE.RGFormat, THREE.UnsignedByteType, THREE.LinearFilter);
  let foam = new Float32Array(N * N), carried = new Float32Array(N * N), seen = flows ? water.since(Infinity).actions : 0;
  // How far the water that is now in each square has come, in x and z, since each of the two copies of the pattern began.
  const turnTime = TURN * Math.sqrt(fine), turns = [-1, -1];
  let gone = new Float32Array(N * N * 4), goneNext = new Float32Array(N * N * 4), [wasGone, nowGone] = [0, 1].map(() => data(new Float32Array(Math.max(1, N * N) * 4), Math.max(1, N), THREE.RGBAFormat, THREE.FloatType, THREE.NearestFilter));
  const ramp = (a, b, v) => { const s = Math.min(1, Math.max(0, (v - a) / (b - a))); return s * s * (3 - 2 * s); };
  function stepFoam(t, dt) {
    const { depth, flowX, flowZ, heights } = state, wide = water.size / N, keep = Math.exp(-dt / FADES), rise = 1 - Math.exp(-dt / 0.35);
    const level = (k, or) => (depth[k] > 0.001 ? depth[k] + heights[k] : or);
    for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const h = depth[k];
      if (h <= 0.001) {
        carried[k] = foam[k] * Math.exp(-dt / 0.5);                                                    // it sinks into the sand
        let wet = 0, a = 0, b = 0, c = 0, d = 0;                                                       // and the pattern reaches on from the wet squares beside it, for the next wave to run up
        for (const o of [i > 0 ? k - 1 : k, i < N - 1 ? k + 1 : k, j > 0 ? k - N : k, j < N - 1 ? k + N : k]) if (depth[o] > 0.001) { wet++; a += gone[o * 4]; b += gone[o * 4 + 1]; c += gone[o * 4 + 2]; d += gone[o * 4 + 3]; }
        const m = k * 4;
        if (wet) { goneNext[m] = a / wet; goneNext[m + 1] = b / wet; goneNext[m + 2] = c / wet; goneNext[m + 3] = d / wet; }
        else for (let v = 0; v < 4; v++) goneNext[m + v] = gone[m + v];
        continue;
      }
      const u = flowX[k] / h, w = flowZ[k] / h, X = Math.min(N - 1.001, Math.max(0, i - u * dt / wide)), Z = Math.min(N - 1.001, Math.max(0, j - w * dt / wide));
      const i0 = Math.floor(X), j0 = Math.floor(Z), fx = X - i0, fz = Z - j0, q = j0 * N + i0;
      let f = ((foam[q] * (1 - fx) + foam[q + 1] * fx) * (1 - fz) + (foam[q + N] * (1 - fx) + foam[q + N + 1] * fx) * fz) * keep;
      for (let v = 0, g = q * 4; v < 4; v++, g++) {
        goneNext[k * 4 + v] = (gone[g] * (1 - fx) + gone[g + 4] * fx) * (1 - fz) + (gone[g + N * 4] * (1 - fx) + gone[g + N * 4 + 4] * fx) * fz + (v % 2 ? w : u) * dt;
      }
      const e = h + heights[k], sx = (level(i < N - 1 ? k + 1 : k, e) - level(i > 0 ? k - 1 : k, e)) / (2 * wide), sz = (level(j < N - 1 ? k + N : k, e) - level(j > 0 ? k - N : k, e)) / (2 * wide);
      const steep = Math.sqrt(sx * sx + sz * sz), speed = Math.sqrt(u * u + w * w), froude = speed / Math.sqrt(9.81 * h);
      const makes = 0.8 * ramp(0.10, 0.32, steep) * ramp(0.05, 0.3, speed) + 0.6 * ramp(0.7, 1.5, froude) * ramp(0.004, 0.03, h) * ramp(0.15, 0.6, speed);
      if (makes > f) f += (Math.min(0.9, makes) - f) * rise;
      carried[k] = f;
    }
    [foam, carried] = [carried, foam];
    [gone, goneNext] = [goneNext, gone];
    for (let copy = 0; copy < 2; copy++) {                    // a copy begins again when it is not seen
      const now = Math.floor((t + dt) / turnTime + copy / 2);
      if (now !== turns[copy]) for (let k = copy * 2; k < gone.length; k += 4) gone[k] = gone[k + 1] = 0;
      turns[copy] = now;
    }
    [wasGone, nowGone] = [nowGone, wasGone];
    nowGone.image.data.set(gone);
    nowGone.needsUpdate = true;
    const { actions, done } = water.since(seen);
    seen = actions;
    for (const { x, z, radius } of done ?? []) for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++, k++) {
      const ox = ((i + 0.5) * wide - water.size / 2 - x) / radius, oz = ((j + 0.5) * wide - water.size / 2 - z) / radius, r2 = ox * ox + oz * oz;
      if (r2 < 2) foam[k] = Math.max(foam[k], 0.9 * (1 - r2 / 2) ** 2);
    }
    for (let k = 0; k < N * N; k++) { foamBytes[k * 2] = foamBytes[k * 2 + 1]; foamBytes[k * 2 + 1] = Math.round(255 * Math.min(1, foam[k])); }
    foamTexture.needsUpdate = true;
  }

  // ---- cloud shade ----
  const coverBytes = new Uint8Array(COVER * COVER), cover = data(coverBytes, COVER, THREE.RedFormat, THREE.UnsignedByteType, THREE.LinearFilter);
  let row = 0;
  function readShade(rows) {
    if (!shade) return;
    for (; rows > 0; rows--, row = (row + 1) % COVER) for (let i = 0; i < COVER; i++) {
      coverBytes[row * COVER + i] = Math.round(255 * Math.min(1, Math.max(0, shade(((i + 0.5) / COVER - 0.5) * span, ((row + 0.5) / COVER - 0.5) * span))));
    }
    cover.needsUpdate = true;
  }
  readShade(COVER);

  // ---- ribbons: each head goes where the water's own flow takes it, and its trail is where it has been ----
  const count = flows ? 320 : 1200, each = TRAIL / (POINTS - 2);
  const trails = new Float32Array(count * POINTS * 4), oldTrails = new Float32Array(trails.length);
  const [trailTexture, oldTrailTexture] = [trails, oldTrails].map((x) => data(x, POINTS, THREE.RGBAFormat, THREE.FloatType, THREE.NearestFilter, count));
  const ages = new Float32Array(count), random = makeRandom(4242, "ribbons"), stream = [0, 0];
  const current = new Float32Array(count * 3), reads = flows ? 1 : 8;                      // along x, along z and depth where each head is; a sea's changes so slowly that it is read every eighth step
  let turn = 0;
  function read(n, x, z) { water.flow(x, z, stream); current.set([stream[0], stream[1], water.depth(x, z)], n * 3); }
  function start(n, age) {
    const x = (random.next() - 0.5) * span, z = (random.next() - 0.5) * span;
    ages[n] = age;
    read(n, x, z);
    for (let i = 0, k = n * POINTS * 4; i < POINTS; i++, k += 4) { trails[k] = x; trails[k + 1] = z; trails[k + 3] = 0; }
    oldTrails.set(trails.subarray(n * POINTS * 4, (n + 1) * POINTS * 4), n * POINTS * 4);
  }
  for (let n = 0; n < count; n++) start(n, random.next() * LIFE);
  function stepRibbons(dt) {
    for (let n = 0; n < count; n++) {
      const first = n * POINTS * 4, head = first + (POINTS - 1) * 4, was = ages[n], age = was + dt, x = trails[head], z = trails[head + 1];
      if ((n + turn) % reads === 0) read(n, x, z);
      const u = current[n * 3], w = current[n * 3 + 1], deep = current[n * 3 + 2];
      if (age > LIFE || deep <= 0 || Math.max(Math.abs(x), Math.abs(z)) > span / 2) { start(n, 0); continue; }
      ages[n] = age;
      if (Math.floor(age / each) > Math.floor(was / each)) trails.copyWithin(first, first + 4, head + 4);
      for (let k = first; k < head + 4; k++) oldTrails[k] = trails[k];                       // after the shift, so that a point is the same one in both
      const quick = Math.sqrt(u * u + w * w) / Math.sqrt(fine), part = (age / each) % 1;
      trails[head] = x + u * dt * hurry;
      trails[head + 1] = z + w * dt * hurry;
      const show = Math.sin(Math.PI * age / LIFE) * ramp(0.35, 1.4, deep / fine) * ramp(0.15, 0.7, quick);
      for (let i = 0, k = first; i < POINTS; i++, k += 4) {
        trails[k + 2] = i === POINTS - 1 ? 1 : Math.max(0, 1 - (POINTS - 2 - i + part) / (POINTS - 2));
        trails[k + 3] += (show - trails[k + 3]) * Math.min(1, dt * 4);
      }
    }
    turn++;
    trailTexture.needsUpdate = oldTrailTexture.needsUpdate = true;
  }

  const bedTexture = bed && data(bed.heights, bed.cells, THREE.RedFormat, THREE.FloatType, THREE.NearestFilter);
  let bedSeen = bed?.version;

  // ---- the scene ----
  const list = (c) => new THREE.Vector3(...c);
  const uniforms = {
    tsBefore: { value: before }, tsAfter: { value: after }, tsBed: { value: bedTexture ?? null }, tsBlend: { value: 1 },
    tsCells: { value: picture?.cells ?? N }, tsSize: { value: picture?.size ?? water.size ?? 1 }, tsBedCells: { value: bed?.cells ?? 1 }, tsBedSize: { value: bed?.size ?? 1 },
    tsTime: { value: 0 }, tsMoves: { value: 1 }, tsPlain: { value: N }, tsWasGone: { value: wasGone }, tsNowGone: { value: nowGone }, tsLevel: { value: water.level ?? 0 }, tsWaves: { value: picture?.waves ? 1 : 0 }, tsFine: { value: fine }, tsWind: { value: new THREE.Vector2(water.w0 ?? 0, water.wz0 ?? 0) },
    tsHere: { value: new THREE.Vector2() }, tsFoam: { value: foamTexture }, tsCover: { value: cover }, tsCoverSize: { value: span },
    tsSun: { value: list(DAYLIGHT) }, tsShallow: { value: list(biome.shallow) }, tsDeep: { value: list(biome.sea) }, tsSand: { value: list(biome.sand) },
    tsSky: { value: list(biome.sky.map((v, i) => v * 0.6 + biome.fog[i] * 0.4)) }, tsHaze: { value: list(biome.fog) },
    tsFoams: { value: 1 }, tsCaustics: { value: 1 }, tsGlints: { value: 1 }, tsTrails: { value: trailTexture }, tsOldTrails: { value: oldTrailTexture },
  };
  const defines = { ...(flows && { FLOWS: 1 }), ...(bed && { BED: 1 }) }, group = new THREE.Group();
  group.name = "water";
  const sheet = new THREE.Mesh(sheetOf(flows ? along(water.size, picture?.cells ?? N) : alongSea()),
    new THREE.ShaderMaterial({ uniforms, defines, vertexShader: VERTEX, fragmentShader: FRAGMENT, transparent: true, side: THREE.DoubleSide }));
  const ribbons = new THREE.Mesh(ribbonsOf(count),
    new THREE.ShaderMaterial({ uniforms, defines, vertexShader: RIBBON_VERTEX, fragmentShader: RIBBON_FRAGMENT, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  sheet.name = "sheet"; ribbons.name = "ribbons";
  sheet.renderOrder = 2; ribbons.renderOrder = 3;
  sheet.frustumCulled = ribbons.frustumCulled = false;
  group.add(sheet, ribbons);
  stage.scene.add(group);

  const wrapped = new WeakMap();                             // a target of the picture's -> the texture three.js samples it by
  const wrap = (target) => { if (!wrapped.has(target)) wrapped.set(target, stage.texture(target)); return wrapped.get(target); };
  const free = () => {
    for (const t of [before, after, foamTexture, wasGone, nowGone, cover, trailTexture, oldTrailTexture, bedTexture]) t?.dispose();
    for (const m of [sheet, ribbons]) { m.geometry.dispose(); m.material.dispose(); }
  };
  const place = [0, 0, 0];
  const calm = matchMedia("(prefers-reduced-motion: reduce)");
  let on = true;

  return {
    phase: "water",
    step(t, dt) {
      if (flows) {
        [before, after] = [after, before];
        copyInto(after);
        stepFoam(t, dt);
      }
      if (bed) {
        bed.refresh?.();
        if (bed.version !== bedSeen) { bedSeen = bed.version; bedTexture.needsUpdate = true; }
      }
      if (effects.ribbons) stepRibbons(dt);
      readShade(COVER_ROWS);
    },
    draw({ t = 0, blend = 1, camera = stage.camera } = {}) {
      const finer = picture?.after;                          // none while the picture is off: then the plain water is drawn
      uniforms.tsBefore.value = finer ? wrap(picture.before) : before;
      uniforms.tsAfter.value = finer ? wrap(finer) : after;
      if (flows) uniforms.tsCells.value = finer ? picture.cells : N; else uniforms.tsWaves.value = finer ? 1 : 0;
      uniforms.tsBlend.value = blend;
      uniforms.tsTime.value = Math.max(0, t);
      uniforms.tsWasGone.value = wasGone;
      uniforms.tsNowGone.value = nowGone;
      uniforms.tsMoves.value = calm.matches ? 0 : 1;         // or the ripples, the foam's pattern and the light on the bed hold still
      if (sun) { sun(t, place); uniforms.tsSun.value.fromArray(place); }
      if (!flows) uniforms.tsHere.value.set(Math.round(camera.position.x / NEAR) * NEAR, Math.round(camera.position.z / NEAR) * NEAR);
    },
    setOn(now) {
      on = now;
      group.visible = on;
      if (!on) free();
    },
    setDrawn(drawn) { group.visible = on && drawn; },
    /** Turn one of foam, ribbons, caustics and glints on or off. */
    setEffect(name, now) {
      if (!EFFECTS.includes(name)) throw new RangeError(`a water view's effects are ${EFFECTS.join(", ")}, not ${name}`);
      effects[name] = Boolean(now);
      ribbons.visible = effects.ribbons;
      uniforms.tsFoams.value = Number(effects.foam);
      uniforms.tsCaustics.value = Number(effects.caustics);
      uniforms.tsGlints.value = Number(effects.glints);
    },
    dispose() { stage.scene.remove(group); free(); },
  };
}
