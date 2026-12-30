// aimShell without stalling the page: this file is both what the page calls and the worker that does the work.
import { aimShell } from "./flight.mjs";

const NAME = "thoughtscape-aim";
const calm = (x, y, z, t, out = []) => { out[0] = out[1] = out[2] = 0; return out; };

// ---- in the page ----
let worker = null, asked = 0;
const waiting = new Map();

/**
 * A promise of what aimShell gives. ground and wind are recipes, { module, make, options }: a module's address, as the
 * page would write it, the name of its make function, and plain settings, so craters go in the ground's options. The
 * wind's make is handed the ground too, and gives { wind }. Say windOn: false while the wind's part is off, and the aim
 * is for still air, as what then flies has it.
 */
export function aimInWorker({ start, t, target, ground, wind, windOn = true }) {
  return new Promise((resolve, reject) => {
    const whole = ({ module, make, options = {} }) => ({ module: new URL(module, document.baseURI).href, make, options });
    const id = ++asked, job = { id, start: [...start], t, target: [...target], ground: whole(ground), wind: windOn ? whole(wind) : null };
    worker ??= hire();
    waiting.set(id, { resolve, reject });
    try { worker.postMessage(job); } catch (error) { waiting.delete(id); reject(error); }        // something in it cannot be sent
  });
}

function hire() {
  const w = new Worker(import.meta.url, { type: "module", name: NAME });
  w.onmessage = ({ data: { id, shot, error } }) => {
    const { resolve, reject } = waiting.get(id);
    waiting.delete(id);
    if (error) reject(new Error(error)); else resolve(shot);
  };
  // it could not start, or it broke down: nobody waits for ever, and the next call starts another
  w.onerror = (event) => {
    event.preventDefault();
    w.terminate();
    worker = null;
    const all = [...waiting.values()];
    waiting.clear();
    for (const { reject } of all) reject(new Error(`the aiming worker stopped: ${event.message || "it could not be loaded"}`));
  };
  return w;
}

// ---- in the worker ----
async function build({ module, make, options }, more) {
  const made = (await import(module))[make];
  if (typeof made !== "function") throw new TypeError(`${module} has no function called ${make}`);
  return made({ ...options, ...more });
}
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope && self.name === NAME) {
  self.onmessage = async ({ data: { id, start, t, target, ground, wind } }) => {
    try {
      const land = await build(ground), air = wind ? (await build(wind, { ground: land })).wind : calm;
      self.postMessage({ id, shot: aimShell(start, t, target, air, land) });
    } catch (error) {
      self.postMessage({ id, error: String(error?.message ?? error) });
    }
  };
}
