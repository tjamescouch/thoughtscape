// Binoculars: what is looked at four times nearer, with how far off it is, which way, and the wind across the line. The
// key B takes them up and puts them down, and Escape puts them down.
const TIMES = 4;
const STYLE = `
.ts-binoculars { position: fixed; inset: 0; z-index: 100; pointer-events: none; opacity: 0; visibility: hidden; transition: opacity .7s, visibility .7s; }
.ts-binoculars.up { opacity: 1; visibility: visible; }
.ts-binoculars i { position: absolute; left: 50%; top: 50%; width: 44px; height: 44px; transform: translate(-50%, -50%); border-radius: 50%;
  border: 1px solid rgba(226,232,240,.85); box-shadow: 0 0 0 1px rgba(10,15,23,.6), inset 0 0 0 1px rgba(10,15,23,.6); }
.ts-binoculars p { position: absolute; left: 50%; top: calc(50% + 40px); transform: translateX(-50%); margin: 0; padding: 6px 11px; border-radius: 8px;
  width: max-content; max-width: calc(100vw - 24px); box-sizing: border-box; text-align: center;
  background: rgba(10,15,23,.88); color: #e2e8f0; font: 600 12.5px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace; }`;

/** A sight in words. */
export function sayRange(sight) {
  if (!sight) return "nothing but sky";
  const { range, bearing, crosswind } = sight, degrees = Math.round(((bearing * 180 / Math.PI) % 360 + 360) % 360) % 360, wind = Math.abs(crosswind).toFixed(1);
  return `${Math.round(range)} m · bearing ${degrees}° · ${wind === "0.0" ? "no wind across" : `wind ${wind} m/s to the ${crosswind > 0 ? "right" : "left"}`}`;
}

/** A visual world part. up(is) takes them up or puts them down; changed(is) is called whenever that happens. */
export function makeBinoculars(stage, cameras, { changed } = {}) {
  const style = document.createElement("style"), over = document.createElement("div"), ring = document.createElement("i"), says = document.createElement("p");
  style.textContent = STYLE;
  over.className = "ts-binoculars";
  over.append(style, ring, says);
  document.body.append(over);
  let is = false, on = true, last = -Infinity;
  function up(to) {
    to = Boolean(to) && on;
    if (is === to) return;
    is = to;
    cameras.magnify(is ? TIMES : 1);
    changed?.(is);
  }
  const key = (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat || !on || e.target.closest?.("input, select, textarea, [contenteditable], [role=dialog]")) return;
    if (e.code === "KeyB") up(!is); else if (e.key === "Escape") up(false);
  };
  addEventListener("keydown", key);
  return {
    phase: "view",
    get isUp() { return is; },
    up,
    step() {},
    draw({ t }) {
      const seen = cameras.power > 1;
      over.classList.toggle("up", seen);
      if (!seen || (t >= last && t < last + 0.25)) return;  // no quicker than it can be read
      last = t;
      const text = sayRange(cameras.sight(t));
      if (says.textContent !== text) says.textContent = text;
    },
    setOn(to) { if (!to) { up(false); over.classList.remove("up"); } on = to; },
    setDrawn(to) { over.hidden = !to; },
    dispose() { up(false); removeEventListener("keydown", key); over.remove(); },
  };
}
