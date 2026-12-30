// Looking round from inside, with a headset. Hands, or the sticks of its controllers, carry whoever wears it about the
// world; engine/view.mjs moves them, slowly and with a level horizon. No page may ask for a headset without a click or a key.

const DEAD = 0.03, FULL = 0.2;   // metres a hand moves from where it began before it steers, and until it steers all it can
const PINCH = 0.025, OPEN = 0.04;   // metres from thumb to index finger
const TOUCH = 0.035, HOLD = 0.5;    // metres between the index fingertips, and seconds, to leave
const share = (v, dead, full) => (Math.abs(v) <= dead ? 0 : Math.min(1, (Math.abs(v) - dead) / (full - dead)) * Math.sign(v));
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/**
 * What two hands say, from where their joints are. One that pinches is a stick that is held: how far it has moved since is
 * where to go. The left one goes ahead, back and sideways; the right one turns, rises and sinks, and goes ahead. With no
 * pinch, both held up before you are a pair of wings: push them ahead, lift them, bank them to go sideways, put one ahead
 * of the other to turn. Index fingertips that touch steer nothing, and after half a second mean to leave.
 */
export function makeHands() {
  const held = { left: null, right: null };
  let wings = null, raised = 0, touched = 0;
  /** hands: { left, right }, each { thumb, index, wrist } or missing; head: [x, y, z, bearing]. */
  return function read(hands, head, seconds) {
    const out = { move: [0, 0], turn: 0, up: 0, leave: false }, { left, right } = hands;
    const from = (a, b, way) => { const x = a[0] - b[0], z = a[2] - b[2]; return [x * Math.cos(way) + z * Math.sin(way), a[1] - b[1], z * Math.cos(way) - x * Math.sin(way)]; };   // ahead, up, to the right
    const go = (ahead, side, way) => { out.move[0] += ahead * Math.cos(way) - side * Math.sin(way); out.move[1] += ahead * Math.sin(way) + side * Math.cos(way); };
    if (left && right && apart(left.index, right.index) < TOUCH) {
      held.left = held.right = wings = null; raised = 0;
      touched += seconds;
      out.leave = touched >= HOLD;
      return out;
    }
    touched = 0;
    for (const side of ["left", "right"]) {
      const h = hands[side], gap = h ? apart(h.thumb, h.index) : Infinity;
      if (gap > OPEN) held[side] = null;
      else if (!held[side] && gap < PINCH) held[side] = { at: h.wrist, way: head[3] };
      if (!held[side]) continue;
      const [ahead, up, across] = from(h.wrist, held[side].at, held[side].way).map((v) => share(v, DEAD, FULL));
      go(ahead, side === "left" ? across : 0, held[side].way);
      if (side === "right") { out.turn += across; out.up += up; }
    }
    const before = (h) => { const [ahead, up] = from(h.wrist, head, head[3]); return ahead > 0.15 && up > -0.5; };
    if (held.left || held.right || !left || !right || !before(left) || !before(right)) { wings = null; raised = 0; }
    else {
      raised += seconds;
      const middle = left.wrist.map((v, i) => (v + right.wrist[i]) / 2);
      if (!wings && raised >= 0.4) wings = { at: middle, way: head[3] };    // not whenever hands go by
      if (wings) {
        const [ahead, up] = from(middle, wings.at, wings.way), [first, higher, wide] = from(left.wrist, right.wrist, wings.way), span = Math.max(0.15, Math.abs(wide));
        go(share(ahead, 0.045, FULL), share(Math.atan2(higher, span), 0.12, 0.5), wings.way);
        out.up += share(up, 0.045, FULL);
        out.turn += share(Math.atan2(first, span), 0.12, 0.5);
      }
    }
    const long = Math.hypot(...out.move);
    if (long > 1) out.move = out.move.map((v) => v / long);
    out.turn = Math.min(1, Math.max(-1, out.turn)); out.up = Math.min(1, Math.max(-1, out.up));
    return out;
  };
}

/**
 * cameras are engine/view.mjs's. aside names parts of world that are too much for a headset: they are not drawn while it is
 * worn, and come back after, but for one that was not drawn before. changed(on) is called when it is put on and taken off.
 */
export function makeVr(stage, cameras, { world, aside = [], changed } = {}) {
  const { renderer } = stage, { xr } = renderer;
  let session = null, entering = false, base = null, eyes = 0, hands = null, put = [], effects = {}, says = null;

  const place = (p) => [p.x, p.y, p.z];
  function read(seconds) {
    const frame = xr.getFrame(), pose = frame && base && frame.getViewerPose(base);
    if (!pose) return says &&= { ...says, move: [0, 0], turn: 0, up: 0 };   // not seen for a moment: stay
    const { position: p, orientation: q } = pose.transform;
    const x = -2 * (q.x * q.z + q.w * q.y), y = -2 * (q.y * q.z - q.w * q.x), z = -(1 - 2 * (q.x * q.x + q.y * q.y));   // where -z goes
    const head = [p.x, p.y + eyes, p.z, Math.hypot(x, z) > 0.05 ? Math.atan2(z, x) : says?.head[3] ?? -Math.PI / 2, Math.asin(Math.min(1, Math.max(-1, y)))];
    const seen = {}, stick = { move: [0, 0], turn: 0, up: 0 };
    for (const { hand, handedness, gamepad } of session.inputSources) {
      if (hand) {
        const [thumb, index, wrist] = ["thumb-tip", "index-finger-tip", "wrist"].map((joint) => { const j = hand.get(joint), at = j && frame.getJointPose(j, base); return at && place(at.transform.position).map((v, i) => v + (i === 1 ? eyes : 0)); });
        if (thumb && index && wrist) seen[handedness] = { thumb, index, wrist };
      } else if (gamepad?.axes.length >= 2) {
        const [across, down] = gamepad.axes.slice(-2).map((v) => share(v, 0.14, 1));
        if (handedness === "right") { stick.turn += across; stick.up -= down; }
        else { stick.move[0] += -down * Math.cos(head[3]) - across * Math.sin(head[3]); stick.move[1] += -down * Math.sin(head[3]) + across * Math.cos(head[3]); }
      }
    }
    const said = hands(seen, head, seconds), sum = (a, b) => Math.min(1, Math.max(-1, a + b));
    if (said.leave) leave();
    return says = { head, move: said.move.map((v, i) => sum(v, stick.move[i])), turn: sum(said.turn, stick.turn), up: sum(said.up, stick.up) };
  }
  /** Where in the world the middle of the floor is, by giving three.js a space whose zero is the world's. */
  function stand(x, y, z, way) {
    if (!base) return;
    const c = Math.cos(way), s = Math.sin(way);
    xr.setReferenceSpace(base.getOffsetReferenceSpace(new XRRigidTransform(
      { x: -(x * c + z * s), y: -y - eyes, z: -(z * c - x * s) }, { x: 0, y: Math.sin(way / 2), z: 0, w: Math.cos(way / 2) })));
  }

  function over() {
    if (!session) return;
    session = base = null;
    xr.enabled = false;
    cameras.wear(null);
    for (const name of put) world.setDrawn(name, true);
    for (const [name, was] of Object.entries(effects)) stage.setEffect(name, was);
    put = []; effects = {};
    changed?.(false);
  }

  /** Resolves when it is over. */
  async function leave() { await session?.end().catch(() => {}); }

  return {
    get on() { return Boolean(session); },

    /** Whether there is a headset to enter with. It asks nobody. */
    async supported() { return Boolean(await globalThis.navigator?.xr?.isSessionSupported("immersive-vr").catch(() => false)); },

    /** Put the wearer where the camera is. Call it from a click or a key, or the browser refuses; it may ask the person. */
    async enter() {
      if (session || entering) return;
      if (!globalThis.navigator?.xr) throw new Error("this browser has no way to a headset");
      entering = true;
      let mine;
      try {
        mine = await navigator.xr.requestSession("immersive-vr", { optionalFeatures: ["local-floor", "hand-tracking"] });
        let gone = false;
        mine.addEventListener("end", () => { gone = true; });
        const floor = await mine.requestReferenceSpace("local-floor").then(() => true, () => false);
        eyes = floor ? 0 : 1.6;                            // else zero is where the head was
        xr.enabled = true;
        xr.setReferenceSpaceType(floor ? "local-floor" : "local");
        xr.setFramebufferScaleFactor(0.8);
        await xr.setSession(mine);
        if (gone) throw new Error("the headset was taken off");
        xr.setFoveation(1);
        session = mine;
        session.addEventListener("end", over);
        base = xr.getReferenceSpace();
        hands = makeHands();
        says = null;
        effects = { softShadows: stage.setEffect("softShadows", false), sharp: stage.setEffect("sharp", false) };
        put = aside.filter((name) => world.isDrawn(name));
        for (const name of put) world.setDrawn(name, false);
        cameras.wear({ read, place: stand });
        changed?.(true);
      } catch (e) {
        if (!session) xr.enabled = false;
        await mine?.end().catch(() => {});
        throw e;
      } finally { entering = false; }
    },

    leave,
    dispose() { const was = session; over(); was?.end().catch(() => {}); },
  };
}
