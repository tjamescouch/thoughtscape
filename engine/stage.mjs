// A bare page to show a part in: a scene, a light, a sky colour, and a camera moved by mouse, touch and keys.
// The page needs an import map that names "three" and "three/addons/" at 0.160.0, as examples/kite/index.html has.
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { biome } from "./biomes.mjs";

const FLY = {                  // where each key goes: ahead, right, up. By place on the keyboard, whatever its letters
  KeyW: [1, 0, 0], ArrowUp: [1, 0, 0], KeyS: [-1, 0, 0], ArrowDown: [-1, 0, 0],
  KeyD: [0, 1, 0], ArrowRight: [0, 1, 0], KeyA: [0, -1, 0], ArrowLeft: [0, -1, 0],
  KeyE: [0, 0, 1], KeyQ: [0, 0, -1],
};

/** A part that takes over the lights, scene.background or controls puts back what it found when it is off or disposed of. */
export function createStage(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene(), colours = biome("beach");
  scene.background = new THREE.Color().setRGB(...colours.fog, THREE.SRGBColorSpace);
  const skyLight = new THREE.HemisphereLight(0xbcd4ea, 0x6b6250, 1.35);
  const sunLight = new THREE.DirectionalLight(0xfff4ea, 1.92);
  sunLight.position.set(-68, 52, -42);
  scene.add(skyLight, sunLight, sunLight.target);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.25, 28000);
  camera.position.set(0, 60, 140);
  const controls = new OrbitControls(camera, canvas);     // drag turns, right drag or two fingers pan, wheel or pinch zooms
  controls.minDistance = 0.5;
  controls.maxDistance = 6000;
  controls.update();

  // ---- flying by keys ----
  const held = new Set(), undo = [];
  const on = (where, what, does) => { where.addEventListener(what, does); undo.push(() => where.removeEventListener(what, does)); };
  let fast = false;
  on(window, "keydown", (e) => {
    fast = e.shiftKey;
    if (e.metaKey || e.key === "Meta") held.clear();       // a Mac does not say when a key is let go while Cmd is down
    if (!FLY[e.code] || !controls.enabled || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input, select, textarea, [contenteditable], [role=dialog]")) return;
    held.add(e.code);
    e.preventDefault();                                    // or the arrows scroll the page
  });
  on(window, "keyup", (e) => { fast = e.shiftKey; held.delete(e.code); });
  on(window, "blur", () => held.clear());

  const ahead = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
  function fly(seconds) {
    if (!held.size || !controls.enabled) return;
    camera.getWorldDirection(ahead);
    right.crossVectors(ahead, camera.up).normalize();
    move.set(0, 0, 0);
    for (const code of held) {
      const [f, r, u] = FLY[code];
      move.addScaledVector(ahead, f).addScaledVector(right, r).addScaledVector(camera.up, u);
    }
    if (move.lengthSq() < 1e-9) return;                    // two keys that cancel
    const speed = (3 + 0.6 * camera.position.distanceTo(controls.target)) * (fast ? 2.4 : 1);   // m/s, quicker from afar
    move.setLength(speed * Math.min(seconds, 0.1));
    camera.position.add(move);
    controls.target.add(move);
    controls.update();
  }

  // ---- size ----
  let sized = false;
  function fit() {
    if (sized || renderer.xr.isPresenting) return;         // the headset has its own
    sized = true;
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  const watch = new ResizeObserver(() => { sized = false; });   // a new size clears the canvas, so wait for the frame that draws it
  watch.observe(canvas);
  undo.push(() => watch.disconnect());
  fit();

  // ---- a graphics card that lets go of the page, as one may after sleep or a driver's fault ----
  // What the parts keep on the card is gone for good then, so there is no going on: say so once, and what to do.
  let lost = null;
  on(canvas, "webglcontextlost", () => {
    if (lost) return;
    renderer.setAnimationLoop(null);
    lost = document.createElement("p");
    lost.setAttribute("role", "alert");
    lost.style.cssText = "position:fixed;inset:0;margin:auto;width:max-content;max-width:calc(100vw - 48px);height:max-content;box-sizing:border-box;padding:14px 18px;border-radius:12px;"
      + "background:rgba(10,15,23,.97);border:1px solid rgba(94,234,212,.38);color:#e2e8f0;font:14px/1.5 ui-monospace,SFMono-Regular,Menlo,monospace";
    lost.textContent = "The graphics card stopped drawing this page. Reload the page to start again.";
    document.body.append(lost);
  });
  undo.push(() => lost?.remove());

  // ---- a change of camera that melts, since a picture that jumps is a flash ----
  let melting = null;
  function endMelt() {
    if (!melting) return;
    scene.remove(melting.sheet);
    melting.sheet.geometry.dispose(); melting.sheet.material.dispose(); melting.target.dispose();
    melting = null;
  }
  function cut(seconds) {
    if (lost || renderer.xr.isPresenting) return;
    const { x, y } = renderer.getDrawingBufferSize(new THREE.Vector2()), was = renderer.getRenderTarget();
    const target = new THREE.WebGLRenderTarget(x, y, { type: THREE.HalfFloatType, samples: 4 });
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);                        // with what is left of the picture before it, if that still melts
    renderer.setRenderTarget(was);
    endMelt();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { was: { value: target.texture }, much: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D was; uniform float much; varying vec2 at;\nvoid main() {\n gl_FragColor = vec4(texture2D(was, at).rgb, much);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}",
    }));
    sheet.frustumCulled = false;
    sheet.renderOrder = Infinity;
    scene.add(sheet);
    melting = { target, sheet, seconds, gone: 0 };
  }
  function melt(seconds) {
    if (!melting) return;
    const k = Math.min(1, melting.gone / melting.seconds);
    if (k === 1) return endMelt();
    melting.sheet.material.uniforms.much.value = 1 - k * k * (3 - 2 * k);
    melting.gone += Math.min(seconds, 0.1);                // a slow frame does not turn it into a jump
  }
  undo.push(endMelt);

  let last = null;
  on(document, "visibilitychange", () => { last = null; });   // time spent hidden is not time a slow machine lost

  return {
    gl: renderer.getContext(),
    scene, camera, renderer, controls, sunLight, skyLight,

    /** Call back before every frame with the seconds since the last one, then draw the scene. null stops. */
    frame(callback) {
      last = null;
      if (lost) return;
      renderer.setAnimationLoop(callback && ((now) => {
        const seconds = last === null ? 0 : Math.max(0, now - last) / 1000;
        last = now;
        fit();
        fly(seconds);
        callback(seconds);
        melt(seconds);
        renderer.render(scene, camera);
      }));
    },

    /** Keep the picture as it is now, and let it melt into the next ones over so many seconds. Call it before the camera moves. */
    cut,

    /** A target from gpu.mjs as a texture that three.js materials can sample. The target still owns it. */
    texture(target) {
      const texture = new THREE.Texture();
      renderer.properties.get(texture).__webglTexture = target.texture;
      return texture;
    },

    /** Stop, let go of the page and give back the context's memory. Parts dispose of what they put in the scene. */
    dispose() {
      renderer.setAnimationLoop(null);
      for (const f of undo) f();
      controls.dispose();
      renderer.dispose();
    },
  };
}
