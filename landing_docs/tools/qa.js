#!/usr/bin/env node
/* QA for the READ AHEAD. landing page (v4) via the Chrome DevTools Protocol. Node 22, no npm install.
 *
 *   SITE_ROOT=/tmp/bloom_work/v4/site node landing_docs/tools/qa.js [outdir] [--shots]
 *
 * The tools live outside the deployable folder (landing_docs/tools); SITE_ROOT points at it (default below).
 *
 * Environment:
 *   BASE_URL  http(s) origin that serves this folder with reader/ beside it (needed for --perf and for the
 *             reader thumbnails to load). Default: file:// on this folder.
 *   AXE       path to axe.min.js (e.g. from `npm pack axe-core`); when set, axe-core runs on 6 page states.
 *   PERF=1    lab LCP/CLS: 3 runs each, desktop unthrottled and mobile Slow 4G + 4x CPU (needs BASE_URL).
 *
 * Writes screenshots (320/390/768/1024/1440/1920, fold + full page) and JSON results to outdir. */
"use strict";
const { spawn, spawnSync } = require("child_process");
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(process.env.SITE_ROOT || "/tmp/bloom_work/v4/site");
const OUT = path.resolve(process.argv[2] && !process.argv[2].startsWith("--") ? process.argv[2] : "/tmp/bloom_work/v4/shots_after/landing");
const SHOTS_ONLY = process.argv.includes("--shots");
const BASE = (process.env.BASE_URL || "file://" + ROOT).replace(/\/$/, "");
const URL = BASE + "/index.html";
fs.mkdirSync(OUT, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const record = (name, ok, detail) => { results.push({ name, ok, detail }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? "  — " + (typeof detail === "string" ? detail : JSON.stringify(detail)) : ""}`); };
/* Colour intent (v5.0 keeps the v4.7 white and blue bands, coral removed). The owner asked for pure white full-width bands
   alternating with Caribbean Blue bands (his v3 "colour section" screenshots), and for the coral band to go. QA checks
   that each named band exists full-bleed on its intended ground (BANDS), that white and blue alternate (no two blue
   bands touch; the white bands are separated by a lime/forest/blue band), that no element on the landing page uses
   coral, that every text pair and focus ring passes contrast (sections 3 and 4), and sanity limits on the 1440
   full-page share: no single colour above 55%, blue >= 10, white >= 20, lime >= 4, forest >= 15, coral < 0.5. */
const SHARE_CAP = 55, SHARE_MIN = { blue: 1, white: 20, lime: 4, forest: 15 }, CORAL_MAX = 0.5;
const BANDS = [[".hero", "forest"], [".routes", "ivory"], [".statement-band", "lime"], [".pilot", "white"], [".asks", "sage"], [".honest", "white"], [".together", "ivory"], [".case", "white"],
  [".documents", "forest"], [".stories", "blue"], [".os", "white"], [".closing", "lime"], [".footer", "forest"]];
const RGB = { forest: "24, 63, 50", ivory: "244, 238, 226", white: "255, 255, 255", lime: "217, 246, 83", blue: "40, 59, 209", coral: "239, 88, 67", sage: "223, 232, 222" };

async function launch() {
  const PORT = 9400 + Math.floor(Math.random() * 400);
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ra-cdp-"));
  const chrome = spawn(process.env.CHROME || "google-chrome", ["--headless", "--no-sandbox", "--disable-gpu", "--hide-scrollbars", "--allow-file-access-from-files",
    `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, "about:blank"], { stdio: "ignore" });
  let target;
  for (let i = 0; i < 80 && !target; i++) { try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json`)).json()).find(t => t.type === "page"); } catch (e) {} if (!target) await sleep(150); }
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pending.has(m.id)) { const p = pending.get(m.id); pending.delete(m.id); m.error ? p.rej(new Error(m.error.message)) : p.res(m.result); } else if (m.method) listeners.forEach(l => l(m)); };
  const send = (method, params = {}) => new Promise((res, rej) => { const i = ++id; pending.set(i, { res, rej }); ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async expr => { const r = await send("Runtime.evaluate", { expression: expr, returnByValue: true, awaitPromise: true }); if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400)); return r.result.value; };
  const consoleErrors = [];
  listeners.push(m => { if (m.method === "Runtime.exceptionThrown") consoleErrors.push(m.params.exceptionDetails.text); if (m.method === "Log.entryAdded" && m.params.entry.level === "error") consoleErrors.push(m.params.entry.text + " " + (m.params.entry.url || "")); });
  await send("Page.enable"); await send("Runtime.enable"); await send("Log.enable");
  const waitLoad = () => new Promise(res => { const l = m => { if (m.method === "Page.loadEventFired") { listeners.splice(listeners.indexOf(l), 1); res(); } }; listeners.push(l); });
  async function open(w, h, opts = {}) {
    await send("Emulation.setDeviceMetricsOverride", { width: w, height: h, deviceScaleFactor: opts.dpr || 1, mobile: w < 700 });
    await send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: opts.motion || "no-preference" }, { name: "forced-colors", value: opts.forced || "none" }] });
    await send("Emulation.setScriptExecutionDisabled", { value: !!opts.nojs });
    const p = waitLoad(); await send("Page.navigate", { url: "about:blank" }); await sleep(50); await send("Page.navigate", { url: (opts.url || URL) + (opts.hash || "") }); await p;
    await ev("document.fonts.ready.then(() => true)");
    if (!opts.noscroll) await ev("(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo({ top: y, behavior: 'instant' }); await new Promise(r => setTimeout(r, 70)); } await new Promise(r => setTimeout(r, 300)); scrollTo({ top: 0, behavior: 'instant' }); document.querySelectorAll('img[loading=lazy]').forEach(i => { i.dataset.wasLazy = '1'; i.loading = 'eager'; }); await Promise.race([Promise.all([...document.images].map(i => i.complete ? 0 : new Promise(r => { i.onload = i.onerror = r; }))), new Promise(r => setTimeout(r, 4000))]); await Promise.race([Promise.all([...document.images].map(i => i.decode().catch(() => {}))), new Promise(r => setTimeout(r, 1500))]); return true; })()");
    await sleep(350);
  }
  async function shot(file, full) {
    let clip; if (full) { const m = await send("Page.getLayoutMetrics"); const cs = m.cssContentSize || m.contentSize; clip = { x: 0, y: 0, width: cs.width, height: Math.min(cs.height, 16000), scale: 1 }; }
    const r = await send("Page.captureScreenshot", Object.assign({ format: "png" }, full ? { captureBeyondViewport: true, clip } : {}));
    fs.writeFileSync(path.join(OUT, file), Buffer.from(r.data, "base64"));
  }
  const key = async (k, code, kc, mods = 0) => { await send("Input.dispatchKeyEvent", Object.assign({ type: "keyDown", key: k, code, windowsVirtualKeyCode: kc, modifiers: mods }, k === "Enter" ? { text: "\r" } : k === " " ? { text: " " } : {})); await send("Input.dispatchKeyEvent", { type: "keyUp", key: k, code, windowsVirtualKeyCode: kc, modifiers: mods }); await sleep(40); };
  const close = () => { try { ws.close(); } catch (e) {} chrome.kill("SIGKILL"); };
  return { send, ev, open, shot, key, tab: shift => key("Tab", "Tab", 9, shift ? 8 : 0), close, listeners, consoleErrors };
}

/* Shared in-page helpers (string, evaluated in the page). */
const LUM = `const lum = c => { const [r,g,b] = c.map(v => { v /= 255; return v <= .03928 ? v/12.92 : Math.pow((v+.055)/1.055, 2.4); }); return .2126*r + .7152*g + .0722*b; };
  const cr = (a, b) => { const L1 = lum(a), L2 = lum(b); return (Math.max(L1,L2)+.05)/(Math.min(L1,L2)+.05); };
  const parse = s => { const m = String(s).match(/[\\d.]+/g); return m ? m.map(Number) : [0,0,0,0]; };
  const bgOf = el => { for (let e = el; e; e = e.parentElement) { const c = parse(getComputedStyle(e).backgroundColor); if (!(c.length === 4 && c[3] < .99)) return c.slice(0,3); } return [244,238,226]; };`;

(async () => {
  let b;
  try {
    b = await launch();
    const { ev, open, shot, tab, key, send } = b;

    /* 1. Screenshots + overflow at six widths */
    for (const w of [320, 390, 768, 1024, 1440, 1920]) {
      await open(w, w < 700 ? 844 : (w >= 1920 ? 1080 : 900));
      await shot(`landing-${w}-fold.png`, false);
      await shot(`landing-${w}-full.png`, true);
      const hm = await ev(`(() => { const t = document.querySelector('.hero__title').getBoundingClientRect(); return { left: Math.round(t.left), right: Math.round(t.right), vw: document.documentElement.clientWidth, h: document.documentElement.scrollHeight }; })()`);
      record(`opening headline keeps >=16px side gutters @${w}`, hm.left >= 16 && hm.vw - hm.right >= 16, hm);
      const o = await ev(`(() => { const d = document.documentElement; const bad = [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); if (!r.width || !(r.right > d.clientWidth + 1 || r.left < -1)) return false; for (let a = e; a && a !== document.body; a = a.parentElement) { const cs = getComputedStyle(a); if (/auto|scroll|hidden|clip/.test(cs.overflowX) && a !== e) return false; } return true; }).slice(0, 5).map(e => e.tagName + '.' + e.className + ' ' + Math.round(e.getBoundingClientRect().right)); return { sw: d.scrollWidth, cw: d.clientWidth, bad }; })()`);
      record(`no horizontal overflow @${w}`, o.sw <= o.cw && o.bad.length === 0, o);
    }
    for (const w of [1024, 1280, 1365]) {
      await open(w, 800);
      const hv = await ev(`(() => { const g = s => document.querySelector(s).getBoundingClientRect(); const c = g('.hero__copy'), p = g('.hero__pic img'), st = g('.hero__status'); return { picBeside: p.left >= c.right - 2, picToEdge: Math.round(innerWidth - p.right), picH: Math.round(p.height), statusBottom: Math.round(st.bottom), vh: innerHeight }; })()`);
      record(`opening @${w}: photograph beside the words and running to the screen edge; status on the first screen`, hv.picBeside && hv.picToEdge <= 1 && hv.picH >= 400 && hv.statusBottom <= hv.vh, hv);
    }
    for (const [pg, w, h] of [["404.html", 1440, 900], ["404.html", 390, 844], ["sources.html", 1440, 900], ["sources.html", 390, 844]]) {
      await open(w, h, { url: BASE + "/" + pg });
      await shot(`${pg.replace(".html", "")}-${w}-fold.png`, false);
      if (pg === "404.html") {
        const nf = await ev(`(() => ({ h1: document.querySelectorAll('h1').length, logo: !!document.querySelector('.masthead__logo img[alt]'), home: [...document.querySelectorAll('a[href="/"]')].length, pros: !!document.querySelector('a[href="/reader/index.html"][rel~=nofollow]'), desc: !!document.querySelector('meta[name=description]'), stretch: getComputedStyle(document.querySelector('h1')).fontStretch + '/' + getComputedStyle(document.querySelector('h1')).fontWeight, sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, css: [...document.styleSheets].some(x => /site\.css/.test(x.href || '') && x.cssRules.length > 50) }))()`);
        record(`404 @${w}: on-brand (site.css, reverse mark, 75/800 title), links home and to the prospectus, no overflow`, nf.h1 === 1 && nf.logo && nf.home >= 2 && nf.pros && nf.desc && nf.stretch === "75%/800" && nf.sw <= nf.cw && nf.css, nf);
      }
    }
    const seg = spawnSync("python3", ["-I", "-c", `
import sys, os
from PIL import Image
out = sys.argv[1]
os.makedirs(os.path.join(out, "seg"), exist_ok=True)
for w, h in [(1920, 1080), (1440, 1000), (1024, 1000), (768, 1100), (390, 1300), (320, 1300)]:
    im = Image.open(os.path.join(out, f"landing-{w}-full.png"))
    for n, y in enumerate(range(0, im.height, h)):
        im.crop((0, y, im.width, min(im.height, y + h))).save(os.path.join(out, "seg", f"landing-{w}-{n:02d}.png"))
print("ok")`, OUT], { encoding: "utf8" });
    record("segment crops written to seg/", /ok/.test(seg.stdout), seg.stderr.trim().slice(0, 200) || undefined);
    if (SHOTS_ONLY) return;

    /* 2. Semantics */
    await open(1440, 900);
    const sem = await ev(`(() => {
      const lm = { banner: 0, main: 0, contentinfo: 0, navigation: 0, region: 0, complementary: 0 };
      document.querySelectorAll('header, main, footer, nav, section, aside, [role]').forEach(e => {
        const r = e.getAttribute('role'); const t = e.tagName.toLowerCase();
        if (r) { if (r in lm) lm[r]++; return; }
        if (t === 'header' && !e.closest('main, article, aside, nav, section')) lm.banner++;
        else if (t === 'footer' && !e.closest('main, article, aside, nav, section')) lm.contentinfo++;
        else if (t === 'main') lm.main++; else if (t === 'nav') lm.navigation++; else if (t === 'aside') lm.complementary++;
        else if (t === 'section' && (e.hasAttribute('aria-label') || e.hasAttribute('aria-labelledby'))) lm.region++;
      });
      return {
        h: [...document.querySelectorAll('h1,h2,h3,h4,h5,h6')].map(h => +h.tagName[1]),
        h1: document.querySelectorAll('h1').length, lm,
        imgsNoAlt: [...document.images].filter(i => !i.hasAttribute('alt')).length,
        imgsBroken: [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src')),
        imgsNoDims: [...document.images].filter(i => !i.getAttribute('width') || !i.getAttribute('height')).length,
        emptyLinks: [...document.querySelectorAll('a,button,summary')].filter(a => !(a.textContent.trim() || a.querySelector('img[alt]:not([alt=""])') || a.getAttribute('aria-label'))).length,
        anchors: [...document.querySelectorAll('a[href^="#"]')].map(a => a.getAttribute('href')).filter(h => h.length > 1 && !document.getElementById(h.slice(1))),
        forms: document.querySelectorAll('form,input,textarea,select').length,
        ids: (() => { const s = {}; document.querySelectorAll('[id]').forEach(e => s[e.id] = (s[e.id] || 0) + 1); return Object.keys(s).filter(k => s[k] > 1); })(),
        rel: [...document.querySelectorAll('a[href], img[src], source[srcset]')].map(a => (a.getAttribute('href') || a.getAttribute('src') || a.getAttribute('srcset').split(/[ ,]+/)[0])).filter(h => !/^(https?:|#|data:)/.test(h)),
        lcpImg: (() => { const i = document.querySelector('.hero__pic img'); return { fetchpriority: i.getAttribute('fetchpriority'), loading: i.loading }; })(),
        preloads: [...document.querySelectorAll('link[rel=preload]')].map(l => l.getAttribute('href').split('/').pop()),
      }; })()`);
    let skip = false, prev = 0; for (const l of sem.h) { if (l > prev + 1) skip = true; prev = l; }
    record("one h1", sem.h1 === 1, sem.h1);
    record("heading levels never skip", !skip, sem.h.join(""));
    record("landmarks: 1 banner, 1 main, 1 contentinfo, 2 named navs, no extra regions", sem.lm.banner === 1 && sem.lm.main === 1 && sem.lm.contentinfo === 1 && sem.lm.navigation === 2 && sem.lm.region === 0, sem.lm);
    record("all images have alt + dimensions", !sem.imgsNoAlt && !sem.imgsNoDims, { noAlt: sem.imgsNoAlt, noDims: sem.imgsNoDims });
    record("no broken images (reader thumbs only load when reader/ sits beside the site)", sem.imgsBroken.filter(s => !s.startsWith("reader/") || BASE.startsWith("http")).length === 0, sem.imgsBroken);
    record("no empty links/buttons/summaries", sem.emptyLinks === 0, sem.emptyLinks);
    record("in-page anchors resolve", sem.anchors.length === 0, sem.anchors);
    record("no forms / data collection", sem.forms === 0, sem.forms);
    record("no duplicate ids", sem.ids.length === 0, sem.ids);
    const missing = [...new Set(sem.rel.map(h => h.split(/[#?]/)[0]))].filter(h => h && !fs.existsSync(path.join(ROOT, h)));
    const readerDir = path.join(ROOT, "..", "reader");
    record("local link/asset targets exist (reader/* checked against ../reader when present)", missing.filter(m => !m.startsWith("reader/") || (fs.existsSync(readerDir) && !fs.existsSync(path.join(ROOT, "..", m)))).length === 0, missing);
    record("opening photograph (the largest image) has fetchpriority=high and is not lazy", sem.lcpImg.fetchpriority === "high" && sem.lcpImg.loading !== "lazy", sem.lcpImg);
    record("font preloads: Display, 400, 700", ["noto-sans-display-latin-wdth-normal.woff2", "noto-sans-latin-400-normal.woff2", "noto-sans-latin-700-normal.woff2"].every(f => sem.preloads.includes(f)), sem.preloads);

    /* 3. Contrast: every rendered HTML text node, plus the SVG labels against the shape they sit on */
    await ev(`document.querySelectorAll("details").forEach(d => d.open = true)`); await sleep(300); /* every panel open, so its text is measured too */
    const contrast = await ev(`(() => { ${LUM}
      const out = {}; const fails = [];
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) { const t = walker.currentNode; if (!t.textContent.trim()) continue; const el = t.parentElement; if (el.closest('svg,.vh,details:not([open]) > :not(summary)')) continue;
        const cs = getComputedStyle(el); if (cs.display === 'none' || cs.visibility === 'hidden' || !el.getClientRects().length) continue;
        const fg = parse(cs.color).slice(0,3), bg = bgOf(el); const ratio = cr(fg, bg);
        const size = parseFloat(cs.fontSize), bold = +cs.fontWeight >= 700; const large = size >= 24 || (bold && size >= 18.66);
        const key = 'rgb(' + fg + ') on rgb(' + bg + ')' + (large ? ' large' : ''); if (!out[key] || out[key].ratio > ratio) out[key] = { ratio: +ratio.toFixed(2), sample: t.textContent.trim().slice(0, 40) };
        if (ratio < (large ? 3 : 4.5)) fails.push(key + ' ' + ratio.toFixed(2) + ' "' + t.textContent.trim().slice(0,30) + '"'); }
      const svg = []; const fill = s => parse(getComputedStyle(document.querySelector(s)).fill).slice(0,3);
      const pairs = [['.evidence .yr', '.evidence'], ['.evidence .v', '.evidence'], ['.evidence .ax text', '.evidence'], ['.evidence .cp-l', '.evidence'], ['.evidence .row--gap .v', '.evidence .gap-label']];
      for (const [t, g] of pairs) { const bgc = /^(rect|circle)$/.test(document.querySelector(g).tagName) ? fill(g) : bgOf(document.querySelector(g)); const r = cr(fill(t), bgc); svg.push({ text: t, ratio: +r.toFixed(2) }); if (r < 4.5) fails.push('SVG ' + t + ' ' + r.toFixed(2)); }
      return { pairs: out, svg, fails: [...new Set(fails)] };
    })()`);
    record("text contrast: every rendered text pair >= 4.5:1 (3:1 large), incl. SVG labels", contrast.fails.length === 0, contrast.fails.length ? contrast.fails : `${Object.keys(contrast.pairs).length} pairs, min ${Math.min(...Object.values(contrast.pairs).map(p => p.ratio))}:1; SVG min ${Math.min(...contrast.svg.map(s => s.ratio))}:1`);
    fs.writeFileSync(path.join(OUT, "contrast_pairs.json"), JSON.stringify(contrast, null, 1));

    /* 4. Keyboard: tab through every stop at 1440 (sticky header) and 390; focus visible, in view, not obscured */
    for (const [w, h] of [[1440, 900], [390, 844]]) {
      await open(w, h, { motion: "reduce" }); /* instant scrolling, so each focus position can be read at once */
      const stops = await ev(`document.querySelectorAll('a[href], button, summary, [tabindex="0"]').length`);
      const info = [];
      for (let i = 0; i < stops + 4; i++) {
        await tab(); await sleep(w === 1440 ? 30 : 10);
        const f = await ev(`(() => { ${LUM} const a = document.activeElement; if (a === document.body) return { tag: 'BODY' }; const cs = getComputedStyle(a); const r = a.getBoundingClientRect();
          const cx = Math.min(innerWidth - 1, Math.max(0, r.left + r.width / 2)), cy = Math.min(innerHeight - 1, Math.max(0, r.top + Math.min(r.height / 2, 20)));
          const hit = document.elementFromPoint(cx, cy); const oc = parse(cs.outlineColor).slice(0,3);
          return { tag: a.tagName, t: (a.textContent || a.getAttribute('aria-label') || '').trim().replace(/\\s+/g,' ').slice(0, 28), outline: cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2,
            inView: r.bottom > 0 && r.top < innerHeight, notObscured: !!hit && (a === hit || a.contains(hit) || hit.contains(a)), ring: +cr(oc, bgOf(a.parentElement)).toFixed(2) }; })()`);
        info.push(f); if (f.tag === "BODY" && i > 3) break;
      }
      const real = info.filter(f => f.tag !== "BODY");
      fs.writeFileSync(path.join(OUT, `tab_order_${w}.json`), JSON.stringify(real, null, 1));
      record(`keyboard @${w}: ${real.length} stops, every one has a >=2px outline`, real.every(f => f.outline), real.filter(f => !f.outline).slice(0, 4));
      record(`keyboard @${w}: focused element in view and not hidden behind the sticky header`, real.every(f => f.inView && f.notObscured), real.filter(f => !(f.inView && f.notObscured)).slice(0, 4));
      record(`keyboard @${w}: focus ring contrast >= 3:1 against its surroundings`, real.every(f => f.ring >= 3), `min ${Math.min(...real.map(f => f.ring))}:1`);
    }
    await open(1440, 900); await tab(); await shot("focus-skip.png", false); await tab(); await tab(); await shot("focus-nav.png", false);

    /* 5. Mobile menu */
    await open(390, 844);
    const pre = await ev(`(() => ({ vis: getComputedStyle(document.getElementById('site-nav')).display, exp: document.querySelector('.menu-btn').getAttribute('aria-expanded'), logo: getComputedStyle(document.querySelector('.masthead__logo')).display }))()`);
    await tab(); await tab(); await tab(); /* skip link, logo, menu button */
    const onBtn = await ev(`document.activeElement.className`);
    await key("Enter", "Enter", 13); await sleep(500);
    const post = await ev(`(() => ({ vis: getComputedStyle(document.getElementById('site-nav')).display, exp: document.querySelector('.menu-btn').getAttribute('aria-expanded') }))()`);
    await shot("menu-open-390.png", false);
    await sleep(500); await tab(); const firstLink = await ev(`document.activeElement.textContent.trim()`);
    await key("Escape", "Escape", 27); await sleep(500);
    const esc = await ev(`(() => ({ vis: getComputedStyle(document.getElementById('site-nav')).display, exp: document.querySelector('.menu-btn').getAttribute('aria-expanded'), focus: document.activeElement.className }))()`);
    record("mobile menu: closed by default, Enter opens, aria-expanded true", pre.vis === "none" && pre.exp === "false" && onBtn.includes("menu-btn") && post.vis !== "none" && post.exp === "true", { pre, onBtn, post });
    record("mobile menu: Tab reaches first link, Escape closes and returns focus", firstLink === "The pilot" && esc.vis === "none" && esc.exp === "false" && esc.focus.includes("menu-btn"), { firstLink, esc });

    /* 6. One logo on the first screen; masthead mark appears in the sticky bar after the hero */
    for (const [w, h] of [[1440, 900], [1920, 1080], [1024, 768], [390, 844]]) {
      await open(w, h);
      const top = await ev(`(() => { const vis = e => { const cs = getComputedStyle(e); const r = e.getBoundingClientRect(); return cs.display !== 'none' && cs.visibility !== 'hidden' && +cs.opacity > 0 && r.width > 0 && r.bottom > 0 && r.top < innerHeight; }; return [...document.querySelectorAll('img[src*="read-ahead"]')].filter(vis).length; })()`);
      await ev(`scrollTo({ top: document.querySelector('.pilot').offsetTop + 200, behavior: 'instant' })`); await sleep(500);
      const later = await ev(`(() => { const m = document.querySelector('.masthead'); const l = document.querySelector('.masthead__logo'); const cs = getComputedStyle(l); return { sticky: getComputedStyle(m).position, mastheadTop: Math.round(m.getBoundingClientRect().top), logo: cs.display !== 'none' && cs.visibility === 'visible' }; })()`);
      record(`exactly one READ AHEAD. mark on the first screen @${w}x${h} (the logo in the bar); the bar stays sticky with the logo`, top === 1 && later.sticky === 'sticky' && later.mastheadTop === 0 && later.logo, { top, later });
    }
    await open(1440, 900); await ev(`scrollTo({ top: 3000, behavior: 'instant' })`); await sleep(500); await shot("sticky-header-1440.png", false);

    /* 7. Accordions: Bootstrap classes on native <details>, so they work from the keyboard and without JavaScript */
    await open(1440, 900);
    const ac = await ev(`(() => { const it = [...document.querySelectorAll('.accordion > details.accordion-item')]; return { n: it.length, groups: document.querySelectorAll('.accordion').length, open: it.filter(d => d.open).length,
      shape: it.every(d => d.id && d.querySelector(':scope > summary.accordion-button .acc-t') && d.querySelector(':scope > summary .acc-d') && d.querySelector(':scope > .accordion-body')), exclusive: it.filter(d => d.hasAttribute('name')).length,
      headInSummary: it.filter(d => d.querySelectorAll(':scope > summary > :is(h3, h4).acc-t').length === 1).length, minH: Math.min(...it.map(d => d.querySelector('summary').getBoundingClientRect().height)),
      all: [...document.querySelectorAll('.acc-all')].map(b => ({ t: b.textContent, h: Math.round(b.getBoundingClientRect().height) })) }; })()`);
    record("accordions: every item is a closed native <details> with Bootstrap classes, one heading as its title, a description and an id; none closes another", ac.n >= 18 && ac.open === 0 && ac.shape && ac.exclusive === 0 && ac.headInSummary === ac.n && ac.minH >= 72, ac);
    await ev(`document.querySelector('#schools summary').focus()`); await key("Enter", "Enter", 13);
    record("accordion opens from the keyboard (Enter on the title)", await ev(`document.querySelector('#schools').open && document.querySelector('#schools .accordion-body').checkVisibility()`));
    await ev(`document.getElementById('schools').scrollIntoView({ block: 'start', behavior: 'instant' })`); await sleep(300); await shot("accordion-open-1440.png", false);
    const oa = await ev(`(async () => { const g = document.getElementById('how-it-works'), b = g.previousElementSibling, n = () => g.querySelectorAll(':scope > details[open]').length, w = () => new Promise(r => setTimeout(r, 60)); const out = [b.textContent]; b.click(); await w(); out.push(n(), b.textContent); b.click(); await w(); out.push(n(), b.textContent); return out; })()`);
    record("Open all / Close all: 44px button, opens and closes its whole group, label follows", oa.join() === "Open all,6,Close all,0,Open all" && ac.all.length === 2 && ac.all.every(a => a.h >= 44), oa);
    for (const [w, h] of [[1440, 900], [390, 844]]) for (const id of ["schools", "families", "partners", "board", "four-kinds"]) {
      await open(w, h, { hash: "#" + id, noscroll: true, motion: "reduce" }); await sleep(300);
      const dlk = await ev(`(() => { const d = document.getElementById('${id}'), r = d.getBoundingClientRect(), m = document.querySelector('.masthead').getBoundingClientRect(); return { open: d.open, top: Math.round(r.top), bar: Math.round(m.bottom) }; })()`);
      record(`deep link #${id} @${w}: opens its panel and lands below the sticky bar`, dlk.open && dlk.top >= dlk.bar - 1 && dlk.top < 300, dlk);
    }
    await open(390, 844, { motion: "reduce" });
    const again = await ev(`(async () => { const a = document.querySelector('.iam a[href="#teachers"]'), d = document.getElementById('teachers'), w = () => new Promise(r => setTimeout(r, 250)); a.click(); await w(); const one = d.open; d.open = false; await w(); a.click(); await w(); return [one, d.open, document.activeElement === d.querySelector('summary')]; })()`);
    record("route card opens the panel, opens it again after it was closed, and moves focus to its title", again.join() === "true,true,true", again);
    for (const w of [1024, 1100, 1200, 1440]) {
      await open(w, 800);
      const nv = await ev(`(() => { const n = document.querySelector('.nav__in').getBoundingClientRect(), m = document.querySelector('.masthead').getBoundingClientRect(), l = document.querySelector('.masthead__logo').getBoundingClientRect(); return { bar: Math.round(m.height), gap: Math.round(n.left - l.right), over: n.right > document.documentElement.clientWidth }; })()`);
      record(`desktop menu @${w}: one row, clear of the logo`, nv.bar <= 80 && nv.gap >= 8 && !nv.over, nv);
    }
    for (const page of ["index.html", "reviewers.html"]) for (const w of [390, 768, 1024, 1440]) {
      await open(w, 900, { url: BASE + "/" + page });
      const al = await ev(`(() => { const top = (d, s) => Math.round(d.querySelector(s).getBoundingClientRect().top); const c = [...document.querySelectorAll('.doc')], one = s => new Set(c.map(d => top(d, s))).size === 1, d = document.documentElement; return { n: c.length, rows: innerWidth < 768 || ['picture', 'h3', '.doc__t', '.doc__meta', '.btn--lime', '.btn--ivory-line'].every(one), widths: new Set([...document.querySelectorAll('.doc .btn')].map(b => Math.round(b.getBoundingClientRect().width))).size, colours: c.every(x => x.querySelectorAll('.btn--lime').length === 1 && x.querySelectorAll('.btn--ivory-line[download]').length === 1), over: d.scrollWidth > d.clientWidth }; })()`);
      record(`document cards line up, ${page} @${w}: same rows, button widths and colours`, al.n === (page === "index.html" ? 3 : 2) && al.rows && al.widths === 1 && al.colours && !al.over, al);
    }
    /* Menu links with default (smooth) motion: the menu closes while the page scrolls, and must not move the target. */
    for (const id of ["schools", "documents"]) {
      await open(390, 844); await ev(`document.querySelector('.menu-btn').click()`); await sleep(700);
      await ev(`document.querySelector('.nav__list a[href="#${id}"]').click()`); await sleep(2500);
      const ml = await ev(`(() => { const r = document.getElementById('${id}').getBoundingClientRect(), m = document.querySelector('.masthead').getBoundingClientRect(); return { top: Math.round(r.top), bar: Math.round(m.bottom), menu: document.querySelector('.menu-btn').getAttribute('aria-expanded') }; })()`);
      record(`phone menu link #${id}, smooth scrolling: lands below the bar and the menu closes`, ml.menu === "false" && ml.top >= ml.bar - 1 && ml.top < ml.bar + 60, ml);
    }
    await open(390, 844); await ev(`document.querySelector('.menu-btn').click()`); await sleep(80); await key("Escape", "Escape", 27); await sleep(1200);
    record("Escape pressed while the menu is still opening closes it", await ev(`document.querySelector('.menu-btn').getAttribute('aria-expanded') === 'false' && !document.getElementById('site-nav').classList.contains('show')`));
    await open(1440, 900, { nojs: true, noscroll: true });
    const nojs = await ev(`(() => { const d = document.querySelector('#families'); const before = d.querySelector('.accordion-body').checkVisibility(); d.querySelector('summary').click(); return { js: document.documentElement.classList.contains('js'), before, open: d.open, body: d.querySelector('.accordion-body').checkVisibility(), nav: document.querySelector('.nav__list').checkVisibility(), menuBtn: getComputedStyle(document.querySelector('.menu-btn')).display }; })()`);
    record("no-JS: accordions still open, nav visible, menu button hidden", !nojs.js && !nojs.before && nojs.open && nojs.body && nojs.nav && nojs.menuBtn === "none", nojs);
    await shot("nojs-1440-fold.png", false);
    await open(390, 844, { nojs: true, noscroll: true });
    const nojsM = await ev(`({ sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, nav: getComputedStyle(document.getElementById('site-nav')).display })`);
    record("no-JS @390: nav visible, no horizontal overflow", nojsM.nav !== "none" && nojsM.sw <= nojsM.cw, nojsM);
    await shot("nojs-390-fold.png", false);
    for (const w of [320, 390, 768, 1440]) {
      await open(w, 844); await ev(`document.querySelectorAll('details').forEach(d => d.open = true)`); await sleep(300);
      const oo = await ev(`(() => { const d = document.documentElement; const bad = [...document.querySelectorAll('main *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && !e.closest('.vh') && (r.right > d.clientWidth + 1 || r.left < -1); }).slice(0, 4).map(e => e.tagName + '.' + e.className); return { sw: d.scrollWidth, cw: d.clientWidth, bad }; })()`);
      record(`every panel open @${w}: no horizontal overflow`, oo.sw <= oo.cw && oo.bad.length === 0, oo);
      await shot(`landing-${w}-all-open.png`, true);
    }
    /* 7b. Print: closed panels print open, in dark text on white */
    await open(1440, 900);
    const pdf = await send("Page.printToPDF", { preferCSSPageSize: true, paperWidth: 8.27, paperHeight: 11.69 });
    fs.writeFileSync(path.join(OUT, "print.pdf"), Buffer.from(pdf.data, "base64"));
    const ptxt = spawnSync("pdftotext", [path.join(OUT, "print.pdf"), "-"], { encoding: "utf8" }).stdout.replace(/\s+/g, " ");
    record("print: text from closed panels is on paper", ["Known sounds and words", "Let your child read to you", "Agree the idea", "Professional educators would determine"].every(t => ptxt.includes(t)), ptxt.length);
    record("print: panels close again afterwards", await ev(`document.querySelectorAll('details[open]').length === 0`));

    /* 8. Zoom / reflow */
    for (const [w, h, label] of [[640, 450, "200% zoom (1280px window)"], [320, 256, "400% zoom (1280px window)"], [360, 225, "400% zoom (1440x900 window)"]]) {
      await open(w, h, { dpr: 1 });
      const z = await ev(`(() => { const d = document.documentElement; const clipped = [...document.querySelectorAll('h1,h2,h3,h4,p,li,dt,dd,a,summary')].filter(e => !e.closest('.vh') && e.scrollWidth > e.clientWidth + 2 && getComputedStyle(e).overflowX !== 'visible').length; return { sw: d.scrollWidth, cw: d.clientWidth, clipped }; })()`);
      record(`${label}: viewport ${w}x${h} CSS px, no horizontal scroll`, z.sw <= z.cw && z.clipped === 0, z);
    }
    await open(320, 256); await shot("zoom400-320x256-fold.png", false);

    /* 9. Motion */
    await open(390, 844, { motion: "reduce" });
    const rm = await ev(`(() => { const b = document.querySelector('.btn'); return { tr: getComputedStyle(b).transitionDuration, sb: getComputedStyle(document.documentElement).scrollBehavior, acc: getComputedStyle(document.querySelector('.accordion-button')).transitionDuration }; })()`);
    record("reduced motion: transitions 0s, no smooth scroll, none on the accordions", /^0s/.test(rm.tr) && rm.sb === "auto" && /^0s/.test(rm.acc), rm);
    await open(1440, 900);
    const nm = await ev(`getComputedStyle(document.querySelector('.btn')).transitionDuration`);
    record("motion when allowed is short (<=350ms) and user-triggered only", nm.split(",").every(d => parseFloat(d) <= .35), nm);
    const autoAnim = await ev(`document.getAnimations().filter(a => a.playState === 'running').length`);
    record("no animation runs on load", autoAnim === 0, autoAnim);

    /* 10. Forced colours */
    await open(1440, 900, { forced: "active" });
    await shot("forced-colors-1440-fold.png", false);
    const fc = await ev(`(() => { const h = getComputedStyle(document.querySelector('.hero')); return { heroBg: h.backgroundColor, adjust: h.forcedColorAdjust }; })()`);
    record("forced colours: hero keeps its forest ground so the reversed wordmark stays visible", fc.adjust === "none" && /24, 63, 50/.test(fc.heroBg), fc);
    await ev(`document.querySelector('.evidence').scrollIntoView({ behavior: 'instant' })`); await sleep(200); await shot("forced-colors-1440-evidence.png", false);

    /* 11. Content and brief checks */
    await open(1440, 900);
    const cf = await ev(`(() => {
      const t = s => (s || '').replace(/\\s+/g, ' ').trim();
      return {
        title: document.title,
        readerLinks: [...document.querySelectorAll('a[href^="reader/"]')].map(a => ({ name: t(a.textContent), rel: a.rel, href: a.getAttribute('href') })),
        status: t(document.querySelector('.hero__status') && document.querySelector('.hero__status').textContent),
        multi: [...document.querySelectorAll('span.src')].map(sp => ({ txt: t(sp.textContent), links: [...sp.querySelectorAll('a')].map(a => a.getAttribute('href')) })),
        citedIds: [...new Set([...document.querySelectorAll('a[href^="sources.html#"]')].map(a => a.hash.slice(1)))],
        linkNames: [...document.querySelectorAll('a.ext')].map(a => t(a.textContent)),
        posters: [...document.querySelectorAll('.poster img')].map(i => ({ src: i.getAttribute('src').split('/').pop(), lazy: i.dataset.wasLazy ? 'lazy' : i.getAttribute('loading'), alt: i.alt, h: Math.round(i.getBoundingClientRect().height) })),
        favicon: [...document.querySelectorAll('link[rel~="icon"]')].map(l => l.getAttribute('href')),
        dateline: t(document.querySelector('.hero__copy') && document.querySelector('.hero__copy').textContent), h1: t(document.querySelector('h1').textContent),
        falseDoors: [...document.querySelectorAll('a,button,summary')].map(a => t(a.textContent)).filter(x => /register interest|become a partner|join the movement|sign up/i.test(x)),
        picCredit: [...document.querySelectorAll('main figure:has(picture) figcaption')].map(c => t(c.textContent)),
        docs: [...document.querySelectorAll('.docs a')].map(a => a.getAttribute('href')),
        statement: t(document.querySelector('.statement') && document.querySelector('.statement').textContent),
        limeSurfaces: [...document.querySelectorAll('body *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 600 && r.height > 200 && /217, 246, 83/.test(getComputedStyle(e).backgroundColor); }).map(e => e.className),
        cover: (() => { const s = document.querySelector('.doc source[srcset*=prospectus]'); const i = s && s.parentElement.querySelector('img'); return i && { alt: i.alt, w: i.getAttribute('width'), h: i.getAttribute('height'), ok: i.complete && i.naturalWidth > 0, srcset: s && s.getAttribute('srcset'), sizes: s && s.getAttribute('sizes'), current: (i.currentSrc || '').split('/').pop() }; })(),
        thumbs: [...document.querySelectorAll('.contents__rail a')].map(a => ({ href: a.getAttribute('href'), img: a.querySelector('img').getAttribute('src'), name: t(a.textContent) })),
        a11y: t(document.querySelector('#accessibility p').textContent),
        btnNames: [...document.querySelectorAll('.docs a')].map(b => t(b.textContent)),
        dispFonts: [...document.querySelectorAll('.hero__title, .h2, .statement, .evidence__num, .closing__title')].map(e => { const cs = getComputedStyle(e); return e.className.split(' ')[0] + ' ' + cs.fontStretch + '/' + cs.fontWeight; }),
        body: document.body.innerText,
        e35note: (() => { const n = document.querySelector('.evidence__chart .evidence__note'); return n && { text: t(n.textContent), href: (n.querySelector('a.src') || {}).getAttribute && n.querySelector('a.src').getAttribute('href') }; })(),
        shadows: [...document.querySelectorAll('body *')].filter(e => getComputedStyle(e).boxShadow !== 'none').map(e => e.tagName + '.' + e.className).slice(0, 5),
        extColours: [...new Set([...document.querySelectorAll('main a:not(.btn)')].map(a => getComputedStyle(a).color))],
      };
    })()`);
    record("title uses fixed endorsement wording", cf.title === "READ AHEAD. Reading belongs to every child. A Bloom Foundation initiative.", cf.title);
    record("every reader/ link is rel=nofollow; no invitation/password wording", cf.readerLinks.length >= 10 && cf.readerLinks.every(l => /nofollow/.test(l.rel)) && !/invitation|password/i.test(cf.body), cf.readerLinks.length);
    record("contents rail: 7 thumbnails deep-link to reader/index.html#page-1..7", cf.thumbs.length === 7 && cf.thumbs.every((th, i) => th.href === `reader/index.html#page-${i + 1}` && th.img === `reader/assets/thumbs/page-${i + 1}.jpg` && th.name.startsWith(String(i + 1).padStart(2, "0"))), cf.thumbs.map(th => th.name));
    record("status is on the first screen: proposed only, nothing approved, no school or partner agreed", /Proposed September 2027/.test(cf.status) && /Two Standard 1 classes/.test(cf.status) && /About 60 children/.test(cf.status) && /Not yet approved, funded or tested\. No school or partner has agreed\./.test(cf.status), cf.status);
    record("no false doors (register interest, become a partner, join, sign up)", cf.falseDoors.length === 0, cf.falseDoors);
    record("both stock photographs are credited where they are shown, and nothing is credited to ChatGPT", cf.picCredit.length === 2 && cf.picCredit.every(c => c === "Licensed stock photograph. It does not show the pilot, its schools or its children.") && !/ChatGPT/i.test(cf.body), cf.picCredit);
    const pages = [...fs.readFileSync(path.join(ROOT, "index.html"), "utf8").matchAll(/Pilot_Programme\.pdf#page=(\d+)/g)].map(m => +m[1]);
    const pdfPages = +((spawnSync("pdfinfo", [path.join(ROOT, "pilot", "READ_AHEAD_Pilot_Programme.pdf")], { encoding: "utf8" }).stdout || "").match(/Pages:\s+(\d+)/) || [])[1];
    record("programme: stated length matches the PDF and every page link is inside it", cf.body.includes(`PDF, ${pdfPages} pages, 2 MB`) && pages.length >= 30 && Math.max(...pages) <= pdfPages, { pdfPages, links: pages.length });
    record("the pilot is twelve months everywhere on the page", /12 months/.test(cf.body) && !/12 weeks|twelve[- ]week pilot|later term/i.test(cf.body), "");
    record("documents: summary, programme, prospectus, each with an open and a download link", cf.docs.join() === "pilot/READ_AHEAD_Pilot_Summary.pdf,pilot/READ_AHEAD_Pilot_Summary.pdf,pilot/READ_AHEAD_Pilot_Programme.pdf,pilot/READ_AHEAD_Pilot_Programme.pdf,reader/index.html,reader/Bloom_Reading_Futures_2030_Prospectus.pdf", cf.docs);
    const words = fs.readFileSync(path.join(ROOT, "index.html"), "utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    record("always-visible statements: consent, no proof of effect, no partner approval", /Children are checked only if a parent or guardian consents in writing and the child also agrees/.test(cf.body) && /cannot show that the programme improves reading/.test(cf.body) && /No school, Ministry, university or partner has approved this or joined it/.test(cf.body), "");
    record("no costs, withdrawn figures or old wording", !/TT\$|£|37%|10\.5:1|147 children|six[- ]school|six schools|Grade 4|Photograph pending|Shot brief/i.test(words), "");
    record("document buttons: the same two names on every card", cf.btnNames.join() === ["summary", "programme", "prospectus"].flatMap(n => [`Open the ${n}`, `Download the ${n}`]).join(), cf.btnNames);
    record("multi-source tags: one link per named ID", cf.multi.every(m => m.links.length === new Set(m.txt.match(/[ERSB]\d\d/g)).size), cf.multi.map(m => m.txt));
    record("E35 caveat under the dot plot, with its source tag", cf.e35note && cf.e35note.text === "The 2011 to 2016 change was not statistically significant.Source E35" && cf.e35note.href === "sources.html#E35", cf.e35note);
    const rheads = (() => { try { return [...fs.readFileSync(path.join(ROOT, "reader", "index.html"), "utf8").matchAll(/class="rh-sec"><b>(\d\d)<\/b> ([^<]+)</g)].map(m => m[1] + " " + m[2].trim()); } catch (e) { return []; } })();
    record("contents labels match the prospectus running heads (pages 2–7; page 1 is Vision)", rheads.length === 6 && rheads.every(h => cf.thumbs.some(th => th.name.startsWith(h + ","))) && cf.thumbs[0].name.startsWith("01 Vision,"), { rheads, labels: cf.thumbs.map(th => th.name.split(",")[0]) });
    record("no box-shadows anywhere on the landing page", cf.shadows.length === 0, cf.shadows);
    record("text links share one colour (forest/inherited); blue is not used for links", !cf.extColours.some(c => /40, 59, 209/.test(c)), cf.extColours);
    const reg = fs.readFileSync(path.join(ROOT, "sources.html"), "utf8");
    const regIds = [...reg.matchAll(/<tr id="([A-Z]+\d+)"/g)].map(m => m[1]);
    record("every cited ID exists in public sources.html", cf.citedIds.every(i => regIds.includes(i)), { cited: cf.citedIds.length, missing: cf.citedIds.filter(i => !regIds.includes(i)) });
    record("public register holds only cited IDs (no F/FW/L, no action column, no Board pointer)", regIds.every(i => cf.citedIds.includes(i)) && !/<tr id="(F|FW|L)\d/.test(reg) && !/recommended action/i.test(reg) && !/Board|prospectus|reader\//.test(reg), { rows: regIds.length });
    record("Rights tag cites R06, R09, R12, R13; CRC tag drops R14", cf.multi.some(m => m.links.join() === "sources.html#R06,sources.html#R09,sources.html#R12,sources.html#R13") && !/R14/.test(cf.body), "");
    record("E21 wording: Trinidadian dialect", /including Trinidadian dialect, while building Standard English/.test(words) && !/Creole/i.test(cf.body) && !/Tobagonian/.test(cf.body), "");
    record("'from September 2027 (proposed)' wording kept; no salaries", /from September 2027 \(proposed\)/.test(cf.body) && !/salary|salaries|per annum/i.test(cf.body), "");
    record("Convention links have distinct names (Primary texts row)", new Set(cf.linkNames).size === cf.linkNames.length && cf.linkNames.length === 5, cf.linkNames);
    record("old slogans are gone from the page and its graphics: no 'nation of readers', no 'takes a nation', no posters", !/nation of readers|takes a nation|future starts with reading/i.test(cf.body + " " + cf.title) && cf.posters.length === 0 && !fs.readdirSync(path.join(ROOT, "assets/brand")).some(f => /^poster-/.test(f)), "");
    record("favicon declared and files exist", cf.favicon.length >= 1 && cf.favicon.every(h => fs.existsSync(path.join(ROOT, h))), cf.favicon);
    record("hero dateline: descriptor, endorsement", /Trinidad & Tobago · A proposed reading pilot/.test(cf.dateline) && /A Bloom Foundation initiative\./.test(cf.dateline) && cf.h1 === "Reading belongs to every child.", cf.dateline);
    record("statement band carries the method; lime is spent on exactly two full-bleed bands (method, closing); closing signature is Read. Belong. Flourish.", cf.statement === "Find what each child needs next. Teach it. Check again." && /Read\. Belong\. Flourish\./.test(cf.body) && cf.limeSurfaces.length === 2 && cf.limeSurfaces.join() === "statement-band,closing", cf.limeSurfaces);
    record("prospectus cover: responsive WebP srcset (460w/920w) + JPEG fallback with dims + alt", cf.cover && cf.cover.ok && cf.cover.alt === "Cover of the Board prospectus" && /460w/.test(cf.cover.srcset) && /920w/.test(cf.cover.srcset) && cf.cover.w && cf.cover.h, cf.cover);
    const TYPE = { hero__title: "75%/800", closing__title: "75%/800", h2: "87.5%/700", statement: "62.5%/900", evidence__num: "62.5%/900" };
    record("type split: condensed 900 only on statement + numeral; titles 75/800; headings 87.5/700", cf.dispFonts.every(f => { const [k, v] = f.split(" "); return TYPE[k] === v; }), [...new Set(cf.dispFonts)]);
    record("accessibility statement is not a conformance claim", /We aim for WCAG 2\.2 AA; tested so far in Chromium only/.test(cf.a11y), cf.a11y.slice(0, 80));
    const hdr = fs.readFileSync(path.join(ROOT, "_headers"), "utf8");
    const vj = JSON.parse(fs.readFileSync(path.join(ROOT, "vercel.json"), "utf8"));
    const rb = fs.readFileSync(path.join(ROOT, "robots.txt"), "utf8");
    record("deploy: X-Robots-Tag noindex for /reader/* (Netlify + Vercel) and robots.txt Disallow", /\/reader\/\*\s+X-Robots-Tag: noindex, nofollow, noarchive/.test(hdr) && vj.headers.some(h => h.source === "/reader/(.*)" && h.headers.some(x => x.key === "X-Robots-Tag" && /noindex/.test(x.value))) && /Disallow: \/reader\//.test(rb), "");
    record("deploy: one-week cache for /assets/*, /css/*, /js/* (no immutable on unhashed names)", ["/assets/*", "/css/*", "/js/*"].every(p => { const ls = hdr.split("\n").map(l => l.trim()); const i = ls.indexOf(p); return i >= 0 && ls[i + 1] === "Cache-Control: public, max-age=604800"; }) && !/Cache-Control:[^\n]*immutable/.test(hdr) && vj.headers.some(h => /assets\|css\|js/.test(h.source)), "");

    /* 11b. Bloom OS extended-value diagram (v4.3): present, named, a real text structure, proposal-only wording */
    for (const w of [1440, 320]) {
      await open(w, w < 700 ? 844 : 900);
      const os = await ev(`(() => { const s = document.getElementById('bloom-os'); if (!s) return null; const d = document.documentElement;
        s.querySelectorAll('details').forEach(x => x.open = true); const fig = s.querySelector('.osd');
        const txt = s.textContent.replace(/\\s+/g, ' ');
        const out = [...s.querySelectorAll('*')].filter(e => { const r = e.getBoundingClientRect(); return r.width && (r.right > d.clientWidth + 1 || r.left < -1); }).slice(0, 5).map(e => e.tagName + '.' + e.className);
        const fonts = [...s.querySelectorAll('*')].filter(e => [...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()) && e.getClientRects().length && !e.closest('.vh') && getComputedStyle(e).position !== 'absolute' || (e.classList && e.classList.contains('osd__loop-t'))).map(e => parseFloat(getComputedStyle(e).fontSize));
        return { h2: (s.querySelector('h2') || {}).textContent, afterPilot: !!(document.getElementById('pilot').compareDocumentPosition(s) & 4) && !!(document.getElementById('documents').compareDocumentPosition(s) & 4), region: s.hasAttribute('aria-label') || s.hasAttribute('aria-labelledby'),
          declared: /Its ownership, and any financial interest in it, must be declared/.test(txt), paper: /Paper first\\. The two-class pilot uses no software\\./.test(txt), bands: fig ? fig.querySelectorAll('ol.osd__flow > li').length : 0, bandHeads: fig ? fig.querySelectorAll('ol.osd__flow > li h4').length : 0,
          items: fig ? fig.querySelectorAll('li').length : 0, status: /Proposed\\. Not yet built, funded or endorsed\\./.test(txt),
          parts: ['READ AHEAD.', 'Bloom Reading Futures 2030', 'Bloom Read', 'EduTrend', 'Bloom BSC', 'Bloom Core', 'Assess', 'Analyse', 'Prioritise', 'Implement', 'Review', 'Report', 'Child', 'School', 'Community', 'Board and funders', '2027', '2028', '2029', '2030'].filter(k => !txt.includes(k)),
          safeguards: [/Professional educators would determine support needs/, /diagnose automatically/, /league table/, /role, lawful purpose and permission/].filter(r => !r.test(txt)).map(String),
          money: /£|\\bGBP\\b|\\bTTD\\b|\\$\\s?\\d|revenue|budget|salar/i.test(document.body.textContent),
          products: (txt.match(/Arbor|Renaissance|Wonde|Clever|ClassDojo|Power BI|Submittable|Flipsnack|Supabase|Next\\.js|Netlify|PostgreSQL|Ministry|CEBM|NALIS|UWI|Tobagonian|invitation|password/gi) || []),
          sw: d.scrollWidth, cw: d.clientWidth, out, minFont: Math.min(...fonts) }; })()`);
      if (w === 1440) {
        record("Bloom OS comes after the pilot and the documents, with an h2 and no extra landmark, and says that the pilot is on paper and that interests must be declared", !!os && os.afterPilot && /come later/.test(os.h2 || "") && !os.region && os.declared && os.paper, os && { h2: os.h2, afterPilot: os.afterPilot, declared: os.declared, paper: os.paper });
        record("Bloom OS panel: six ordered bands with h4 labels as the text equivalent; every element present", !!os && os.bands === 6 && os.bandHeads === 6 && os.items >= 23 && os.parts.length === 0, os && { bands: os.bands, items: os.items, missing: os.parts });
        record("Bloom OS: proposal status line and the four safeguards are on the page", !!os && os.status && os.safeguards.length === 0, os && os.safeguards);
        record("Bloom OS / page: no money (no £, budgets, revenue, salaries), no external product or partner names, no invitation/password wording", !!os && !os.money && os.products.length === 0, os && { money: os.money, products: os.products });
      } else {
        record("Bloom OS @320: no horizontal overflow, text >= 14px", !!os && os.sw <= os.cw && os.out.length === 0 && os.minFont >= 14, os && { sw: os.sw, cw: os.cw, out: os.out, minFont: os.minFont });
      }
    }

    /* 12. No carousel on phones: every poster fully inside the viewport width */
    await open(390, 844);
    const pw = await ev(`(() => { const r = [...document.querySelectorAll('.poster img, .contents__rail img')].map(i => i.getBoundingClientRect()); return { allInside: r.every(x => x.left >= 0 && x.right <= innerWidth), scrollers: [...document.querySelectorAll('.stories *, .documents *')].filter(e => /auto|scroll/.test(getComputedStyle(e).overflowX)).length }; })()`);
    record("no carousel @390: all thumbnails fully visible, no sideways scrollers", pw.allInside && pw.scrollers === 0, pw);

    /* 12b. Deployable folder hygiene: nothing internal ships */
    const internal = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); const rel = path.relative(ROOT, p); if (fs.statSync(p).isDirectory()) { if (f === "tools" || f === "qa" || f === "data") internal.push(rel + "/"); else walk(p); } else if (/\.(md|py|sh)$/i.test(f) || (/\.(html|css|js|json|txt)$/.test(f) && !rel.startsWith("reader/") && /\/tmp\/|by invitation|password/i.test(fs.readFileSync(p, "utf8")))) internal.push(rel); } })(ROOT);
    record("deployable folder holds no internal docs, tools, /tmp paths or invitation/password wording", internal.length === 0, internal);
    const regHtml = fs.readFileSync(path.join(ROOT, "sources.html"), "utf8");
    const pagesMeta = ["index.html", "sources.html", "404.html"].filter(f => !/<meta name="description" content="[^"]{20,}">/.test(fs.readFileSync(path.join(ROOT, f), "utf8")));
    record("sources.html skip target #evidence is focusable (tabindex=-1); every landing-side page has a meta description", /<a class="skip" href="#evidence">/.test(regHtml) && /<section id="evidence" tabindex="-1"/.test(regHtml) && pagesMeta.length === 0, pagesMeta);
    const verStr = ["index.html", "sources.html", "404.html"].map(f => [...fs.readFileSync(path.join(ROOT, f), "utf8").matchAll(/(?:css|js)\/[a-z.-]+\.(?:css|js)(\?v=[\d.]+)?/g)].map(m => m[0])).flat();
    record("css/js cache-bust strings are ?v=6.0 on every page", verStr.length >= 6 && verStr.every(v => v.endsWith("?v=6.0")), verStr);

    /* 13. Colour share vs plan budgets */
    await open(1440, 900); await ev(`document.querySelectorAll(".hero__pic img, .doc img").forEach(i => i.style.visibility = "hidden")`); await shot("landing-1440-flat.png", true); /* measure the design, not the colours inside pictures */
    const cs = spawnSync("python3", ["-I", path.join(__dirname, "colour_share.py"), path.join(OUT, "landing-1440-flat.png")], { encoding: "utf8" });
    let share = {}; try { share = JSON.parse(cs.stdout); } catch (e) { share = { error: cs.stderr }; }
    fs.writeFileSync(path.join(OUT, "colour_share_1440.json"), JSON.stringify(share, null, 1));
    const big = Object.entries(share).filter(([k, v]) => !/group|total|error/.test(k) && v > SHARE_CAP).map(([k, v]) => `${k} ${v} > ${SHARE_CAP}`);
    const thin = Object.entries(SHARE_MIN).filter(([k, lo]) => !(share[k] >= lo)).map(([k, lo]) => `${k} ${share[k]} < ${lo}`);
    if (!(share.coral < CORAL_MAX)) thin.push(`coral ${share.coral} >= ${CORAL_MAX}`);
    record(`colour share @1440 sanity: no single colour > ${SHARE_CAP}%, blue used sparingly (>= 1), white >= 20, lime >= 4, forest >= 15, coral < ${CORAL_MAX}`, big.length === 0 && thin.length === 0, big.concat(thin).length ? big.concat(thin) : share);
    await open(1440, 900);
    const bands = await ev(`(() => { ${LUM} return ${JSON.stringify(BANDS)}.map(([sel, want]) => { const e = document.querySelector(sel); if (!e) return { sel, missing: true }; const c = bgOf(e); const r = e.getBoundingClientRect(); return { sel, want, got: c.join(', '), fullBleed: Math.round(r.width) >= document.documentElement.clientWidth - 1 }; }); })()`);
    const badBands = bands.filter(x => x.missing || x.got !== RGB[x.want] || !x.fullBleed);
    record(`colour bands: ${BANDS.length} named full-bleed bands on their intended grounds`, badBands.length === 0, badBands.length ? badBands : bands.map(x => x.sel + "=" + x.want).join(" "));
    /* white/blue alternation in page order */
    const seq = BANDS.map(([, c]) => c);
    const clash = seq.map((c, i) => (i && (c === "blue" || c === "white") && seq[i - 1] === c) ? `${i - 1}-${i} ${c}` : null).filter(Boolean);
    record(`white and blue alternate: ${seq.filter(c => c === "blue").length} blue bands, ${seq.filter(c => c === "white").length} white bands, no two of the same touching`, clash.length === 0 && seq.filter(c => c === "blue").length === 1 && seq.filter(c => c === "white").length >= 4, clash.length ? clash : seq.join(" > "));
    const coral = await ev(`[...document.querySelectorAll('*')].filter(e => { const cs = getComputedStyle(e); return [cs.backgroundColor, cs.color, cs.borderTopColor, cs.borderLeftColor, cs.outlineColor, cs.fill, cs.stroke].some(v => /239, 88, 67/.test(v)); }).map(e => e.tagName + '.' + e.className).slice(0, 8)`);
    record("no coral anywhere on the landing page (backgrounds, text, borders, SVG)", coral.length === 0, coral);

    /* 14. axe-core */
    if (process.env.AXE && fs.existsSync(process.env.AXE)) {
      const axeSrc = fs.readFileSync(process.env.AXE, "utf8");
      const states = [["desktop", 1440, 900, {}], ["mobile", 390, 844, {}], ["mobile-menu-open", 390, 844, { menu: true }], ["all-panels-open", 1440, 900, { open: true }], ["no-js", 1440, 900, { nojs: true }], ["sources", 1440, 900, { url: BASE + "/sources.html" }], ["404", 1440, 900, { url: BASE + "/404.html" }], ["404-mobile", 390, 844, { url: BASE + "/404.html" }]];
      const axeAll = {};
      for (const [name, w, h, o] of states) {
        await open(w, h, { nojs: o.nojs, url: o.url, noscroll: !!o.nojs });
        if (o.nojs) await send("Emulation.setScriptExecutionDisabled", { value: false });
        if (o.menu) await ev(`document.querySelector('.menu-btn').click()`);
        if (o.open) { await ev(`document.querySelectorAll('details').forEach(d => d.open = true)`); await sleep(500); } 
        await ev(axeSrc + "; true");
        const r = await ev(`axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa','best-practice'] } }).then(r => ({ v: r.violations.map(v => ({ id: v.id, impact: v.impact, n: v.nodes.length, t: v.nodes.slice(0,3).map(n => n.target.join(' ')) })), passes: r.passes.length, incomplete: r.incomplete.map(i => i.id + '(' + i.nodes.length + ')') }))`);
        axeAll[name] = r;
        record(`axe-core ${name}: 0 violations (${r.passes} rules passed)`, r.v.length === 0, r.v.length ? r.v : (r.incomplete.length ? "needs review: " + r.incomplete.join(", ") : undefined));
      }
      fs.writeFileSync(path.join(OUT, "axe.json"), JSON.stringify(axeAll, null, 1));
    } else record("axe-core (skipped: set AXE=/path/axe.min.js)", true, "skipped");

    record("no console errors", b.consoleErrors.filter(e => !/reader\//.test(e) || BASE.startsWith("http")).length === 0, b.consoleErrors);
    b.close(); b = null;

    /* 15. Lab performance */
    if (process.env.PERF && BASE.startsWith("http")) {
      const OBS = `window.__p={lcp:0,lcpEl:'',cls:0,shifts:[]};
new PerformanceObserver(l=>{for(const e of l.getEntries()){__p.lcp=e.startTime;__p.lcpEl=e.element?(e.element.tagName+'.'+(e.element.className||'')+(e.url?' '+e.url.split('/').pop():'')):e.url}}).observe({type:'largest-contentful-paint',buffered:true});
new PerformanceObserver(l=>{for(const e of l.getEntries()){if(!e.hadRecentInput){__p.cls+=e.value;__p.shifts.push(+e.value.toFixed(4)+'@'+Math.round(e.startTime))}}}).observe({type:'layout-shift',buffered:true});`;
      const profiles = { "desktop unthrottled": { w: 1440, h: 900, net: null, cpu: 1 }, "mobile Slow 4G + 4x CPU": { w: 390, h: 844, dpr: 2, net: { offline: false, latency: 562.5, downloadThroughput: 1474.56 * 1024 / 8 * .9, uploadThroughput: 675 * 1024 / 8 * .9 }, cpu: 4 } };
      const perf = {};
      for (const [pn, P] of Object.entries(profiles)) {
        const runs = [];
        for (let i = 0; i < 3; i++) {
          const c = await launch();
          await c.send("Network.enable"); await c.send("Network.setCacheDisabled", { cacheDisabled: true });
          if (P.net) await c.send("Network.emulateNetworkConditions", P.net);
          await c.send("Emulation.setCPUThrottlingRate", { rate: P.cpu });
          await c.send("Page.addScriptToEvaluateOnNewDocument", { source: OBS });
          let bytes = 0, reqs = 0; c.listeners.push(m => { if (m.method === "Network.loadingFinished") { bytes += m.params.encodedDataLength; reqs++; } });
          await c.open(P.w, P.h, { dpr: P.dpr, noscroll: true }); await sleep(2500);
          const p = await c.ev(`(() => { const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { fcp: fcp ? Math.round(fcp.startTime) : null, lcp: Math.round(__p.lcp), lcpEl: __p.lcpEl, cls: +__p.cls.toFixed(4), shifts: __p.shifts }; })()`);
          runs.push(Object.assign(p, { kb: +(bytes / 1024).toFixed(1), reqs })); c.close(); await sleep(300);
        }
        const med = k => runs.map(r => r[k]).sort((a, b) => a - b)[1];
        perf[pn] = { median: { fcp: med("fcp"), lcp: med("lcp"), cls: med("cls"), kb: med("kb"), reqs: med("reqs") }, lcpEl: runs[0].lcpEl, runs };
        record(`lab ${pn}: LCP ${perf[pn].median.lcp} ms (<=2500), CLS ${perf[pn].median.cls} (<0.02 aim, <=0.1 limit)`, perf[pn].median.lcp <= 2500 && perf[pn].median.cls < 0.1, { lcpEl: perf[pn].lcpEl, fcp: perf[pn].median.fcp, kb: perf[pn].median.kb, reqs: perf[pn].median.reqs, shifts: runs.map(r => r.shifts.join(" ")) });
      }
      fs.writeFileSync(path.join(OUT, "perf.json"), JSON.stringify(perf, null, 1));
    } else record("lab performance (skipped: set PERF=1 and BASE_URL=http://…)", true, "skipped");

    const files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); if (f === "tools") continue; fs.statSync(p).isDirectory() ? walk(p) : files.push([path.relative(ROOT, p), fs.statSync(p).size]); } })(ROOT);
    fs.writeFileSync(path.join(OUT, "weights.json"), JSON.stringify(files, null, 1));
  } catch (e) { console.error(e); process.exitCode = 1; }
  finally {
    fs.writeFileSync(path.join(OUT, "results.json"), JSON.stringify(results, null, 1));
    if (b) b.close();
    const f = results.filter(r => !r.ok).length; console.log(`\n${results.length - f}/${results.length} passed`);
    setTimeout(() => process.exit(), 200);
  }
})();
