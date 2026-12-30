import assert from "node:assert/strict";
import test from "node:test";
import { makeFlashMeter } from "./flashes.mjs";

const width = 160, height = 96;
/** Four seconds of a dark picture with one square of `side` pixels, whose colour at each time paint gives. */
function measure(paint, { side = 64, fps = 60, back = 60 } = {}) {
  const meter = makeFlashMeter({ width, height, fps }), rgba = new Uint8Array(4 * width * height);
  for (let f = 0; f < 4 * fps; f++) {
    const colour = paint(f / fps);
    for (let y = 0, p = 0; y < height; y++) for (let x = 0; x < width; x++, p += 4) rgba.set(x < side && y < side ? colour : [back, back, back], p);
    meter.see(rgba);
  }
  return meter.report();
}
const blink = (hertz, a = [60, 60, 60], b = [220, 220, 220]) => (t) => (Math.floor(2 * hertz * t + 1e-9) % 2 ? b : a);

test("it counts flashes in a second", () => {
  for (const hertz of [1, 2, 3, 5, 12]) assert.equal(measure(blink(hertz)).rate, hertz);
  assert.equal(measure(blink(2)).area, 0);
  assert.equal(measure(blink(3)).area, 64 * 64);
  assert.equal(measure(blink(5), { fps: 30 }).rate, 5);
});

test("a soft wave counts like a hard one, and a faint one, a steady one and a single change do not flash", () => {
  const wave = (hertz, much) => (t) => Array(3).fill(140 + much * Math.cos(2 * Math.PI * hertz * t));
  assert.equal(measure(wave(3, 70)).rate, 3);
  assert.equal(measure(wave(3, 8)).rate, 0);
  assert.equal(measure(() => [200, 200, 200]).rate, 0);
  assert.equal(measure((t) => (t < 2 ? [60, 60, 60] : [220, 220, 220])).rate, 0.5);
});

test("what is too small to notice does not count, but is told of", () => {
  const { rate, area } = measure(blink(6), { side: 16 });
  assert.deepEqual([rate, area], [0, 256]);
  assert.equal(measure(blink(6), { side: 32 }).rate, 6);
});

test("it counts a deep red apart from brightness, and tells how much the whole picture jumps", () => {
  const red = measure(blink(4, [40, 0, 0], [130, 0, 0]));
  assert.deepEqual([red.rate, red.red], [0, 4]);
  assert.ok(Math.abs(measure(blink(1, [0, 0, 0], [255, 255, 255]), { side: 160 }).whole - 1) < 1e-3);
  assert.ok(measure(blink(1)).whole < 0.2);
});
