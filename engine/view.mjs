// How a world is looked at: the cameras, and what is in the middle of the view. No Three.js in here, only the stage's
// own camera and controls. Nothing here decides an outcome.
import { makeRandom } from "./random.mjs";

const CLEAR = 1.45;              // m from the ground and the water that a camera keeps, but one that walks
const EYE = 1.6;                 // m, the eyes of somebody who stands
const CUT = 0.7;                 // seconds in which one picture melts into the next
const REST = 1.1;                // seconds from one cut to the next, at least: a cut is half a flash
const LOOK = 1;                  // the most radians a second that a camera that goes with something turns, and 0.4 of that up and down
const WEIGHT = 0.05;             // of what is left of a drag, how much goes by in a sixtieth of a second
const STEEP = 1.3;               // radians up or down that a camera looks, at most: beyond it the picture spins
const KEYS = /^(Key[WASDEQC]|Arrow(Up|Down|Left|Right))$/;
const NAMES = ["orbit", "follow", "chase", "drone", "walk", "side", "director"];

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const turnTo = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));
/** The part of a gap that closes in dt seconds, when it would close by two thirds in tau. */
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
const direction = (bearing, up, out = []) => { out[0] = Math.cos(up) * Math.cos(bearing); out[1] = Math.sin(up); out[2] = Math.cos(up) * Math.sin(bearing); return out; };

// ---- what a line meets ----

/**
 * How far along a line the ground or water is that it meets first, in metres, or null. height(x, z) is the top of
 * whatever is there, from is above it, and dir has length 1. Out to 5 km it looks at every metre where the line is
 * near the ground, and at the dips between, so only an edge that the line cuts by less than a metre can be missed.
 */
export function meets(height, [x, y, z], [dx, dy, dz], far = 28000) {
  const over = (s) => y + dy * s - height(x + dx * s, z + dz * s);
  const half = (a, b) => { for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (over(m) > 0) a = m; else b = m; } return b; };
  let s0 = 0, h0 = Infinity, s1 = 0, h1 = over(0);
  if (h1 <= 0) return 0;
  while (s1 < far) {
    const s2 = Math.min(far, s1 + Math.max(1, (h1 - 100) / 4, (s1 - 5000) / 200)), h2 = over(s2);
    if (h2 <= 0) return half(s1, s2);
    if (h1 < h0 && h1 <= h2 && h1 < s2 - s0) {             // the lowest of three: is it below 0 somewhere between?
      let a = s0, b = s2;
      for (let i = 0; i < 24; i++) { const p = a + (b - a) / 3, q = b - (b - a) / 3; if (over(p) < over(q)) b = q; else a = p; }
      if (over((a + b) / 2) <= 0) return half(s0, (a + b) / 2);
    }
    s0 = s1; h0 = h1; s1 = s2; h1 = h2;
  }
  return null;
}

/** Whether nothing is in the way from one place to within `short` metres of another. */
function inSight(height, from, to, short) {
  const d = to.map((v, i) => v - from[i]), long = Math.hypot(...d), end = long - short;
  if (from[1] - height(from[0], from[2]) < 0.2) return false;
  for (let s = 0; s < end; s += Math.max(0.5, end / 400)) if (from[1] + d[1] * s / long - height(from[0] + d[0] * s / long, from[2] + d[2] * s / long) < 0.2) return false;
  return true;
}

// ---- the cameras ----

/**
 * A world part that places the stage's camera. mode(name, target) chooses one of orbit, follow, chase, drone, walk, side
 * and director; target is what it looks at, or a list of such for the director:
 *   [x, y, z], a place that stays; or
 *   at(t, out), which fills out with where it is, and as a fourth number its bearing if it has one; or
 *   { at, size }, either of those and about how many metres it is from its middle to its edge, 1 unless said.
 * wind and water may be left out. shake(out) is how far the picture is shaken, in metres.
 */
export function makeCameras(stage, { ground, water, wind, random = makeRandom(1), shake } = {}) {
  if (typeof ground?.height !== "function") throw new TypeError("cameras need a ground, { height(x, z), ... }");
  const { camera, controls } = stage, canvas = controls.domElement, choice = random.stream("director");
  const top = (x, z) => (water ? Math.max(ground.height(x, z), water.surface(x, z)) : ground.height(x, z));
  const less = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  const round = (x, z, r) => [top(x + r, z), top(x - r, z), top(x, z + r), top(x, z - r)];
  /** The lowest that a camera may be at a place: clear of what is under it and just beside it, but for a wall, which is no floor. */
  const floor = (x, z, clear = CLEAR) => { const h = top(x, z); return clear + Math.max(h, ...round(x, z, 0.65).filter((v) => v - h < 2)); };
  /** Whether a place is inside something with walls, or all but touches one. */
  const walled = (x, y, z) => Math.max(top(x, z), ...round(x, z, 0.4)) - y > 2;

  // ---- what is looked at ----
  function subject(target) {
    const { at = target, size = 1 } = Array.isArray(target) || typeof target === "function" ? {} : target ?? {};
    if (!(typeof at === "function" || (Array.isArray(at) && at.length >= 3 && at.every(Number.isFinite)))) throw new TypeError("a target is [x, y, z], at(t, out), or { at, size }");
    if (!(size > 0 && size < Infinity)) throw new RangeError(`a target's size is a number of metres above 0, not ${size}`);
    const s = { size, still: typeof at !== "function", p: null, v: [0, 0, 0], speed: 0, bearing: 0, jumped: false };
    const read = [];
    let known = NaN;
    s.look = (t, dt) => {
      if (known === t) return s;
      const went = t - known;
      known = t;
      read[3] = undefined;
      const now = typeof at === "function" ? at(t, read) ?? read : at;
      if (!now.slice(0, 3).every(Number.isFinite) || now.length < 3) return s;    // nowhere to be seen: it is still where it was
      const was = s.p ?? now, steady = went > 0 && went < 1.5 * dt;
      const v = [0, 1, 2].map((k) => (steady ? (now[k] - was[k]) / dt : 0));
      s.jumped = Math.hypot(...v) > 6000;
      if (s.jumped) v.fill(0);
      s.v = v; s.speed = Math.hypot(...v);
      s.p = [now[0], now[1], now[2]];
      if (Number.isFinite(now[3])) s.bearing = now[3];
      else if (Math.hypot(v[0], v[2]) > 0.3) s.bearing = Math.atan2(v[2], v[0]);
      return s;
    };
    return s;
  }

  // ---- the rigs: each is { fov, step(t, dt, out) }, which fills out with [x, y, z, and what it looks at] and says whether that is a cut ----

  /** A place beside p, so far off and with a clear line to it: the lowest there is, and the first of eight ways round. */
  function beside(p, size, far, first = 0, up = 0.32) {
    for (const lift of [up, 0.8, 1.6, 3.2]) for (let i = 0; i < 8; i++) {
      const a = first + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 4, from = [p[0] + Math.cos(a) * far, 0, p[2] + Math.sin(a) * far];
      from[1] = Math.max(p[1] + lift * far, floor(from[0], from[2]) + 0.2);
      if (inSight(top, from, p, 1.2 * size)) return from;
    }
    return [p[0] + 0.1 * far, p[1] + 3 * far, p[2] + 0.1 * far];
  }
  const near = (s) => Math.max(10, 3.6 * s.size);

  const RIGS = {
    /** Just behind it and above, looking where it goes. */
    chase(s) {
      let way = null, up = 0, arm = 1;
      return { fov: 58, step(t, dt, out) {
        s.look(t, dt);
        const { p } = s, flat = Math.hypot(s.v[0], s.v[2]), climb = s.speed > 0.5 ? clamp(Math.atan2(s.v[1], flat), -STEEP + 0.2, STEEP - 0.2) : up;
        const first = way === null;
        if (first || s.jumped) { way = s.bearing; up = climb; arm = 1; }
        way += clamp(turnTo(way, s.bearing) * ease(dt, 0.4), -LOOK * dt, LOOK * dt);
        up += clamp((climb - up) * ease(dt, 1), -0.4 * LOOK * dt, 0.4 * LOOK * dt);   // slower, or every bump rocks the picture
        const d = direction(way, up), back = d.map((v) => -(4 + 3 * s.size) * v);
        back[1] += 0.6 + 0.9 * s.size;
        let free = 1;                                      // of the way back, how much is clear of walls
        for (let k = 0.1; k <= 1; k += 0.1) if (walled(p[0] + k * back[0], p[1] + k * back[1], p[2] + k * back[2])) { free = k - 0.1; break; }
        arm = Math.min(free, arm + (free - arm) * ease(dt, 0.6));
        for (let k = 0; k < 3; k++) { out[k] = p[k] + arm * back[k]; out[k + 3] = p[k] + 28 * d[k]; }
        return !first && s.jumped;
      } };
    },

    /** On its nose, a little below. A drag looks round. */
    drone(s) {
      let way = null;
      return { fov: 68, looks: true, step(t, dt, out) {
        s.look(t, dt);
        const first = way === null;
        if (first || s.jumped) way = s.bearing;
        way += clamp(turnTo(way, s.bearing) * ease(dt, 0.25), -LOOK * dt, LOOK * dt);
        turnHead(dt);
        const d = direction(way + head.turn, clamp(head.up - 0.13, -STEEP, STEEP));
        out[0] = s.p[0] + 1.25 * s.size * Math.cos(way); out[1] = s.p[1] - 0.22 * s.size; out[2] = s.p[2] + 1.25 * s.size * Math.sin(way);
        for (let k = 0; k < 3; k++) out[k + 3] = out[k] + 46 * d[k];
        return !first && s.jumped;
      } };
    },

    /** On foot, at eye height, from where the camera is or from a given place. */
    walk(s) {
      let x, z, y, way, vx = 0, vz = 0;
      return { fov: 70, looks: true, clear: 0.6, step(t, dt, out) {
        if (y === undefined) {
          const from = s ? s.look(t, dt).p : now;
          x = from[0]; z = from[2]; y = stand(x, z);
          way = Math.atan2(now[5] - now[2], now[3] - now[0]);
        }
        turnHead(dt);
        const a = way + head.turn, [ahead, side] = steps(), long = Math.hypot(ahead, side) || 1, speed = (fast ? 7 : 3) / long, k = ease(dt, 0.12);
        vx += ((ahead * Math.cos(a) - side * Math.sin(a)) * speed - vx) * k;
        vz += ((ahead * Math.sin(a) + side * Math.cos(a)) * speed - vz) * k;
        // up what is no steeper than 54 degrees, and no nearer to a wall than a shoulder
        const steepest = (X, Z) => Math.max(...round(X, Z, 0.65)) - top(X, Z), here = Math.max(1, steepest(x, z));
        const may = (X, Z) => stand(X, Z) - stand(x, z) <= Math.max(0.02, 1.4 * Math.hypot(X - x, Z - z)) && steepest(X, Z) <= here;
        if (may(x + vx * dt, z + vz * dt)) { x += vx * dt; z += vz * dt; }
        else if (may(x + vx * dt, z)) { x += vx * dt; vz = 0; }
        else if (may(x, z + vz * dt)) { z += vz * dt; vx = 0; }
        else vx = vz = 0;
        y += (stand(x, z) - y) * ease(dt, 0.12);
        y = Math.max(y, stand(x, z) - 0.5);
        const d = direction(a, head.up);
        out[0] = x; out[1] = y; out[2] = z;
        for (let i = 0; i < 3; i++) out[i + 3] = out[i] + 10 * d[i];
        return false;
      } };
    },

    /** From the side and a little above, going along with it, from a place that sees it. */
    side(s, { up, first } = {}) {
      let from = null, hidden = 0;
      return { fov: 44, step(t, dt, out) {
        s.look(t, dt);
        const { p, size } = s, aim = [p[0], p[1] + 0.4 * size, p[2]];
        if (from) hidden = inSight(top, p.map((v, k) => v + from[k]), aim, 1.2 * size) ? 0 : hidden + dt;
        const cut = !from || s.jumped || (hidden > 1 && t > quiet);
        const started = from;
        if (cut) { from = beside(aim, size, near(s), first ?? s.bearing + Math.PI / 2, up).map((v, k) => v - p[k]); hidden = 0; }
        else if (walled(p[0] + from[0], p[1] + from[1], p[2] + from[2])) from = [0, 1, 2].map((k) => out[k] - p[k]);   // it waits at a wall, and then finds another place
        for (let k = 0; k < 3; k++) { out[k] = p[k] + from[k]; out[k + 3] = aim[k]; }
        return cut && Boolean(started);
      } };
    },

    /** For whoever asked for less motion: it stands still while what it films goes by, and cuts to another place when that is gone. */
    stand(s) {
      let from = null, aim, lost = 0;
      return { fov: 44, step(t, dt, out) {
        s.look(t, dt);
        if (from) {
          const way = (p) => p.map((v, k) => v - from[k]), a = way(aim), b = way(s.p), off = Math.acos(Math.min(1, a.reduce((sum, v, k) => sum + v * b[k], 0) / Math.hypot(...a) / Math.hypot(...b)));
          lost = off > 0.42 || Math.hypot(...b) > 3 * Math.hypot(...a) || !inSight(top, from, s.p, 1.2 * s.size) ? lost + dt : 0;
        }
        const started = from, cut = !from || s.jumped || (lost > 0.3 && t > quiet + 2);
        if (cut) {
          // off to the side of where it will be in 2 seconds, and far enough that it takes a while to go by
          aim = s.p.map((v, k) => v + 2 * s.v[k]);
          aim[1] = Math.max(aim[1], top(aim[0], aim[2]));
          from = beside(aim, s.size, Math.max(near(s), Math.min(900, 6 * s.speed)), s.bearing + Math.PI / 2);
          lost = 0;
        }
        for (let k = 0; k < 3; k++) { out[k] = from[k]; out[k + 3] = aim[k]; }
        return cut && Boolean(started);
      } };
    },

    /** All of them together from further off, going round them slowly. */
    wide(all, { turning }) {
      let middle = null, far, a, from;
      return { fov: 44, step(t, dt, out) {
        if (!middle) {
          const at = all.map((s) => s.p);
          middle = [0, 1, 2].map((k) => at.reduce((sum, p) => sum + p[k], 0) / at.length);
          far = 2.4 * Math.max(...at.map((p, i) => Math.hypot(...p.map((v, k) => v - middle[k])) + 2 * all[i].size)) + 10;
          from = beside(middle, all[0].size, far, choice.range(-Math.PI, Math.PI), 0.4);
          a = Math.atan2(from[2] - middle[2], from[0] - middle[0]);
        }
        const to = a + turning * dt;
        if (walled(middle[0] + far * Math.cos(to), from[1], middle[2] + far * Math.sin(to))) turning = -turning; else a = to;
        out[0] = middle[0] + far * Math.cos(a); out[1] = from[1]; out[2] = middle[2] + far * Math.sin(a);
        for (let k = 0; k < 3; k++) out[k + 3] = middle[k];
        return false;
      } };
    },

    /** Chooses who to film and from where, for 6 to 11 seconds at a time, those that move first. */
    director(cast) {
      let all, shot = null, until = 0, was = "";
      function choose(t) {
        const moving = all.filter((s) => s.speed > 3), who = moving.length && choice.next() < 0.75 ? moving : all;
        for (let tries = 0; ; tries++) {
          const i = Math.floor(choice.next() * who.length), s = who[i], lots = choice.next();
          const kind = who === moving ? (less.matches ? "stand" : lots < 0.5 ? "side" : "chase") : lots < 0.35 ? "wide" : lots < 0.7 ? "side" : "low";
          const name = `${kind} ${cast.indexOf(s)}`, turning = less.matches ? 0 : (choice.next() < 0.5 ? -1 : 1) * 0.025;
          if (name === was && tries < 4) continue;
          was = name;
          until = t + choice.range(6, 11);
          return kind === "wide" ? RIGS.wide(all, { turning }) : kind === "low" ? RIGS.side(s, { up: 0.02, first: choice.range(-3, 3) }) : RIGS[kind](s, { first: who === moving ? undefined : choice.range(-3, 3) });
        }
      }
      return {
        get fov() { return shot?.fov ?? 44; },
        step(t, dt, out) {
          all = cast.filter((s) => s.look(t, dt).p);
          const over = !shot || (t >= until && t > quiet), first = !shot;
          if (over) shot = choose(t);
          return shot.step(t, dt, out) || (over && !first);
        },
      };
    },
  };
  /** How high the eyes of somebody at a place are: standing on the ground, or swimming. */
  const stand = (x, z) => Math.max(ground.height(x, z) + EYE, water ? water.surface(x, z) + 0.75 : -Infinity);

  // ---- hands: what is held and dragged where the stage's own controls are off ----
  const held = new Set(), fingers = new Map(), head = { turn: 0, up: 0, toTurn: 0, toUp: 0 }, undo = [];
  let fast = false;
  const on = (where, what, does) => { where?.addEventListener?.(what, does); undo.push(() => where?.removeEventListener?.(what, does)); };
  const page = typeof window === "undefined" ? null : window;
  const looks = () => running && shown && !free && rig?.looks;
  on(page, "keydown", (e) => {
    fast = e.shiftKey;
    if (e.metaKey || e.key === "Meta") held.clear();
    if (!running || !KEYS.test(e.code) || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target.closest?.("input, select, textarea, [contenteditable], [role=dialog]")) return;
    if (name === "director") byHand();
    if (!looks()) return;
    if (e.code === "KeyC") head.toTurn = head.toUp = 0; else held.add(e.code);
    e.preventDefault();
  });
  on(page, "keyup", (e) => { fast = e.shiftKey; held.delete(e.code); });
  on(page, "blur", () => { held.clear(); fingers.clear(); });
  on(canvas, "pointerdown", (e) => { if (looks()) { fingers.set(e.pointerId, [e.clientX, e.clientY]); canvas.setPointerCapture?.(e.pointerId); } });
  on(canvas, "pointermove", (e) => {
    const was = fingers.get(e.pointerId);
    if (!was || !looks()) return;
    const turn = camera.fov * Math.PI / 180 / Math.max(1, canvas.clientHeight) / fingers.size;    // so that what is under the finger stays there
    head.toTurn -= (e.clientX - was[0]) * turn;
    head.toUp = clamp(head.toUp + (e.clientY - was[1]) * turn, -STEEP, STEEP);
    fingers.set(e.pointerId, [e.clientX, e.clientY]);
  });
  for (const what of ["pointerup", "pointercancel"]) on(canvas, what, (e) => fingers.delete(e.pointerId));
  for (const what of ["start", "end"]) on(controls, what, () => { if (name === "director") byHand(); });
  /** Ahead and to the right, from -1 to 1. Two fingers held on the picture walk ahead. */
  const steps = () => {
    const is = (code) => Number(held.has(code));
    return [clamp(is("KeyW") + is("ArrowUp") - is("KeyS") - is("ArrowDown") + Number(fingers.size > 1), -1, 1), is("KeyD") - is("KeyA")];
  };
  function turnHead(dt) {
    const is = (code) => Number(held.has(code));
    head.toTurn += (is("ArrowRight") - is("ArrowLeft")) * LOOK * dt / power;
    head.toUp = clamp(head.toUp + (is("KeyE") - is("KeyQ")) * 0.7 * dt / power, -STEEP, STEEP);
    const k = less.matches ? 1 : ease(dt, 0.06);
    head.turn += (head.toTurn - head.turn) * k;
    head.up += (head.toUp - head.up) * k;
  }
  /** Somebody took hold of the director's camera: it is theirs until they have let it be for 8 seconds. */
  function byHand() {
    handUntil = clock + 8;
    if (!free) { free = true; carried = null; }
  }

  // ---- state ----
  const now = [0, 0, 0, 0, 0, 0], before = [], after = [], shaken = [0, 0, 0];     // where the camera is and what it looks at, unshaken
  const place = () => [camera.position, controls.target].forEach((v, i) => { now[i * 3] = v.x; now[i * 3 + 1] = v.y; now[i * 3 + 2] = v.z; });
  let name = "orbit", wanted = null, asked = null, rig = null, free = true, carried = null, calm = less.matches;
  let power = 1, times = 1, worn = null;                   // how much nearer binoculars bring it, how much they are to, and a headset
  let running = false, shown = true, seen = false, cutting = false, quiet = -Infinity, clock = 0, handUntil = -Infinity, drawnAt = NaN, start = null, fov = camera.fov, found = null;
  place();

  const KEPT = ["enabled", "enableDamping", "dampingFactor", "rotateSpeed", "panSpeed", "zoomSpeed", "minDistance", "maxDistance"];
  function take() {
    found = { fov: camera.fov, controls: Object.fromEntries(KEPT.map((k) => [k, controls[k]])) };
    fov = found.fov; power = 1;
    Object.assign(controls, { rotateSpeed: 0.7, panSpeed: 0.92, zoomSpeed: 0.9, minDistance: 0.3, maxDistance: 6000 });
    running = true;
    drawnAt = NaN;
    place();
    if (rig || carried) wanted ??= asked;                             // what it was filming has gone on without it
  }
  function give() {
    unshake();
    running = false;
    held.clear(); fingers.clear();
    Object.assign(controls, found.controls);
    camera.fov = found.fov;
    camera.updateProjectionMatrix();
  }
  function unshake() {
    if (!shaken[0] && !shaken[1] && !shaken[2]) return;
    for (const v of [camera.position, controls.target]) v.set(v.x - shaken[0], v.y - shaken[1], v.z - shaken[2]);
    shaken.fill(0);
  }
  take();

  /** Begin what was asked for. The picture changes with the next draw. */
  function begin(t, dt) {
    asked = wanted; wanted = null;
    ({ name } = asked);
    calm = less.matches;
    rig = carried = start = null; handUntil = -Infinity;
    Object.assign(head, { turn: 0, up: 0, toTurn: 0, toUp: 0 });
    const [s] = asked.all, goes = s && !s.still && name !== "director";
    free = name === "orbit" || (name === "follow" && !(calm && goes));
    if (free && s) {
      const { p, size } = s, d = [now[0] - now[3], now[1] - now[4], now[2] - now[5]], long = Math.hypot(...d) || 1, far = clamp(long, 3 * size, 12 * size + 20) / long;
      start = [...(name === "follow" ? beside(p, size, near(s), s.bearing + Math.PI) : p.map((v, k) => v + far * d[k])), ...p];
      if (name === "follow") carried = { s, before: p, after: p, drawn: p };
    }
    if (free && !start && camera.fov === fov && steady() * times <= 1) return;      // it goes on from where it is
    if (!free) {
      rig = calm && goes && name !== "walk" ? RIGS.stand(s) : RIGS[name](name === "director" ? asked.all : s);
      rig.step(t, dt, after);
      before.splice(0, 6, ...after);
    }
    cutting = true; quiet = t + REST;
  }

  /** Put the camera where now says, no lower than it may be, and shake it. */
  function put(clear = CLEAR) {
    camera.position.set(now[0], now[1], now[2]);
    controls.target.set(now[3], now[4], now[5]);
    if (shake && !less.matches && !worn) {
      shake(shaken);
      const long = Math.hypot(...shaken), most = 0.25;
      if (long > most) for (let k = 0; k < 3; k++) shaken[k] *= most / long;
      shaken[1] = Math.max(shaken[1], floor(now[0] + shaken[0], now[2] + shaken[2], clear - 0.1) - now[1]);
      for (const v of [camera.position, controls.target]) v.set(v.x + shaken[0], v.y + shaken[1], v.z + shaken[2]);
    }
    camera.lookAt(controls.target);
    camera.updateMatrixWorld();
  }

  /** How wide the camera sees, up and down. A tall window sees more that way, or what is filmed would not fit across it. */
  function zoom(to) {
    controls.rotateSpeed = 0.7 / power;
    if (!free) to = Math.min(95, 2 * Math.atan(Math.tan(to * Math.PI / 360) * Math.max(1, 0.8 / camera.aspect)) * 180 / Math.PI);
    if (power > 1) to = 2 * Math.atan(Math.tan(to * Math.PI / 360) / power) * 180 / Math.PI;
    if (camera.fov === to) return;
    camera.fov = to;
    camera.updateProjectionMatrix();
  }

  /**
   * Whether the camera is steady enough for binoculars: a person points it, and it goes along with nothing. Beside something
   * that moves, what is behind that would sweep by so fast that it flashes.
   */
  const steady = () => (free && !(carried && !carried.s.still)) || name === "walk";

  // ---- a headset ----
  /**
   * A step of whoever wears one. The place is where the middle of their floor is, and way what is added to a bearing there
   * to have it in the world. The horizon stays level, and what they do not do themselves is slow to start and to stop.
   */
  function ride(t, dt) {
    const { at, v, says: { head, move, turn, up } } = worn, calmly = less.matches, c = () => [Math.cos(at[3]), Math.sin(at[3])];
    const above = () => { const [a, b] = c(); return [at[0] + head[0] * a - head[2] * b, at[2] + head[0] * b + head[2] * a]; };
    worn.before = [...at];
    const [x, z] = above(), speed = clamp(0.5 * (at[1] + head[1] - top(x, z)), 3, 25) * (calmly ? 0.4 : 1), [a, b] = c(), k = ease(dt, 0.35);
    [(move[0] * a - move[1] * b) * speed, up * speed, (move[0] * b + move[1] * a) * speed].forEach((to, i) => { v[i] += (to - v[i]) * k; });
    // round the head, not the middle of the floor. With reduced motion it is by twelfths of a circle, a second apart
    worn.spin += ((calmly ? 0 : 0.6 * turn) - worn.spin) * ease(dt, 0.25);
    const step = calmly && Math.abs(turn) > 0.5 && t >= worn.turnAt ? Math.sign(turn) * Math.PI / 6 : 0;
    at[3] += worn.spin * dt + step;
    const [x1, z1] = above();
    at[0] += x - x1; at[2] += z - z1;
    if (step) { worn.turnAt = t + 1; worn.before = [...at]; }
    if (walled(x + v[0] * dt, at[1] + head[1], z + v[2] * dt) && !walled(x, at[1] + head[1], z)) v[0] = v[2] = 0;
    v[1] = Math.max(v[1], -0.3 - 1.5 * Math.max(0, at[1] - worn.low));    // it comes down softly
    at[0] += v[0] * dt; at[1] = Math.min(at[1] + v[1] * dt, 1500); at[2] += v[2] * dt;
    // up at once with what is under them, and down again slowly, or every wave would rock them
    const [hx, hz] = above(), low = Math.max(floor(hx, hz) - head[1], top(hx, hz));
    worn.low = Math.max(low, worn.low - 0.3 * dt);
    if (at[1] < worn.low) { at[1] = worn.low; v[1] = Math.max(v[1], 0); }
  }
  function drawWorn(passed, blend) {
    const says = worn.gear.read(passed);
    if (!worn) return;                                     // they have just taken it off
    if (!says) return;                                     // nobody knows yet where the head is
    if (!worn.at) {                                        // it begins with the eyes where the camera was, and looking the same way
      const { head } = says, way = Math.atan2(now[5] - now[2], now[3] - now[0]) - head[3], a = Math.cos(way), b = Math.sin(way);
      worn.at = [now[0] - head[0] * a + head[2] * b, now[1] - head[1], now[2] - head[0] * b - head[2] * a, way];
      worn.before = [...worn.at];
    }
    worn.says = says;
    const at = worn.at.map((to, i) => worn.before[i] + blend * (to - worn.before[i])), { head } = worn.says, a = Math.cos(at[3]), b = Math.sin(at[3]);
    worn.gear.place(...at);
    const d = direction(head[3] + at[3], head[4]);
    now[0] = at[0] + head[0] * a - head[2] * b; now[1] = at[1] + head[1]; now[2] = at[2] + head[0] * b + head[2] * a;
    for (let i = 0; i < 3; i++) now[i + 3] = now[i] + 10 * d[i];
    put();                                                 // three.js puts it where the eyes are; the parts are drawn from here
  }

  let sawAt = NaN, saw = null;
  return {
    phase: "view",
    /** Which camera it is, and one of NAMES. */
    get name() { return wanted?.name ?? name; },

    /** Look another way. With no target, orbit and walk begin where the camera is. */
    mode(which, target) {
      if (!NAMES.includes(which)) throw new Error(`there is no camera called ${which}; there are ${NAMES.join(", ")}`);
      const list = which === "director" ? target : target === undefined ? [] : [target];
      if (which === "director" && !(Array.isArray(list) && list.length)) throw new TypeError("the director needs a list of what to film");
      if (!list.length && !["orbit", "walk"].includes(which)) throw new TypeError(`the camera ${which} needs a target`);
      wanted = { name: which, targets: target, all: list.map(subject), watched: wanted?.watched };
    },

    /** Bring what is looked at so many times nearer, as binoculars do; 1 puts them down. Only orbit, walk, and follow with a target that stays put heed it. */
    magnify(to) {
      if (!(to >= 1 && to <= 20)) throw new RangeError(`binoculars bring things 1 to 20 times nearer, not ${to}`);
      times = to;
    },
    /** How many times nearer it is now. */
    get power() { return power; },

    /**
     * Hand the view to somebody with a headset, and with null take it back to where it was. gear, which engine/xr.mjs makes,
     * has read(seconds), which gives { head: [x, y, z, bearing, up], move: [x, z], turn, up }, the head in metres and radians
     * from the middle of the floor and the rest from -1 to 1, or null before that is known, and place(x, y, z, way), where in the world that middle is.
     */
    wear(gear) {
      if (Boolean(gear) === Boolean(worn)) return;
      if (gear) {
        unshake();
        worn = { gear, says: null, at: null, before: null, v: [0, 0, 0], spin: 0, turnAt: -Infinity, low: -1e9, kept: [...now] };
        held.clear(); fingers.clear();
        return;
      }
      now.splice(0, 6, ...worn.kept);
      worn = null;
      if (!running) return;
      camera.fov = found.fov; power = 1; cutting = true;   // three.js left the headset's
      camera.updateProjectionMatrix();
      if (rig || carried) wanted ??= asked;
      put(0);
    },

    /**
     * What is in the middle of the view: { range, bearing, crosswind } in metres, radians and m/s, or null for sky.
     * The crosswind is the wind at time t halfway along the line, across it, and is above 0 when it blows to the right.
     */
    sight(t) {
      const key = `${t} ${now.join()} ${ground.version}`;
      if (key === sawAt) return saw && { ...saw };
      sawAt = key;
      const d = [now[3] - now[0], now[4] - now[1], now[5] - now[2]], long = Math.hypot(...d) || 1, dir = d.map((v) => v / long), flat = Math.hypot(dir[0], dir[2]);
      const range = meets(top, now, dir);
      if (range === null) return saw = null;
      const [fx, fz] = flat > 1e-9 ? [dir[0] / flat, dir[2] / flat] : [0, -1];
      const w = wind?.(now[0] + dir[0] * range / 2, now[1] + dir[1] * range / 2, now[2] + dir[2] * range / 2, t, []) ?? [0, 0, 0];
      saw = { range, bearing: Math.atan2(fz, fx), crosswind: w[2] * fx - w[0] * fz };
      return { ...saw };
    },

    step(t, dt) {
      clock = t;
      if (worn) return worn.at && ride(t, dt);
      t += dt;                                             // what a step works out is for its end
      if (asked && less.matches !== calm) wanted ??= asked;
      if (free && name === "director") {
        for (const s of asked.all) s.look(t, dt);
        if (clock > handUntil) wanted ??= asked;
      }
      if (wanted) {                                        // it is watched for a step first, to know which way it goes
        const { all, watched } = wanted;
        for (const s of all) s.look(t, dt);
        if (watched && t >= quiet && (!all.length || all.some((s) => s.p))) return begin(t, dt);
        wanted.watched = true;
      }
      if (free) {
        if (!carried) return;
        const { p, jumped } = carried.s.look(t, dt);
        carried.before = jumped ? p : carried.after;
        carried.after = p;
        if (jumped) carried.drawn = null;
        return;
      }
      before.splice(0, 6, ...after);
      if (rig.step(t, dt, after)) { before.splice(0, 6, ...after); cutting = true; quiet = t + REST; }
    },

    draw({ t, blend }) {
      unshake();
      if (worn) {
        controls.enabled = false;
        drawWorn(t > drawnAt ? Math.min(t - drawnAt, 0.1) : 1 / 60, blend);
        drawnAt = t;
        return;
      }
      const nearer = steady() ? times : 1;
      if (nearer !== power && !cutting && t >= quiet) { cutting = true; quiet = t + REST; }
      if (cutting) {
        if (seen) stage.cut?.(CUT);
        power = nearer;
        if (free) zoom(fov);
        if (free && start) { camera.position.set(start[0], start[1], start[2]); controls.target.set(start[3], start[4], start[5]); start = null; place(); }
        cutting = false;
      }
      seen = true;
      controls.enabled = shown && (free || name === "director");
      const passed = t > drawnAt ? Math.min(t - drawnAt, 0.1) : 1 / 60;    // a world that stands still can still be looked round
      drawnAt = t;
      if (free) {
        const was = [...now];
        controls.enableDamping = !less.matches;
        controls.dampingFactor = 1 - (1 - WEIGHT) ** (passed * 60);
        if (carried) {
          const at = carried.after.map((v, k) => carried.before[k] + blend * (v - carried.before[k])), by = at.map((v, k) => v - (carried.drawn ?? at)[k]);
          carried.drawn = at;
          for (const v of [camera.position, controls.target]) v.set(v.x + by[0], v.y + by[1], v.z + by[2]);
        }
        controls.update();
        place();
        // a slope lifts the camera, and a wall stops it: to be thrown on to a roof is no way to travel
        const went = Math.hypot(now[0] - was[0], now[2] - was[2]);
        if (walled(now[0], now[1], now[2]) && !walled(was[0], was[1], was[2]) && floor(now[0], now[2]) - floor(was[0], was[2]) + 2 > 2.5 * (went + 0.4)) now.splice(0, carried ? 3 : 6, ...was.slice(0, carried ? 3 : 6));
        now[1] = Math.max(now[1], floor(now[0], now[2]));
        now[4] = Math.max(now[4], ground.height(now[3], now[5]) - 0.15);
        put();
        return;
      }
      for (let k = 0; k < 6; k++) now[k] = before[k] + blend * (after[k] - before[k]);
      zoom(rig.fov);
      // near the ground it is lifted a little before it must be, so that it glides over instead of bumping
      const clear = rig.clear ?? CLEAR, low = floor(now[0], now[2], clear), w = rig.clear ? 0.1 : 1, h = now[1] - low;
      if (h < w) now[1] = low + (h <= -w ? 0 : (h + w) ** 2 / (4 * w));
      put(clear);
    },

    setOn(is) { if (is) take(); else give(); },
    setDrawn(is) { shown = is; if (!is && running) controls.enabled = false; },
    dispose() { if (running) give(); for (const f of undo) f(); },
  };
}
