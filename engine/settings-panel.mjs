// One small button at the bottom left, and the panel of on and off switches it opens. It looks and behaves like hair
// trigger's. Nothing is remembered between visits.

const STYLE = `
.ts-settings, .ts-settings * { box-sizing: border-box; }
.ts-settings { color: #e2e8f0; font: 11.5px/1.4 ui-monospace, SFMono-Regular, Menlo, monospace; }
.ts-settings button { font: inherit; color: inherit; cursor: pointer; }
.ts-settings :focus-visible { outline: 2px solid #5eead4; outline-offset: 2px; }
.ts-settings-open { position: fixed; left: 12px; bottom: 12px; z-index: 115; display: inline-flex; align-items: center; gap: 6px;
  padding: 6px 11px; border-radius: 8px; background: rgba(12,17,24,.9); border: 1px solid rgba(148,163,184,.32);
  font-weight: 600; line-height: 1; box-shadow: 0 6px 20px rgba(0,0,0,.55); }
.ts-settings-open span { font-size: 13px; }
.ts-settings-panel { position: fixed; left: 12px; bottom: 48px; z-index: 120; width: 338px; max-width: calc(100vw - 24px);
  max-height: min(84vh, calc(100vh - 60px)); overflow-y: auto; padding: 12px 14px; border-radius: 12px;
  background: rgba(10,15,23,.97); border: 1px solid rgba(94,234,212,.38); box-shadow: 0 16px 40px rgba(0,0,0,.82); }
.ts-settings-panel[hidden] { display: none; }
.ts-settings-title { display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px; padding-bottom: 6px;
  border-bottom: 1px solid rgba(148,163,184,.18); color: #f8fafc; font-size: 12px; font-weight: 700; }
.ts-settings-title button { min-width: 24px; min-height: 24px; padding: 0; border: 0; background: none; color: #94a3b8; font-size: 13px; }
.ts-settings-panel fieldset { min-width: 0; margin: 0 0 10px; padding: 0; border: 0; }
.ts-settings-panel legend { padding: 0; margin-bottom: 4px; color: #5eead4; font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; }
.ts-settings-panel label { display: flex; justify-content: space-between; align-items: center; gap: 12px; min-height: 24px; cursor: pointer; }
.ts-settings-panel input { flex: none; width: 15px; height: 15px; margin: 0; accent-color: #2dd4bf; cursor: pointer; }
`;

let made = 0;

/** switches: [{ group, name, on, change(on) }]. With none there is no button. set(name, on) shows a switch as on or off when something else changed it. */
export function createSettingsPanel(switches) {
  if (!switches.length) return { set() {}, dispose() {} };
  const boxes = new Map();
  const el = (tag, set = {}, ...inside) => { const e = Object.assign(document.createElement(tag), set); e.append(...inside); return e; };

  const cross = el("button", { type: "button", textContent: "✕", ariaLabel: "Close" });
  const panel = el("div", { className: "ts-settings-panel", id: `ts-settings-${++made}`, role: "dialog", ariaLabel: "Settings", hidden: true },
    el("div", { className: "ts-settings-title" }, el("span", { textContent: "Settings" }), cross));
  for (const group of new Set(switches.map((s) => s.group))) {
    panel.append(el("fieldset", {}, el("legend", { textContent: group }), ...switches.filter((s) => s.group === group).map((s) => {
      const box = el("input", { type: "checkbox", checked: Boolean(s.on) });
      box.addEventListener("change", () => s.change(box.checked));
      boxes.set(s.name, box);
      return el("label", {}, el("span", { textContent: s.name }), box);
    })));
  }
  const button = el("button", { type: "button", className: "ts-settings-open", ariaHasPopup: "dialog", ariaExpanded: "false" },
    el("span", { textContent: "\u2699\ufe0e", ariaHidden: "true" }), "Settings");
  button.setAttribute("aria-controls", panel.id);
  const root = el("div", { className: "ts-settings" }, el("style", { textContent: STYLE }), button, panel);
  document.body.append(root);

  function show(open) {
    if (open === !panel.hidden) return;
    const inside = panel.contains(document.activeElement);
    panel.hidden = !open;
    button.ariaExpanded = String(open);
    if (open) panel.querySelector("input").focus();
    else if (inside) button.focus();
  }
  button.addEventListener("click", () => show(panel.hidden));
  cross.addEventListener("click", () => show(false));
  const outside = (e) => { if (!root.contains(e.target)) show(false); };
  const escape = (e) => { if (e.key === "Escape") show(false); };
  document.addEventListener("pointerdown", outside);
  document.addEventListener("keydown", escape);

  return {
    set(name, on) { const box = boxes.get(name); if (box) box.checked = Boolean(on); },
    dispose() {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
      root.remove();
    },
  };
}
