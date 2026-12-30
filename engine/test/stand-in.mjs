// A stage with a camera and controls and nothing to draw on, so that the cameras can be tested in Node.
export function makeStandIn() {
  const vector = (x = 0, y = 0, z = 0) => ({ x, y, z, set(a, b, c) { this.x = a; this.y = b; this.z = c; } });
  const heard = {}, cuts = [];
  return {
    cuts,                                                  // how long each lasts
    camera: { position: vector(0, 60, 140), fov: 38, aspect: 1.6, lookAt() {}, updateProjectionMatrix() {}, updateMatrixWorld() {} },
    controls: {
      target: vector(), enabled: true, enableDamping: false, dampingFactor: 0.05, rotateSpeed: 1, panSpeed: 1, zoomSpeed: 1, minDistance: 0.5, maxDistance: 6000,
      update() {}, addEventListener(what, does) { heard[what] = does; }, removeEventListener(what) { delete heard[what]; },
    },
    /** As if somebody had taken hold of the picture. */
    hold() { heard.start?.(); },
    cut(seconds) { cuts.push(seconds); },
  };
}
