#!/usr/bin/env node
/* Capture the Bloom OS section (#bloom-os) at several widths via the Chrome DevTools Protocol. Node 22.
 *   BASE_URL=http://127.0.0.1:8880 node capture_os.js OUTDIR [dpr] [widths,comma,separated]
 * Writes os-<w>.png (section only) and prints overflow/min-font facts per width. */
"use strict";
const { spawn } = require("child_process"); const fs = require("fs"), path = require("path"), os = require("os");
const BASE = (process.env.BASE_URL || "http://127.0.0.1:8880").replace(/\/$/, "");
const OUT = path.resolve(process.argv[2] || "/tmp/os_shots"); const DPR = +(process.argv[3] || 1);
const WIDTHS = (process.argv[4] || "1440,1024,768,390,320").split(",").map(Number);
fs.mkdirSync(OUT, { recursive: true }); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const PORT = 9800 + Math.floor(Math.random() * 100); const profile = fs.mkdtempSync(path.join(os.tmpdir(), "os-cdp-"));
  const chrome = spawn(process.env.CHROME || "google-chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let t; for (let i = 0; i < 80 && !t; i++) { try { t = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(x => x.type === "page"); } catch (e) {} if (!t) await sleep(150); }
  const ws = new WebSocket(t.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = new Map(); ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend.has(m.id)) { pend.get(m.id)(m); pend.delete(m.id); } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); }).then(m => { if (m.error) throw new Error(m.error.message); return m.result; });
  const ev = async x => (await send("Runtime.evaluate", { expression: x, returnByValue: true, awaitPromise: true })).result.value;
  await send("Page.enable");
  for (const w of WIDTHS) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: 900, deviceScaleFactor: DPR, mobile: w < 700 });
    await send("Page.navigate", { url: BASE + "/index.html?cap=" + Date.now() }); await sleep(900); await ev("document.fonts.ready.then(() => 1)"); await sleep(200);
    const info = await ev(`(() => { const s = document.getElementById('bloom-os'); const r = s.getBoundingClientRect(); const d = document.documentElement;
      const fonts = [...s.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && !e.closest('.vh') && e.getClientRects().length && !(e.closest('.osd__back') && getComputedStyle(e.closest('.osd__back')).position === 'absolute')).map(e => parseFloat(getComputedStyle(e).fontSize));
      return { x: 0, y: Math.round(r.top + scrollY), w: d.clientWidth, h: Math.round(r.height), sw: d.scrollWidth, minFont: Math.min(...fonts) }; })()`);
    const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true, clip: { x: 0, y: info.y, width: info.w, height: info.h, scale: 1 } });
    fs.writeFileSync(path.join(OUT, `os-${w}${DPR > 1 ? "@" + DPR + "x" : ""}.png`), Buffer.from(shot.data, "base64"));
    console.log(w, JSON.stringify(info));
  }
  ws.close(); chrome.kill("SIGKILL"); process.exit(0);
})();
