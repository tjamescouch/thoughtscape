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
    const speed = (3 + 0.6 * camera.position.distanceTo(controls.target)) * (fast ? 2.4 : 1) * Math.min(1, (camera.fov / 38) ** 3);   // m/s, quicker from afar, and through binoculars so slow that what goes by does not flash
    move.setLength(speed * Math.min(seconds, 0.1));
    camera.position.add(move);
    controls.target.add(move);
    controls.update();
  }

  // ---- soft shadows and sharper pixels, for whoever has a card to spare ----
  const effects = { softShadows: false, sharp: false }, SHADOW = 2048;
  const sunWas = new THREE.Vector3(), aimWas = new THREE.Vector3(), way = new THREE.Vector3(), aside = new THREE.Vector3(), over = new THREE.Vector3(), at = new THREE.Vector3();
  let reach = 0;
  function setEffect(name, is) {
    if (!Object.hasOwn(effects, name)) throw new Error(`the stage has no effect called ${name}; it has ${Object.keys(effects).join(", ")}`);
    const was = effects[name];
    effects[name] = Boolean(is);
    if (name === "sharp") sized = false;
    else {
      sunLight.castShadow = effects.softShadows;
      renderer.shadowMap.enabled = effects.softShadows;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      if (effects.softShadows) sunLight.shadow.mapSize.set(SHADOW, SHADOW);
      else { sunLight.shadow.map?.dispose(); sunLight.shadow.map = null; }
    }
    return was;
  }
  /** Draw the scene, with the light moved to where its shadows are looked at and put back afterwards. */
  function render() {
    if (!effects.softShadows) return renderer.render(scene, camera);
    sunWas.copy(sunLight.position); aimWas.copy(sunLight.target.position);
    way.subVectors(sunWas, aimWas).normalize();
    // around what is looked at, or a little ahead when that is close by. The size goes in doublings, so it seldom changes
    const far = camera.position.distanceTo(controls.target), want = Math.min(Math.max(1.2 * far, 80), 640);
    if (want > reach || want < 0.4 * reach) reach = 80 * 2 ** Math.ceil(Math.log2(want / 80) - 1e-9);
    camera.getWorldDirection(at).multiplyScalar(Math.max(far, 0.6 * reach)).add(camera.position);
    const pixel = 2 * reach / SHADOW;
    // by whole pixels of the shadow's own picture, or its edges would crawl as the camera moves
    aside.crossVectors(sunLight.up, way).normalize(); over.crossVectors(way, aside);
    const a = at.dot(aside), b = at.dot(over), c = at.dot(way);
    at.set(0, 0, 0).addScaledVector(aside, Math.round(a / pixel) * pixel).addScaledVector(over, Math.round(b / pixel) * pixel).addScaledVector(way, c);
    sunLight.target.position.copy(at); sunLight.position.copy(at).addScaledVector(way, 1000);
    const { shadow } = sunLight, { camera: seen } = shadow;
    if (seen.right !== reach) { Object.assign(seen, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 2000 }); seen.updateProjectionMatrix(); }
    shadow.normalBias = 1.5 * pixel; shadow.bias = -0.0001;
    renderer.render(scene, camera);
    sunLight.position.copy(sunWas); sunLight.target.position.copy(aimWas);
  }
  undo.push(() => setEffect("softShadows", false));

  // ---- size ----
  let sized = false;
  function fit() {
    if (sized || renderer.xr.isPresenting) return;         // the headset has its own
    sized = true;
    const w = Math.max(1, canvas.clientWidth), h = Math.max(1, canvas.clientHeight);
    renderer.setPixelRatio(effects.sharp ? Math.min(1.5 * devicePixelRatio, 3) : Math.min(devicePixelRatio, 2));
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
    melting.sheet.geometry.dispose(); melting.sheet.material.dispose(); melting.was.dispose();
    melting = null;
  }
  function cut(seconds) {
    if (lost || renderer.xr.isPresenting) return;
    render();                                              // the last picture again, as the canvas no longer has it; with what is left of one that still melts
    const { x, y } = renderer.getDrawingBufferSize(new THREE.Vector2()), was = new THREE.FramebufferTexture(x, y);
    renderer.copyFramebufferToTexture(new THREE.Vector2(), was);
    endMelt();
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
      uniforms: { was: { value: was }, much: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
      vertexShader: "varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: "uniform sampler2D was; uniform float much; varying vec2 at; void main() { gl_FragColor = vec4(texture2D(was, at).rgb, much); }",
    }));
    sheet.frustumCulled = false;
    sheet.renderOrder = Infinity;
    scene.add(sheet);
    melting = { was, sheet, seconds, gone: 0 };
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
        render();
      }));
    },

    /** Keep the picture as it is now, and let it melt into the next ones over so many seconds. Call it before the camera moves. */
    cut,

    /**
     * Turn on or off, both off at first: softShadows, that of every mesh with castShadow on every one with receiveShadow, up
     * to 80 to 640 m round what is looked at; and sharp, half as many pixels again each way, 3 to a page's own at most. Gives what it was.
     */
    setEffect,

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
