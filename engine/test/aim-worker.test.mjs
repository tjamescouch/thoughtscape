import test, { after, before } from "node:test";
import assert from "node:assert/strict";
import { aimShell } from "../flight.mjs";
import { makeBreeze, makeHills } from "../../examples/hills.mjs";
import { noChrome, openBrowser } from "./browser.mjs";

let browser, page;
before(async () => { if (!noChrome) { browser = await openBrowser(); page = await browser.open(); } });
after(() => browser?.close());

const options = { seed: 5, craters: [{ x: 120, z: 40, radius: 20, depth: 7 }] }, air = { w0: 11, wz0: -6 };
const land = makeHills(options), shot = { start: [-200, land.height(-200, -60) + 3, -60], t: 12, target: [120, land.height(120, 40), 40] };
const job = { ...shot, ground: { module: "/examples/hills.mjs", make: "makeHills", options }, wind: { module: "examples/hills.mjs", make: "makeBreeze", options: air } };
const close = (a, b) => { for (const k of ["elevation", "bearing", "speed"]) assert.ok(Math.abs(a[k] - b[k]) < 1e-6, `${k}: ${a[k]} and ${b[k]}`); assert.ok(a.miss < 0.01); };

test("the worker aims as aimShell does, from recipes, and with no wind when told the wind is off", { skip: noChrome }, async () => {
  const [on, off] = await page.run(async (job) => {
    const { aimInWorker } = await import("/engine/aim-worker.mjs");
    return Promise.all([aimInWorker(job), aimInWorker({ ...job, windOn: false })]);
  }, job);
  close(on, aimShell(shot.start, shot.t, shot.target, makeBreeze({ ground: land, ...air }).wind, land));
  close(off, aimShell(shot.start, shot.t, shot.target, (x, y, z, t, out) => { out[0] = out[1] = out[2] = 0; return out; }, land));
  assert.notEqual(on.bearing, off.bearing);
  assert.deepEqual(page.problems, []);
});

test("what cannot be done is said, and the next aim still works", { skip: noChrome }, async () => {
  const said = await page.run(async (job) => {
    const { aimInWorker } = await import("/engine/aim-worker.mjs"), why = (p) => p.then(() => "it worked", (e) => e.message);
    const asked = [aimInWorker({ ...job, ground: { ...job.ground, make: "makeMoon" } }), aimInWorker({ ...job, target: [1, 2, null] }), aimInWorker({ ...job, ground: { ...job.ground, options: { bad: () => 1 } } })];
    return [...(await Promise.all(asked.map(why))), await why(aimInWorker(job))];
  }, job);
  assert.match(said[0], /makeMoon/);
  assert.match(said[1], /numbers/);
  assert.match(said[2], /clone/i);
  assert.equal(said[3], "it worked");
});
