// Seeded random numbers. Whole-number arithmetic only, so every browser gives the same ones.

/** One stream of numbers. The same seed and stream name always start it at the same place. */
export function makeRandom(seed, stream) {
  if (seed === undefined || seed === null || Number.isNaN(seed)) throw new TypeError("makeRandom needs a seed");
  return start(stream === undefined ? [String(seed)] : [String(seed), String(stream)]);
}

function start(path) {
  let [a, b, c, d] = scatter(JSON.stringify(path));
  // sfc32, by Chris Doty-Humphrey, public domain
  const next = () => {
    const t = (((a + b) | 0) + d) | 0;
    d = (d + 1) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    c = (c + t) | 0;
    return (t >>> 0) / 4294967296;
  };
  for (let i = 0; i < 12; i++) next();
  return {
    /** From 0 up to, but never, 1. */
    next,
    /** From a up to b. */
    range: (from, to) => from + (to - from) * next(),
    /** A stream of its own, which neither takes numbers from this one nor depends on how many were taken. */
    stream: (name) => start([...path, String(name)]),
  };
}

/** Four 32-bit numbers from a text: FNV-1a from four starts, each stirred as murmur3 does at its end. */
function scatter(text) {
  return [0x811c9dc5, 0x9e3779b9, 0x85ebca6b, 0xc2b2ae35].map((h) => {
    for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 0x01000193);
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return h ^ (h >>> 16);
  });
}
