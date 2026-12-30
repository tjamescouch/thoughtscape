// What owl/components/view.md says of the frame governor, on machines that are made up: what each part costs to draw.
import { describe, test } from "node:test";
import assert from "node:assert/strict";
import { makeGovernor } from "../governor.mjs";
import { createWorld } from "../world.mjs";

/** A world of parts that count their steps, and a machine on which each costs so many ms to draw. */
function machine(cost, { base = 6, names = Object.keys(cost), screen = 1000 / 60 } = {}) {
  const world = createWorld(), steps = {}, log = [];
  for (const name of Object.keys(cost)) {
    steps[name] = 0;
    world.add(name, { phase: "air", step() { steps[name]++; }, draw() {}, setOn() {}, setDrawn() {}, dispose() {} }, { visual: name !== "sand" });
  }
  const governor = makeGovernor(world, names);
  let clock = 0;
  return {
    world, governor, steps, log,
    run(seconds, extra = () => 0) {
      for (const end = clock + seconds * 1000; clock < end;) {
        const busy = Object.keys(cost).reduce((ms, name) => ms + (world.isOn(name) && world.isDrawn(name) ? cost[name] : 0), base) + extra(clock / 1000);
        const ms = Math.ceil(busy / screen - 1e-9) * screen, was = JSON.stringify(governor.stats().aside);
        clock += ms;
        world.advance(ms / 1000);
        governor.frame(ms);
        const now = JSON.stringify(governor.stats().aside);
        if (now !== was) log.push([clock / 1000, now]);
      }
      return governor.stats();
    },
  };
}

describe("the frame governor", () => {
  test("it sets aside the first named first, and only as many as it must", () => {
    const m = machine({ clouds: 20, grass: 15, sand: 30 }), { aside } = m.run(5);
    assert.deepEqual(aside, ["clouds", "grass", "sand"]);
    const light = machine({ clouds: 25, grass: 3 });
    assert.deepEqual(light.run(5).aside, ["clouds"]);
    assert.ok(light.log[0][0] < 1.6, `after ${light.log[0][0]} s`);
    assert.deepEqual(machine({ clouds: 4, grass: 4 }).run(60).aside, []);
  });

  test("it counts frames however long: a machine that shows two a second is helped too", () => {
    const m = machine({ clouds: 480, grass: 10 }), { aside, worst, over100 } = m.run(6);
    assert.deepEqual(aside, ["clouds"]);
    assert.ok(worst > 400 && over100 >= 4);
  });

  test("one long frame sets nothing aside", () => {
    let once = true;
    assert.deepEqual(machine({ clouds: 4 }).run(20, (t) => (t > 5 && once ? ((once = false), 2000) : 0)).aside, []);
  });

  test("what it set aside comes back by itself, the last first, and what turns out too much comes back ever more seldom", () => {
    const m = machine({ clouds: 4, grass: 4 });
    m.run(5, () => 60);
    assert.deepEqual(m.governor.stats().aside, ["clouds", "grass"]);
    m.run(20);
    assert.deepEqual(m.log.map(([, aside]) => aside), ['["clouds"]', '["clouds","grass"]', '["clouds"]', "[]"]);
    assert.ok(m.world.isDrawn("clouds") && m.world.isDrawn("grass"));
    const heavy = machine({ clouds: 40 });
    heavy.run(600);
    const back = heavy.log.filter(([, aside]) => aside === "[]").map(([t]) => t), gaps = back.slice(1).map((t, i) => t - back[i]);
    assert.ok(back.length >= 4 && back.length < 9, `it came back at ${back}`);
    for (let i = 1; i < gaps.length; i++) assert.ok(gaps[i] > 1.7 * gaps[i - 1], `it came back at ${back}`);
  });

  test("a switch the person turned off stays off, and what is off is not set aside", () => {
    const m = machine({ clouds: 40, grass: 40 });
    m.run(1.5);
    assert.deepEqual(m.governor.stats().aside, ["clouds"]);
    m.world.set("clouds", false); m.world.set("grass", false);
    m.run(30);
    assert.deepEqual(m.governor.stats().aside, []);
    assert.ok(!m.world.isOn("clouds") && !m.world.isOn("grass"));
    m.world.set("clouds", true);
    assert.ok(m.world.isDrawn("clouds"), "and is there when it is turned on");
  });

  test("a part that decides something keeps stepping while it is set aside, and a visual one stops", () => {
    const m = machine({ clouds: 40, sand: 40 });
    m.run(4);
    const was = { ...m.steps }, t = m.world.t;
    assert.deepEqual(m.governor.stats().aside, ["clouds", "sand"]);
    m.run(2);
    assert.equal(m.steps.sand - was.sand, Math.round((m.world.t - t) * 60));
    assert.equal(m.steps.clouds, was.clouds);
  });

  test("it keeps 30 seconds of frame times, and says what they were", () => {
    const m = machine({ clouds: 4 });
    m.run(100);
    const { frames, median, times, over50 } = m.governor.stats();
    assert.ok(Math.abs(frames - 1800) <= 1 && times.length === frames && Math.abs(median - 1000 / 60) < 1e-9 && over50 === 0);
    m.governor.frame(0); m.governor.frame(NaN);
    assert.equal(m.governor.stats().frames, frames);
    assert.throws(() => makeGovernor(m.world, ["fog"]), /no part called fog/);
  });
});
