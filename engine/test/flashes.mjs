// How often a picture flashes, measured from its frames: one after another, every one that would be shown. It runs in a
// page or in Node. A swing is a change of a tenth of full brightness or more, one way, where the darker end is below
// 0.8; a flash is two swings, there and back; and a second of time is any second, wherever it starts. That is how WCAG 2.3.1 counts,
// and red has its own count there too. WCAG lets a small area flash; this one takes far smaller ones: see notice.

const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4));

/**
 * width and height are the picture's, in pixels, and fps how many pictures a second are shown. Brightness is averaged over
 * squares of `block` pixels. notice is the smallest area, in pixels, that counts: flashing squares that touch, together.
 * Give each picture to see(), as rgba bytes. report() then gives:
 *   rate   the most flashes in a second that an area of notice or more has; a swing with no way back yet is half a one
 *   area   the largest area, in pixels, that has more than `most` flashes in a second, however small; and when, in seconds
 *   red    as rate, for changes to and from a deep red
 *   whole  the most the brightness of the whole picture changes in half a second, from 0 to 1
 */
export function makeFlashMeter({ width, height, fps = 60, block = 16, notice = 1024, most = 2 }) {
  const across = Math.ceil(width / block), down = Math.ceil(height / block), n = across * down;
  const light = new Float64Array(n), red = new Float64Array(n), size = new Float64Array(n), whole = [];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) size[Math.floor(y / block) * across + Math.floor(x / block)]++;
  let frames = 0;

  /** Finds the swings of each square, as the numbers of the frames they are complete in. */
  function counter(step, below) {
    const high = new Float64Array(n), low = new Float64Array(n), way = new Int8Array(n), swings = Array.from({ length: n }, () => []);
    return {
      swings,
      see(values) {
        for (let i = 0; i < n; i++) {
          const v = values[i];
          if (!frames) { high[i] = low[i] = v; continue; }
          if (v > high[i]) high[i] = v;
          if (v < low[i]) low[i] = v;
          if (way[i] <= 0 && v - low[i] >= step && low[i] < below) { way[i] = 1; high[i] = v; swings[i].push(frames); }
          else if (way[i] >= 0 && high[i] - v >= step && v < below) { way[i] = -1; low[i] = v; swings[i].push(frames); }
        }
      },
    };
  }
  const bright = counter(0.1, 0.8), reds = counter(20 / 320, Infinity);

  /** The largest joined area of squares with at least `least` swings in the second that ends with a frame. */
  function largest(counts, least) {
    const seen = new Uint8Array(n);
    let best = 0;
    for (let i = 0; i < n; i++) {
      if (seen[i] || counts[i] < least) continue;
      let area = 0;
      const todo = [i];
      seen[i] = 1;
      while (todo.length) {
        const k = todo.pop(), x = k % across;
        area += size[k];
        for (const [next, ok] of [[k - 1, x > 0], [k + 1, x < across - 1], [k - across, k >= across], [k + across, k + across < n]]) {
          if (ok && !seen[next] && counts[next] >= least) { seen[next] = 1; todo.push(next); }
        }
      }
      best = Math.max(best, area);
    }
    return best;
  }

  function busiest(swings) {
    const ends = new Set(swings.flat()), counts = new Uint16Array(n);
    let rate = 0, area = 0, at = 0;
    for (const end of ends) {
      let top = 0;
      for (let i = 0; i < n; i++) { let c = 0; for (const f of swings[i]) if (f <= end && f > end - fps) c++; counts[i] = c; top = Math.max(top, c); }
      while (top / 2 > rate && largest(counts, top) < notice) top--;
      rate = Math.max(rate, top / 2);
      const over = largest(counts, 2 * most + 1);
      if (over > area) { area = over; at = end / fps; }
    }
    return { rate, area, at };
  }

  return {
    see(rgba) {
      light.fill(0); red.fill(0);
      for (let y = 0, p = 0; y < height; y++) for (let x = 0, row = Math.floor(y / block) * across; x < width; x++, p += 4) {
        const r = LINEAR[rgba[p]], g = LINEAR[rgba[p + 1]], b = LINEAR[rgba[p + 2]], i = row + Math.floor(x / block);
        light[i] += 0.2126 * r + 0.7152 * g + 0.0722 * b;
        if (r >= 0.8 * (r + g + b)) red[i] += Math.max(0, r - g - b);
      }
      let all = 0;
      for (let i = 0; i < n; i++) { all += light[i]; light[i] /= size[i]; red[i] /= size[i]; }
      bright.see(light); reds.see(red);
      whole.push(all / (width * height));
      frames++;
    },
    report() {
      const half = Math.round(fps / 2);
      let jump = 0;
      for (let i = 0; i < whole.length; i++) for (let k = i + 1; k <= i + half && k < whole.length; k++) jump = Math.max(jump, Math.abs(whole[k] - whole[i]));
      return { frames, ...busiest(bright.swings), red: busiest(reds.swings).rate, whole: jump };
    },
  };
}

/** In a page: call draw(1 / fps) for each picture, read what the canvas of gl then shows, and measure that. */
export function filmFlashes(gl, draw, { seconds = 5, fps = 60, ...options } = {}) {
  const { drawingBufferWidth: width, drawingBufferHeight: height } = gl, meter = makeFlashMeter({ width, height, fps, ...options }), rgba = new Uint8Array(4 * width * height);
  for (let i = 0; i < Math.round(seconds * fps); i++) {
    draw(1 / fps);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
    meter.see(rgba);
  }
  return meter.report();
}
