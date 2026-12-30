// What a building is faced with. The patterns are engine/sel/materials.sel. Each is drawn once on the card, as a picture
// of its colour and one of its slopes, and laid on a wall from three sides, so it is in metres whatever the wall's size.
import * as THREE from "three";
import { glsl } from "./gen/materials.glsl.mjs";
import { makeRandom } from "./random.mjs";

const SIDE = 1024;               // pixels a tile is drawn with
const RELIEF = 16;               // StrataWeave's: a pattern stands out by its height times a tile over 2 pi times this, so 4 cm for concrete
// dark and light are sRGB, tile is metres, and rough goes from where the tone is 0 to where it is 1
const KINDS = {
  concrete: { dark: [0.46, 0.45, 0.43], light: [0.80, 0.79, 0.76], tile: 4, rough: [0.95, 0.82], metal: 0 },
  block: { dark: [0.44, 0.44, 0.42], light: [0.78, 0.77, 0.74], tile: 3.2, rough: [0.97, 0.88], metal: 0 },
  corrugated: { dark: [0.50, 0.53, 0.55], light: [0.68, 0.70, 0.71], rust: [0.45, 0.22, 0.10], tile: 6, rough: [0.92, 0.42], metal: 0.35 },
  plate: { dark: [0.22, 0.25, 0.28], light: [0.52, 0.56, 0.60], tile: 8, rough: [0.72, 0.45], metal: 0.35 },
  glass: { dark: [0.07, 0.13, 0.19], light: [0.74, 0.77, 0.80], tile: 13, rough: [0.12, 0.55], metal: 0.1 },
};
export const SURFACES = Object.keys(KINDS);

const vec3 = (v) => `vec3(${v.map((x) => x.toFixed(4)).join(", ")})`;
const drawn = new WeakMap();     // renderer -> what has been drawn there: "kind seed" -> { colour, slopes, users }

function draw({ renderer }, kind, seed) {
  const k = KINDS[kind], phase = makeRandom(seed, `surface ${kind}`).range(0, 2 * Math.PI);
  const target = (colorSpace) => new THREE.WebGLRenderTarget(SIDE, SIDE, {
    depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace,
    wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, anisotropy: Math.min(8, renderer.capabilities.getMaxAnisotropy()),
  });
  const pass = (names, body) => new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: "varying vec2 at; void main() { at = uv * 6.283185307179586; gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader: `varying vec2 at;\n${names.map((n) => glsl[n]).join("\n")}\nvoid main() { float u = at.x, v = at.y, phase = ${phase.toFixed(6)}; ${body} }`,
  });
  // mixed as sRGB, as they were chosen; the card stores them as sRGB too, and blends them as light
  const colour = pass(k.rust ? ["corrugated_rust", "concrete_mottle"] : [`${kind}_tone`], `${k.rust
    ? `float rust = clamp((materials_corrugated_rust(u, v, phase) - 0.25) * 1.8, 0.0, 1.0), tone = 1.0 - rust;
       vec3 c = mix(mix(${vec3(k.dark)}, ${vec3(k.light)}, 0.5 + 0.5 * materials_concrete_mottle(u, v, phase)), ${vec3(k.rust)}, rust);`
    : `float tone = clamp(materials_${kind}_tone(u, v, phase), 0.0, 1.0); vec3 c = mix(${vec3(k.dark)}, ${vec3(k.light)}, tone);`}
    gl_FragColor = vec4(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)), tone);`);
  const slopes = pass([`${kind}_du`, `${kind}_dv`], `gl_FragColor = vec4(0.5 + 0.5 * normalize(vec3(-materials_${kind}_du(u, v, phase), -materials_${kind}_dv(u, v, phase), ${RELIEF}.0)), 1.0);`);
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), scene = new THREE.Scene(), nobody = new THREE.Camera(), was = [renderer.getRenderTarget(), renderer.xr.enabled];
  sheet.frustumCulled = false;
  scene.add(sheet);
  renderer.xr.enabled = false;
  const [a, b] = [[colour, THREE.SRGBColorSpace], [slopes, THREE.NoColorSpace]].map(([material, space]) => {
    const to = target(space);
    sheet.material = material;
    renderer.setRenderTarget(to);
    renderer.render(scene, nobody);
    material.dispose();
    return to;
  });
  renderer.setRenderTarget(was[0]); renderer.xr.enabled = was[1];
  sheet.geometry.dispose();
  return { colour: a, slopes: b, users: 0 };
}

const VERTEX = `
  mat4 tsWhole = modelMatrix;
  #ifdef USE_INSTANCING
    tsWhole = modelMatrix * instanceMatrix;
  #endif
  vec3 tsSize = vec3(length(tsWhole[0].xyz), length(tsWhole[1].xyz), length(tsWhole[2].xyz));
  tsAt = position * tsSize; tsFace = normal / tsSize;
  tsX = mat3(viewMatrix) * tsWhole[0].xyz / tsSize.x; tsY = mat3(viewMatrix) * tsWhole[1].xyz / tsSize.y; tsZ = mat3(viewMatrix) * tsWhole[2].xyz / tsSize.z;`;

/**
 * A material for a wall, a roof or a whole block: concrete, block, corrugated, plate or glass. The same kind and seed look
 * the same. It lies along the mesh's own axes, up being y, in metres after its scale, and turns with it. options are
 * MeshStandardMaterial's; color tints it. dispose() the material when done: the last one of a kind gives the pictures back.
 */
export function buildingSurface(stage, kind, seed = 1, options = {}) {
  if (!Object.hasOwn(KINDS, kind)) throw new Error(`there is no surface called ${kind}; there are ${SURFACES.join(", ")}`);
  const { renderer } = stage, k = KINDS[kind], key = `${kind} ${seed}`;
  if (!drawn.has(renderer)) drawn.set(renderer, new Map());
  const all = drawn.get(renderer);
  if (!all.has(key)) all.set(key, draw(stage, kind, seed));
  const pictures = all.get(key), material = new THREE.MeshStandardMaterial({ roughness: 1, metalness: k.metal, ...options });
  pictures.users++;
  material.name = `surface ${kind}`;
  material.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, { tsColour: { value: pictures.colour.texture }, tsSlopes: { value: pictures.slopes.texture }, tsTile: { value: k.tile }, tsRough: { value: k.rough } });
    const carried = "varying vec3 tsAt, tsFace;\nflat varying vec3 tsX, tsY, tsZ;\n";
    sh.vertexShader = carried + sh.vertexShader.replace("#include <begin_vertex>", `#include <begin_vertex>\n${VERTEX}`);
    sh.fragmentShader = `${carried}uniform sampler2D tsColour, tsSlopes;\nuniform float tsTile;\nuniform vec2 tsRough;\n` + sh.fragmentShader
      .replace("#include <map_fragment>", `
        vec3 tsN = normalize(tsFace), tsW = pow(abs(tsN), vec3(6.0)); tsW /= tsW.x + tsW.y + tsW.z;
        vec2 tsA = tsAt.zy / tsTile, tsB = tsAt.xz / tsTile, tsC = tsAt.xy / tsTile;
        vec4 tsLook = texture2D(tsColour, tsA) * tsW.x + texture2D(tsColour, tsB) * tsW.y + texture2D(tsColour, tsC) * tsW.z;
        diffuseColor.rgb *= tsLook.rgb;`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * mix(tsRough.x, tsRough.y, tsLook.a);")
      .replace("#include <normal_fragment_maps>", `
        vec3 tsP = texture2D(tsSlopes, tsA).xyz * 2.0 - 1.0, tsQ = texture2D(tsSlopes, tsB).xyz * 2.0 - 1.0, tsR = texture2D(tsSlopes, tsC).xyz * 2.0 - 1.0;
        vec3 tsBent = tsW.x * vec3(tsN.x * tsP.z, tsN.y * tsP.z + tsP.y, tsN.z * tsP.z + tsP.x)
          + tsW.y * vec3(tsN.x * tsQ.z + tsQ.x, tsN.y * tsQ.z, tsN.z * tsQ.z + tsQ.y) + tsW.z * vec3(tsN.x * tsR.z + tsR.x, tsN.y * tsR.z + tsR.y, tsN.z * tsR.z);
        normal = normalize(tsX * tsBent.x + tsY * tsBent.y + tsZ * tsBent.z) * faceDirection;`);
  };
  material.customProgramCacheKey = () => "ts-surface";
  let done = false;
  material.addEventListener("dispose", () => {
    if (done) return;
    done = true;
    if (--pictures.users) return;
    all.delete(key);
    pictures.colour.dispose(); pictures.slopes.dispose();
  });
  return material;
}
