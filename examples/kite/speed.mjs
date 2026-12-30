// The page's speed test, opened with ?speed. It times frames and says how it went; it stores and sends nothing.
// What "smooth" means is in owl/components/kite-selection-world.md.
export const WARM = 3, RUN = 20;              // seconds
const ENOUGH = 58, LATE = 33, FEW = 0.01, FROZEN = 250;     // frames a second, milliseconds, share of frames, milliseconds

/** The keys the test holds down, `t` seconds into the flight: a walk round a square, reeling as it goes. */
export function autopilot(t) {
  const s = t % 8, keys = new Set();
  if (s % 2 < 1.5) keys.add(["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"][Math.floor(s / 2)]);
  if (s >= 1 && s < 2) keys.add("]");
  if (s >= 5 && s < 6) keys.add("[");
  return keys;
}
/** What the kite wants then: it changes its mind every 5 s. */
export const wants = (t) => (Math.floor(t / 5) % 2 ? -1 : 1);

/** What a run of frames amounts to. `gaps` are the milliseconds from each frame to the next. */
export function judge(gaps) {
  const total = gaps.reduce((a, b) => a + b, 0), fps = Math.round(gaps.length / total * 1000), slowest = Math.max(...gaps);
  const late = gaps.filter((g) => g > LATE).length / gaps.length;
  return {
    smooth: fps >= ENOUGH && late <= FEW && slowest <= FROZEN, fps, late, slowest,
    held30: gaps.filter((g) => g > 31 && g < 36).length >= 0.9 * gaps.length,   // steady, not struggling
  };
}

/** The result in words: one line to read aloud, and the small print. */
export function words({ smooth, fps, late, slowest, held30 }, size, graphics) {
  const small = [`${(late * 100).toFixed(1)}% of frames were late (over ${LATE} ms). The slowest took ${slowest.toFixed(0)} ms.`];
  if (held30) small.push("Frames came at a steady 30 a second, so the screen or a low-power mode may be limiting the page, or the page is too slow for this machine.");
  small.push(`Window ${size}.${graphics ? ` Graphics: ${graphics}.` : ""}`);
  return { line: `${smooth ? "Smooth" : "Not smooth"}: ${fps} frames a second`, small };
}

/** Times one test. Give `frame` every frame's time in milliseconds; it returns the seconds left, or the verdict once. */
export function speedTest() {
  let from = null, last = null, gaps = [];
  return {
    restart() { from = last = null; gaps = []; },
    frame(now) {
      from ??= now;
      const at = (now - from) / 1000;
      if (last !== null && last - from >= WARM * 1000) gaps.push(now - last);
      last = now;
      return at < WARM + RUN ? { left: Math.ceil(WARM + RUN - at) } : { verdict: judge(gaps) };
    },
  };
}
