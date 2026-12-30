// A headset that is not there: what a browser gives a page that has one, driven by the test. It replaces navigator.xr, so
// no page under test can ask a real one, or the person, for anything. Hand it to a page with page.run(standInHeadset, ...).
export async function standInHeadset({ floor = true, refuse = false, side = 128 } = {}) {
  const THREE = await import("three"), { gl } = stage;
  const matrixOf = ({ position: p, orientation: q }) => new THREE.Matrix4().compose(new THREE.Vector3(p.x, p.y, p.z), new THREE.Quaternion(q.x, q.y, q.z, q.w), new THREE.Vector3(1, 1, 1));
  class Rigid {
    constructor(p = {}, q = {}) { this.position = { x: 0, y: 0, z: 0, w: 1, ...p }; this.orientation = { x: 0, y: 0, z: 0, w: 1, ...q }; this.matrix = matrixOf(this).toArray(); }
    static of(m) { const p = new THREE.Vector3(), q = new THREE.Quaternion(); m.decompose(p, q, new THREE.Vector3()); const { x, y, z, w } = q; return new Rigid({ x: p.x, y: p.y, z: p.z }, { x, y, z, w }); }
  }
  class Space { constructor(m) { this.m = m; } getOffsetReferenceSpace(by) { return new Space(this.m.clone().multiply(matrixOf(by))); } }
  const colour = gl.createTexture(), depth = gl.createRenderbuffer(), framebuffer = gl.createFramebuffer(), { TEXTURE_2D: T, RENDERBUFFER: R, FRAMEBUFFER: F } = gl;
  gl.bindTexture(T, colour); gl.texStorage2D(T, 1, gl.RGBA8, 2 * side, side);
  gl.bindRenderbuffer(R, depth); gl.renderbufferStorage(R, gl.DEPTH_COMPONENT24, 2 * side, side);
  gl.bindFramebuffer(F, framebuffer); gl.framebufferTexture2D(F, gl.COLOR_ATTACHMENT0, T, colour, 0); gl.framebufferRenderbuffer(F, gl.DEPTH_ATTACHMENT, R, depth);
  gl.bindFramebuffer(F, null); gl.bindTexture(T, null); gl.bindRenderbuffer(R, null);
  stage.renderer.resetState();
  gl.makeXRCompatible = async () => {};
  window.XRRigidTransform = Rigid;
  window.XRWebGLLayer = class { framebuffer = framebuffer; framebufferWidth = 2 * side; framebufferHeight = side; getViewport({ eye }) { return { x: eye === "left" ? 0 : side, y: 0, width: side, height: side }; } };
  const h = window.headset = {
    asked: 0, session: null, now: 0,
    head: { x: 0, y: floor ? 1.7 : 0, z: 0 }, turn: [0, 0],              // where it is, and how far it is turned left and up
    hands: {}, lost: false,
    /** One picture. */
    show(seconds = 1 / 72) {
      h.now += 1000 * seconds;
      const due = h.session?.due.splice(0) ?? [];
      for (const f of due) f(h.now, frame);
    },
    /** What each eye was shown, as rgba bytes. */
    eyes() {
      return ["left", "right"].map((eye) => { const out = new Uint8Array(4 * side * side); gl.bindFramebuffer(F, framebuffer); gl.readPixels(eye === "left" ? 0 : side, 0, side, side, gl.RGBA, gl.UNSIGNED_BYTE, out); gl.bindFramebuffer(F, null); return out; });
    },
  };
  const seen = (space, m) => Rigid.of(space.m.clone().invert().multiply(m));
  const frame = {
    getViewerPose(space) {
      if (h.lost) return null;
      const head = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(h.turn[1], h.turn[0], 0, "YXZ")).setPosition(h.head.x, h.head.y, h.head.z);
      const view = (eye, x) => ({ eye, transform: seen(space, head.clone().multiply(new THREE.Matrix4().makeTranslation(x, 0, 0))), projectionMatrix: new THREE.PerspectiveCamera(90, 1, 0.25, 28000).projectionMatrix.toArray() });
      return { transform: seen(space, head), views: [view("left", -0.032), view("right", 0.032)] };
    },
    getJointPose(joint, space) { const at = joint(); return at ? { transform: seen(space, new THREE.Matrix4().makeTranslation(...at)) } : null; },
    getPose() { return null; },
  };
  class Session extends EventTarget {
    due = []; renderState = {}; visibilityState = "visible";
    get inputSources() { return Object.keys(h.hands).map((handedness) => ({ handedness, hand: { get: (name) => () => h.hands[handedness]?.[name] } })); }
    updateRenderState(s) { Object.assign(this.renderState, s); delete this.renderState.layers; }
    async requestReferenceSpace(kind) { if (kind === "local-floor" && !floor) throw new DOMException("no floor", "NotSupportedError"); return new Space(new THREE.Matrix4()); }
    requestAnimationFrame(f) { this.due.push(f); return this.due.length; }
    cancelAnimationFrame() { this.due = []; }
    async end() { if (h.session !== this) throw new DOMException("it has ended", "InvalidStateError"); h.session = null; this.dispatchEvent(new Event("end")); }
  }
  Object.defineProperty(navigator, "xr", { configurable: true, value: {
    isSessionSupported: async (mode) => mode === "immersive-vr",
    async requestSession() { h.asked++; if (refuse) throw new DOMException("they said no", "NotAllowedError"); return h.session = new Session(); },
  } });
}
