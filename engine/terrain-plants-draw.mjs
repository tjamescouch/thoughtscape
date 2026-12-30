// The trees and boulders of the ground's picture: their shapes, and where they stand. Used by terrain-draw.mjs alone.
// The trees are hair trigger's, by the same author, MIT. Nothing here decides an outcome.
import * as THREE from "three";

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const MOST_TREES = 480, MOST_BOULDERS = 260, ISLAND = 3400;
const TRIES = 14000, TRIES_A_STEP = 100;                    // for 480 trees; more for more, so that they are all there as soon

/**
 * What a biome's colours say of its ground and its trees. ground is 0 for bright sand, 1 for forest floor, 2 for snow
 * and 3 for bare rock and grit. lush, from 0 to 1, is how green the land is between the shore and the tops. Where leaves
 * would be red nothing grows, and there are more rocks. trees and boulders are how many, over hair trigger's number.
 */
export function character({ leaf, sand }) {
  const lush = clamp((leaf[1] - Math.max(leaf[0], leaf[2]) - 0.11) / 0.06, 0, 1), dry = leaf[0] > leaf[1];
  const ground = sand[0] > 0.6 ? 0 : lush > 0.5 ? 1 : sand[2] > sand[0] + 0.04 ? 2 : 3;
  const tree = ground === 0 ? (dry ? "acacia" : "palm") : ground === 1 ? "broadleaf" : "conifer";
  const barren = leaf[0] > 1.5 * leaf[1], trees = barren ? 0 : { acacia: 0.28, palm: 0.78, broadleaf: 8, conifer: 0.66 }[tree];
  return { lush, ground, tree, trees, tall: tree === "broadleaf" ? 1.4 : 1, boulders: barren ? 2 : 1, highest: { broadleaf: 132, acacia: 68 }[tree] ?? 104 };
}

// ---- shapes ----
// About 8.5 m tall at scale 1. The colour of a corner is baked shade: dark inside and underneath, light at the tips.
function treeShapes(kind, random) {
  const make = () => ({ p: [], c: [] });
  const tri = (o, a, b, c, sa, sb, sc) => { o.p.push(...a, ...b, ...c); for (const v of [sa, sb, sc]) o.c.push(v, v, v); };
  const finish = (o) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(o.p, 3));
    g.setAttribute("color", new THREE.Float32BufferAttribute(o.c, 3));
    g.computeVertexNormals();
    return g;
  };
  // a skirt of drooping boughs: a star-shaped rim, its tips lower and lighter than its notches
  const skirt = (o, y, r, h, n, turn) => {
    const rim = [];
    for (let k = 0; k < n * 2; k++) {
      const tip = k % 2 === 0, a = turn + k / n * Math.PI + random.range(-0.06, 0.06), far = r * (tip ? 1 + random.range(-0.12, 0.12) : 0.62);
      rim.push([[Math.cos(a) * far, y - (tip ? 0.17 * r : 0), Math.sin(a) * far], tip ? 1.12 : 0.62]);
    }
    rim.forEach(([a, sa], k) => {
      const [b, sb] = rim[(k + 1) % rim.length];
      tri(o, [0, y + h, 0], b, a, 0.80, sb, sa);
      tri(o, [0, y + h * 0.18, 0], a, b, 0.22, sa * 0.42, sb * 0.42);
    });
  };
  // a lumpy mass of leaves
  const blob = (o, cx, cy, cz, r, flat) => {
    const g = new THREE.IcosahedronGeometry(1, 1), q = g.attributes.position;
    const corner = (i) => {
      const x = q.getX(i), y = q.getY(i), z = q.getZ(i);
      const k = r * (1 + 0.26 * Math.sin(x * 5.1 + cx * 3) * Math.cos(z * 4.7 + cy) + 0.12 * Math.sin(y * 9 + cz * 2));
      return [[cx + x * k, cy + y * k * flat, cz + z * k], 0.42 + 0.68 * clamp(y * 0.5 + 0.55, 0, 1)];
    };
    for (let i = 0; i < q.count; i += 3) { const a = corner(i), b = corner(i + 1), c = corner(i + 2); tri(o, a[0], b[0], c[0], a[1], b[1], c[1]); }
    g.dispose();
  };
  const tube = (o, points, radii, n = 6) => {
    for (let s = 0; s < points.length - 1; s++) for (let k = 0; k < n; k++) {
      const at = (i, kk) => { const a = kk / n * Math.PI * 2; return [points[i][0] + Math.cos(a) * radii[i], points[i][1], points[i][2] + Math.sin(a) * radii[i]]; };
      const a = at(s, k), b = at(s, k + 1), c = at(s + 1, k), d = at(s + 1, k + 1), l = 0.75 + 0.3 * (s / points.length);
      tri(o, a, c, b, l, l, l); tri(o, b, c, d, l, l, l);
    }
  };
  const frond = (o, [tx, ty, tz], a, long, rise, droop, wide) => {
    const ca = Math.cos(a), sa = Math.sin(a), parts = 6;
    let was = null;
    for (let k = 0; k <= parts; k++) {
      const t = k / parts, x = t * long, y = rise * Math.sin(t * 1.9) - droop * t * t, w = wide * Math.sin(Math.min(1, 0.16 + t * 0.95) * Math.PI) ** 0.7 + 0.03;
      const m = [tx + ca * x, ty + y, tz + sa * x], l = [m[0] - sa * w, m[1] - w * 0.55, m[2] + ca * w], r = [m[0] + sa * w, m[1] - w * 0.55, m[2] - ca * w], s = 0.6 + 0.55 * t;
      if (was) {
        tri(o, was.m, was.l, m, was.s, was.s * 0.72, s); tri(o, was.l, l, m, was.s * 0.72, s * 0.72, s);
        tri(o, was.m, m, was.r, was.s, s, was.s * 0.72); tri(o, was.r, m, r, was.s * 0.72, s, s * 0.72);
      }
      was = { m, l, r, s };
    }
  };

  const trunk = make(), low = make(), high = make();
  if (kind === "conifer") {
    tube(trunk, [[0, 0, 0], [0, 3.4, 0]], [0.34, 0.2]);
    skirt(low, 1.7, 2.25, 2.3, 7, 0); skirt(low, 2.9, 1.95, 2.2, 7, 0.5); skirt(low, 4.0, 1.62, 2.0, 7, 0.9);
    skirt(high, 5.1, 1.28, 1.8, 6, 0.2); skirt(high, 6.1, 0.94, 1.6, 6, 0.8); skirt(high, 7.0, 0.58, 1.7, 5, 0.4);
  } else if (kind === "palm") {
    const stem = [[0, 0, 0], [0.12, 1.8, 0], [0.40, 3.7, 0.05], [0.85, 5.5, 0.1], [1.4, 7.2, 0.1]];
    tube(trunk, stem, [0.36, 0.25, 0.21, 0.19, 0.17]);
    for (let k = 0; k < 7; k++) frond(low, stem[4], k / 7 * 6.283 + 0.3 + random.range(0, 0.3), random.range(3.1, 3.6), 0.35, 2.5, 0.46);
    for (let k = 0; k < 7; k++) frond(high, stem[4], k / 7 * 6.283 + random.range(0, 0.3), random.range(3.3, 3.8), 1.35, 1.7, 0.46);
  } else if (kind === "broadleaf") {
    tube(trunk, [[0, 0, 0], [0.1, 2.2, 0], [0, 4.4, 0.1]], [0.46, 0.28, 0.2]);
    blob(low, 1.35, 4.3, 0.3, 1.75, 0.72); blob(low, -1.15, 4.6, 0.95, 1.7, 0.74); blob(low, -0.25, 4.2, -1.4, 1.7, 0.7);
    blob(high, 0.15, 6.0, 0.1, 2.05, 0.80); blob(high, 0.9, 6.9, -0.5, 1.15, 0.8);
  } else {
    tube(trunk, [[0, 0, 0], [0.25, 1.9, 0], [-0.1, 4.0, 0.1]], [0.34, 0.2, 0.14]);
    tube(trunk, [[0.25, 1.9, 0], [1.4, 4.1, 0.3]], [0.17, 0.09], 5);
    blob(low, 1.5, 4.5, 0.3, 1.75, 0.34); blob(low, -1.2, 4.4, -0.6, 1.6, 0.34);
    blob(high, 0.1, 5.15, 0.2, 2.2, 0.32);
  }
  return [finish(trunk), finish(low), finish(high)];
}

/** Hair trigger's rock, a dodecahedron, with its corners pushed in and out so that no two sides match. Radius 1. */
function boulderShape(random) {
  const g = new THREE.DodecahedronGeometry(1, 0), p = g.attributes.position, pushed = new Map();
  for (let i = 0; i < p.count; i++) {
    const v = [p.getX(i), p.getY(i), p.getZ(i)], key = v.map((x) => x.toFixed(3)).join();
    if (!pushed.has(key)) pushed.set(key, random.range(0.78, 1.16));
    p.setXYZ(i, ...v.map((x) => x * pushed.get(key)));
  }
  g.setAttribute("color", new THREE.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
  g.computeVertexNormals();
  return g;
}

/** Smooth noise from 0 to 1, for groves: the corners of a lattice come from a table that random fills. */
function noise(random) {
  const table = Float32Array.from({ length: 4096 }, () => random.next()), corner = (i, j) => table[(i & 63) * 64 + (j & 63)];
  return (x, z) => {
    const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    return (corner(i, j) * (1 - u) + corner(i + 1, j) * u) * (1 - v) + (corner(i, j + 1) * (1 - u) + corner(i + 1, j + 1) * u) * v;
  };
}

/**
 * Trees and boulders for a ground size metres wide: fewer on a smaller one, and none on a sand pit. material(options)
 * makes what they are drawn with. Places are tried by a count, in one order.
 */
export function makePlants({ ground, size, biome, isWet, random, material }) {
  const kind = character(biome), share = Math.min(1, (size / ISLAND) ** 2), group = new THREE.Group(), grove = noise(random.stream("groves"));
  const place = random.stream("places"), dummy = new THREE.Object3D(), colour = new THREE.Color();
  const wanted = { tree: Math.floor(MOST_TREES * kind.trees * share), boulder: Math.floor(MOST_BOULDERS * kind.boulders * share) };
  const placed = { tree: [], boulder: [] }, none = !wanted.tree && !wanted.boulder;
  const more = Math.max(1, kind.trees);
  let tries = none ? 0 : TRIES * more, changed = false;

  const bark = { palm: 0x6b4423, acacia: 0x6e4e2e }[kind.tree] ?? 0x4d311e;
  const shapes = none ? [] : [...treeShapes(kind.tree, random.stream("shapes")), boulderShape(random.stream("boulders"))];
  const materials = none ? [] : [material({ color: bark, side: THREE.DoubleSide }), material({ side: THREE.DoubleSide }), material({ side: THREE.DoubleSide }), material({ flatShading: true })];
  const meshes = shapes.map((shape, i) => {
    const m = new THREE.InstancedMesh(shape, materials[i], Math.max(1, i < 3 ? wanted.tree : wanted.boulder));
    m.count = 0;
    m.frustumCulled = false;                                  // they stand all over the island
    group.add(m);
    return m;
  });
  const [trunks, lows, highs, rocks] = meshes;

  /** Stand it on the ground as it is now. One whose ground has gone, or been buried, is not there until that is undone. */
  function stand(p, i) {
    const y = ground.height(p.x, p.z);
    p.gone = Math.abs(y - p.y) > 0.5;
    dummy.position.set(p.x, y - p.sunk, p.z);
    dummy.rotation.set(...p.turn);
    dummy.scale.set(...(p.gone ? [0, 0, 0] : p.scale));
    dummy.updateMatrix();
    for (const m of p.tall ? [trunks, lows, highs] : [rocks]) { m.setMatrixAt(i, dummy.matrix); m.instanceMatrix.needsUpdate = true; }
    changed = true;
  }
  const paint = (mesh, i, c, by) => { mesh.setColorAt(i, colour.setRGB(...c.map((v) => clamp(v * by, 0, 1)), THREE.SRGBColorSpace)); mesh.instanceColor.needsUpdate = true; };

  function tryOne() {
    // drawn whether or not they are used, so that one place does not depend on another
    const x = place.range(-0.316, 0.316) * size, z = place.range(-0.243, 0.243) * size, [a, b, c, d, e, f] = Array.from({ length: 6 }, () => place.next());
    const y = ground.height(x, z);
    if (y < 2.2 || isWet?.(x, z)) return;
    const steep = Math.hypot(ground.gradX(x, z), ground.gradZ(x, z)), g = grove((x + 1300) * 0.014, (z + 1300) * 0.014);
    if (placed.tree.length < wanted.tree && y <= kind.highest && steep <= 0.82 && g >= 0.36) {
      const wide = kind.tall * (0.85 + g * 0.9) * (0.8 + a * 0.55), i = placed.tree.length;
      const p = { tall: true, x, y, z, sunk: 0.18, turn: [(b - 0.5) * 0.08, c * Math.PI * 2, (d - 0.5) * 0.08], scale: [wide, wide * (0.88 + e * 0.42), wide] };
      placed.tree.push(p);
      stand(p, i);
      paint(lows, i, biome.leaf, 0.86 + (f - 0.5) * 0.2);
      paint(highs, i, biome.leaf, 1.14 + (f - 0.5) * 0.2);
      trunks.count = lows.count = highs.count = i + 1;
    } else if (placed.boulder.length < wanted.boulder && steep > 0.3 && steep < 1.1 && a < 0.5) {
      const big = 0.5 + 2.4 * b * b * b, i = placed.boulder.length;                                   // most are small
      const p = { x, y, z, sunk: big * 0.25, turn: [c * 6.28, d * 6.28, e * 6.28], scale: [big, big * (0.6 + 0.4 * f), big * (0.75 + 0.4 * e)] };
      placed.boulder.push(p);
      stand(p, i);
      paint(rocks, i, biome.rock, 0.8 + 0.4 * f);
      rocks.count = i + 1;
    }
  }

  return {
    group,
    /** The most trees there can be. */
    most: wanted.tree,
    /** Try some more places: a step's worth. */
    grow() {
      for (let count = TRIES_A_STEP * more; count > 0 && tries > 0; count--, tries--) {
        if (placed.tree.length === wanted.tree && placed.boulder.length === wanted.boulder) tries = 1;
        else tryOne();
      }
    },
    /** The ground changed within this square. */
    settle([x0, z0, x1, z1]) {
      for (const list of [placed.tree, placed.boulder]) list.forEach((p, i) => { if (p.x >= x0 && p.x <= x1 && p.z >= z0 && p.z <= z1) stand(p, i); });
    },
    /** Whether anything came, went or moved since this was last asked. */
    moved() { const was = changed; changed = false; return was; },
    /** The trees that stand: [{ x, z, scale }]. */
    trees: () => placed.tree.filter((p) => !p.gone),
    counts: () => ({ trees: placed.tree.filter((p) => !p.gone).length, boulders: placed.boulder.filter((p) => !p.gone).length }),
    /** Give back the card's memory. Three.js makes it again if the group is drawn again. */
    free() { for (const m of meshes) { m.geometry.dispose(); m.material.dispose(); m.dispose(); } },
  };
}
