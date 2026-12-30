// Drives a real headless Chrome over its debugging socket, with nothing but what Node ships with, for the tests that
// need a graphics card or a page. Where there is no Chrome those tests are skipped; CHROME_BIN names one.
import { spawn } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const chrome = process.env.CHROME_BIN ?? [
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/usr/bin/chromium", "/usr/bin/chromium-browser",
].find((p) => existsSync(p));

/** Give this as a test's skip. */
export const noChrome = !chrome && "there is no Chrome on this machine; set CHROME_BIN to one";
export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

const ROOT = fileURLToPath(new URL("../../", import.meta.url));
const TYPES = { ".html": "text/html", ".mjs": "text/javascript", ".js": "text/javascript" };
const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><title>test</title><link rel="icon" href="data:,">
<meta name="viewport" content="width=device-width">
<style>html, body { margin: 0; height: 100%; overflow: hidden } canvas { display: block; width: 100%; height: 100% }</style>
<script type="importmap">{ "imports": { "three": "https://unpkg.com/three@0.160.0/build/three.module.js", "three/addons/": "https://unpkg.com/three@0.160.0/examples/jsm/" } }</script>
<canvas></canvas>`;

/** A browser with a server of this repo beside it: open(options) gives a bare page with one canvas. */
export async function openBrowser() {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname), file = join(ROOT, path);
    if (path === "/") return res.writeHead(200, { "Content-Type": "text/html" }).end(PAGE);
    if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) return res.writeHead(404).end();
    res.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream" });
    createReadStream(file).pipe(res);
  });
  await new Promise((done) => server.listen(0, "127.0.0.1", done));

  const profile = mkdtempSync(join(tmpdir(), "thoughtscape-chrome-"));
  const card = process.platform === "darwin" ? ["--use-angle=metal"] : ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"];
  const child = spawn(chrome, ["--headless=new", "--use-mock-keychain", "--password-store=basic", "--no-sandbox", "--no-first-run", "--ignore-gpu-blocklist", "--enable-unsafe-webgpu", ...card,
    "--remote-debugging-port=0", `--user-data-dir=${profile}`], { stdio: ["ignore", "ignore", "pipe"] });
  const address = await new Promise((resolve, reject) => {
    let log = "";
    child.stderr.on("data", (d) => { log += d; const m = log.match(/DevTools listening on (ws:\S+)/); if (m) resolve(m[1]); });
    child.on("error", reject);
    child.on("exit", () => reject(new Error(`Chrome stopped early: ${log}`)));
  });
  const socket = new WebSocket(address);
  await new Promise((done, fail) => { socket.onopen = done; socket.onerror = fail; });

  let id = 0, dead = null, lose;
  const waiting = new Map(), hears = new Set();
  // If Chrome stops, whatever waits for it fails at once instead of for ever.
  const lost = new Promise((_, reject) => { lose = reject; });
  lost.catch(() => {});
  const died = () => {
    dead ??= new Error("Chrome stopped in the middle of a test");
    lose(dead);
    for (const { reject } of waiting.values()) reject(dead);
    waiting.clear();
  };
  child.once("exit", died);
  socket.onclose = died;
  socket.onmessage = ({ data }) => {
    const m = JSON.parse(data);
    if (!m.id) { for (const f of hears) f(m); return; }
    const { resolve, reject } = waiting.get(m.id);
    waiting.delete(m.id);
    if (m.error) reject(new Error(m.error.message)); else resolve(m.result);
  };
  const send = (method, params = {}, sessionId) => new Promise((resolve, reject) => {
    if (dead) return reject(dead);
    waiting.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });

  async function open({ width = 1280, height = 800, calm = false } = {}) {
    const { targetId } = await send("Target.createTarget", { url: "about:blank" });
    const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
    const problems = [];
    let loaded, gone = null, crash;
    const ready = new Promise((done) => { loaded = done; });
    // A page can crash while Chrome lives on, and then never answers either.
    const crashed = new Promise((_, reject) => { crash = reject; });
    crashed.catch(() => {});
    const call = async (method, params) => { if (gone) throw gone; return Promise.race([send(method, params, sessionId), crashed]); };
    // that reading back from the card is slow is no news to a test that reads back
    const slow = (text) => /GPU stall due to ReadPixels/.test(text);
    hears.add((m) => {
      if (m.sessionId !== sessionId) return;
      if (m.method === "Page.loadEventFired") loaded();
      if (m.method === "Inspector.targetCrashed") crash(gone = new Error("the page crashed in the middle of a test"));
      if (m.method === "Runtime.exceptionThrown") problems.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
      if (m.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(m.params.type)) problems.push(m.params.args.map((a) => a.value ?? a.description).join(" "));
      if (m.method === "Log.entryAdded" && ["error", "warning"].includes(m.params.entry.level) && !slow(m.params.entry.text)) problems.push(m.params.entry.text);
    });
    for (const domain of ["Inspector", "Runtime", "Log", "Page"]) await call(`${domain}.enable`);
    const size = (w, h) => call("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await size(width, height);
    if (calm) await call("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    await call("Page.navigate", { url: `http://127.0.0.1:${server.address().port}/` });
    await Promise.race([ready, lost, crashed]);

    const key = (type, name, code, modifiers = 0) => call("Input.dispatchKeyEvent", { type, key: name, code, modifiers,
      windowsVirtualKeyCode: { Enter: 13, Tab: 9, Escape: 27, " ": 32 }[name], ...(type === "keyDown" && { text: { Enter: "\r", " ": " " }[name] }) });
    return {
      problems,                   // every error and warning in the console so far
      size, call,
      /** Run a function of the test's in the page, handing it plain data, and get plain data back. */
      async run(f, ...args) {
        const out = await call("Runtime.evaluate", { expression: `(${f})(...${JSON.stringify(args)})`, returnByValue: true, awaitPromise: true });
        if (out.exceptionDetails) throw new Error(out.exceptionDetails.exception?.description ?? out.exceptionDetails.text);
        return out.result.value;
      },
      down: (name, code = name, modifiers = 0) => key("keyDown", name, code, modifiers),
      up: (name, code = name, modifiers = 0) => key("keyUp", name, code, modifiers),
      async press(name, code = name) { await key("keyDown", name, code); await key("keyUp", name, code); },
      async drag([x, y], [x2, y2]) {
        const at = (type, X, Y) => call("Input.dispatchMouseEvent", { type, x: X, y: Y, button: "left", buttons: type === "mouseReleased" ? 0 : 1, clickCount: 1 });
        await at("mousePressed", x, y); await at("mouseMoved", (x + x2) / 2, (y + y2) / 2); await at("mouseMoved", x2, y2); await at("mouseReleased", x2, y2);
      },
      close: () => send("Target.closeTarget", { targetId }),
    };
  }

  return {
    open,
    pid: child.pid,
    async close() {
      const gone = child.exitCode !== null || child.signalCode ? null : new Promise((done) => { child.once("exit", done); });
      await send("Browser.close").catch(() => {});
      await gone;
      server.close(); server.closeAllConnections();
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}
