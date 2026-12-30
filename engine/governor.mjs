// Keeps a world smooth on a slow machine: sets drawing aside, a part at a time, and brings it back when there is room.
// It only ever hides, so a part that decides something goes on stepping and no outcome depends on how fast frames come.

const KEEP = 30000;              // ms of frame times kept
const SLOW = 1000 / 38;          // ms: a frame that takes longer is a slow one, as in hair trigger
const ROOM = 1000 / 48;          // ms: a frame that takes less leaves room
const WATCH = 1000;              // ms that are looked at before something is set aside, and 4 frames at least
const FIRST = 6000, LONGEST = 300000;   // ms of room before something is tried again; twice as long each time that trying it did not work

/** names lists the parts that may be set aside, the first to go first. Call frame with every frame's milliseconds. */
export function makeGovernor(world, names) {
  for (const name of names) world.isDrawn(name);           // which throws if there is no such part
  const times = [], aside = [];                            // aside: names, in the order they went
  const waits = new Map(names.map((name) => [name, FIRST]));
  let kept = 0, lately = [], room = 0, tried = null, since = 0;

  return {
    frame(ms) {
      if (!(ms > 0 && ms < Infinity)) return;              // the first frame, which came after nothing
      times.push(ms); kept += ms;
      while (kept - times[0] >= KEEP) kept -= times.shift();
      lately.push(ms); since += ms;
      let sum = lately.reduce((a, b) => a + b, 0);
      while (lately.length > 4 && sum - lately[0] >= WATCH) sum -= lately.shift();
      // one long frame is a hitch; half of them is a slow machine
      const slow = sum >= WATCH && lately.length >= 4 && lately.filter((v) => v > SLOW).length > lately.length / 2;
      if (slow) {
        room = 0;
        const next = names.find((name) => world.isOn(name) && world.isDrawn(name));
        if (!next) return;
        // brought back, and slow again before long: that was too soon
        if (tried && since < 2 * FIRST) waits.set(tried, Math.min(LONGEST, 2 * waits.get(tried)));
        world.setDrawn(next, false);
        aside.splice(0, Infinity, ...aside.filter((name) => name !== next), next);
        lately = []; tried = null;
        return;
      }
      if (!aside.length) return;
      // a frame now and then that is no quicker is no sign of trouble
      room = ms <= ROOM ? room + ms : Math.max(0, room - 4 * ms);
      const last = aside.at(-1);
      if (room < waits.get(last)) return;
      world.setDrawn(aside.pop(), true);
      tried = last; since = 0; room = 0; lately = [];
    },

    /** Of the last 30 s: frames, their median, 95th of 100 and worst in ms, how many took over 50 and 100 ms, each one's time, and what is set aside. */
    stats() {
      const sorted = [...times].sort((a, b) => a - b), at = (part) => sorted[Math.min(sorted.length - 1, Math.floor(part * sorted.length))] ?? 0;
      return { frames: times.length, median: at(0.5), p95: at(0.95), worst: sorted.at(-1) ?? 0, over50: sorted.filter((v) => v > 50).length, over100: sorted.filter((v) => v > 100).length, times: [...times], aside: [...aside] };
    },
  };
}
