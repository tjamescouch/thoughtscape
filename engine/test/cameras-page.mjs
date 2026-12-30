// examples/cameras in a real Chrome, for the tests of what it draws.
import { sleep } from "./browser.mjs";

/** The page with a clock of the test's own: tick(seconds) shows one more picture. */
export async function camerasPage(browser, t, query = "", { width = 640, height = 400, calm = false, before = "" } = {}) {
  const p = await browser.open({ width, height, calm });
  t.after(() => p.close());
  const at = await p.run(() => location.origin);
  await p.call("Page.addScriptToEvaluateOnNewDocument", { source: `{
    let now = 0, due = [];
    window.requestAnimationFrame = (f) => due.push(f);
    window.cancelAnimationFrame = () => { due = []; };
    window.tick = (seconds = 1 / 60) => { now += 1000 * seconds; const all = due; due = []; for (const f of all) f(now); };
    window.photo = () => {
      const { gl } = stage, { drawingBufferWidth: w, drawingBufferHeight: h } = gl, out = new Uint8Array(4 * w * h);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, out);
      return out;
    };
    window.differ = (a, b) => { let s = 0; for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i]); return s / a.length; };
    ${before}
  }` });
  await p.call("Page.navigate", { url: `${at}/examples/cameras/index.html${query}` });
  for (let i = 0; i < 400 && !(await p.run(() => Boolean(window.cameras)).catch(() => false)); i++) await sleep(100);
  return p;
}
