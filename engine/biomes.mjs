// The colours of hair trigger's six biomes, as [r, g, b] from 0 to 1. They are display colours, as in a paint
// program: three.js takes them with color.setRGB(r, g, b, THREE.SRGBColorSpace).
//
// Worked out from hair trigger's page at commit 6a80b2c. grass, leaf and rock are the middle of its range for each.
// sand is its ground just above the sea, snow its ground at the highest tops, whatever they are made of there.
// fog is its sky at the horizon and sky is overhead. sea is deep water and shallow is water over a near bed.
const BIOMES = {
  beach: {
    grass: [0.506, 0.792, 0.485], leaf: [0.328, 0.5, 0.271], rock: [0.55, 0.51, 0.44],
    sand: [0.852, 0.766, 0.545], snow: [0.68, 0.66, 0.58], fog: [0.415, 0.626, 0.754],
    sky: [0.091, 0.231, 0.422], sea: [0.015, 0.11, 0.27], shallow: [0.12, 0.6, 0.62],
  },
  desert: {
    grass: [0.809, 0.748, 0.527], leaf: [0.479, 0.421, 0.246], rock: [0.65, 0.47, 0.35],
    sand: [0.75, 0.62, 0.442], snow: [0.8, 0.62, 0.47], fog: [0.607, 0.385, 0.218],
    sky: [0.231, 0.146, 0.133], sea: [0.032, 0.14, 0.22], shallow: [0.14, 0.54, 0.5],
  },
  jungle: {
    grass: [0.349, 0.742, 0.41], leaf: [0.233, 0.426, 0.215], rock: [0.425, 0.42, 0.355],
    sand: [0.389, 0.349, 0.224], snow: [0.48, 0.52, 0.43], fog: [0.503, 0.598, 0.551],
    sky: [0.158, 0.309, 0.371], sea: [0.015, 0.11, 0.14], shallow: [0.08, 0.5, 0.38],
  },
  volcanic: {
    grass: [0.527, 0.547, 0.461], leaf: [0.251, 0.365, 0.224], rock: [0.3, 0.285, 0.292],
    sand: [0.103, 0.095, 0.103], snow: [0.62, 0.58, 0.59], fog: [0.293, 0.138, 0.15],
    sky: [0.052, 0.057, 0.088], sea: [0.015, 0.042, 0.082], shallow: [0.075, 0.28, 0.34],
  },
  arctic: {
    grass: [0.634, 0.708, 0.68], leaf: [0.4, 0.533, 0.547], rock: [0.43, 0.465, 0.52],
    sand: [0.545, 0.579, 0.628], snow: [0.92, 0.94, 0.97], fog: [0.335, 0.455, 0.589],
    sky: [0.076, 0.133, 0.254], sea: [0.018, 0.075, 0.19], shallow: [0.16, 0.52, 0.66],
  },
  martian: {
    grass: [0.527, 0.547, 0.461], leaf: [0.557, 0.326, 0.229], rock: [0.515, 0.335, 0.265],
    sand: [0.424, 0.249, 0.195], snow: [0.76, 0.5, 0.4], fog: [0.513, 0.261, 0.207],
    sky: [0.171, 0.091, 0.133], sea: [0.06, 0.038, 0.085], shallow: [0.26, 0.22, 0.28],
  },
};

export const BIOME_NAMES = Object.keys(BIOMES);

/** A fresh copy, so that a world may change its own. */
export function biome(name) {
  if (!Object.hasOwn(BIOMES, name)) throw new Error(`there is no biome called ${name}; there are ${BIOME_NAMES.join(", ")}`);
  return structuredClone(BIOMES[name]);
}
