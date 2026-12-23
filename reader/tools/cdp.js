/* Minimal Chrome DevTools Protocol driver (Node 22+: global WebSocket/fetch; no npm packages). */
"use strict";
const { spawn } = require("child_process");
const fs = require("fs");
const os = require("os");
const path = require("path");
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function launch() {
  const CHROME = process.env.CHROME || "google-chrome";
  const PORT = 9333 + Math.floor(Math.random() * 600);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "bloom-cdp-"));
  const chrome = spawn(CHROME, ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--force-color-profile=srgb",
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 80 && !target; i++) {
    try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === "page"); } catch (e) {}
    if (!target) await sleep(150);
  }
  if (!target) { chrome.kill("SIGKILL"); throw new Error("Chrome did not start"); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) { const { res, rej } = pending.get(m.id); pending.delete(m.id); m.error ? rej(new Error(m.error.message)) : res(m.result); }
    else if (m.method) listeners.slice().forEach(l => l(m));
  };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const evalJS = async expr => {
    const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception && r.exceptionDetails.exception.description) + " :: " + expr.slice(0, 90));
    return r.result.value;
  };
  const waitLoad = () => new Promise(res => { const l = m => { if (m.method === "Page.loadEventFired") { listeners.splice(listeners.indexOf(l), 1); res(); } }; listeners.push(l); });
  await send("Page.enable"); await send("Runtime.enable");

  async function open(url, w, h, opts = {}) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: opts.dpr || 1, mobile: w < 700 });
    await send("Emulation.setTouchEmulationEnabled", { enabled: !!opts.touch, maxTouchPoints: opts.touch ? 5 : 1 });
    await send("Emulation.setEmulatedMedia", { media: opts.media || "", features: [{ name: "prefers-reduced-motion", value: opts.motion || "reduce" }] });
    const p = waitLoad();
    await send("Page.navigate", { url: "about:blank" }); await sleep(40);
    await send("Page.navigate", { url });
    await p;
    await evalJS("document.fonts.ready.then(() => true)");
    await sleep(opts.wait || 300);
  }
  async function shot(file, full) {
    let clip;
    if (full) {
      const m = await send("Page.getLayoutMetrics");
      const cs = m.cssContentSize || m.contentSize;
      clip = { x: 0, y: 0, width: cs.width, height: Math.min(cs.height, 30000), scale: 1 };
    }
    const r = await send("Page.captureScreenshot", Object.assign({ format: "png" }, full ? { captureBeyondViewport: true, clip } : {}));
    fs.writeFileSync(file, Buffer.from(r.data, "base64"));
  }
  async function key(k, code, keyCode, mods) {
    await send("Input.dispatchKeyEvent", { type: "keyDown", key: k, code, windowsVirtualKeyCode: keyCode, modifiers: mods || 0 });
    await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: keyCode, modifiers: mods || 0 });
    await sleep(60);
  }
  function close() { try { ws.close(); } catch (e) {} chrome.kill("SIGKILL"); }
  function on(fn) { listeners.push(fn); }
  return { send, evalJS, open, shot, key, close, sleep, on };
}
module.exports = { launch, sleep };
