#!/usr/bin/env node
/* READ AHEAD. security check (v4.4). No npm packages (Node 22+, Chrome).
 *  1. Static scan of every HTML page in the site: no inline <script> (only src=), no on* event-handler attributes,
 *     no style="" attributes or <style> blocks, no javascript: URLs, no http:// loads, every target="_blank" has
 *     rel="noopener noreferrer", no eval / new Function / document.write / string timers in site JS, and
 *     innerHTML only in reader/js/charts.js (fed by js/data.js constants, never by the URL).
 *  2. vercel.json sends the same headers as _headers for every page and file type.
 *  3. A small static server that APPLIES _headers (python http.server ignores them) serves the site; Chrome loads
 *     landing, sources and 404 (1440 and 390), the reader (single, spreads, Fit page, 390) and reader/sources, and the
 *     check asserts: the headers arrive; zero CSP violations (securitypolicyviolation events and "Refused to" log
 *     entries); zero console errors or exceptions; the reader turns pages; the charts and figure geometry render;
 *     the landing menu opens; hostile URL hashes/parameters and a poisoned sessionStorage value do nothing; the
 *     "Download PDF" link is same-origin and the PDF is served as application/pdf.
 * Usage: SITE_ROOT=/tmp/bloom_work/v4/site node landing_docs/tools/csp_check.js        Exit 1 on any failure. */
"use strict";
const fs = require("fs"), path = require("path"), http = require("http");
const SITE = path.resolve(process.env.SITE_ROOT || "/tmp/bloom_work/v4/site");
const { launch, sleep } = require(path.resolve(__dirname, "../../reader/tools/cdp.js"));
let pass = 0, fail = 0;
const rec = (name, ok, info) => { ok ? pass++ : fail++; console.log((ok ? "PASS  " : "FAIL  ") + name + (ok || info === undefined ? "" : "  " + JSON.stringify(info).slice(0, 600))); };
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
const files = walk(SITE), rel = f => "/" + path.relative(SITE, f).split(path.sep).join("/");

/* ---------- 1. static scan ---------- */
for (const f of files.filter(f => f.endsWith(".html"))) {
  const h = fs.readFileSync(f, "utf8"), n = rel(f);
  rec(`${n}: no inline <script> (every script has src)`, !/<script(?![^>]*\ssrc=)[^>]*>/i.test(h), h.match(/<script(?![^>]*\ssrc=)[^>]*>/i));
  rec(`${n}: no inline event handlers (on*=)`, !/<[a-z][^>]*\son[a-z]+\s*=/i.test(h), h.match(/<[a-z][^>]*\son[a-z]+\s*=[^>]{0,40}/i));
  rec(`${n}: no style="" attributes or <style> blocks`, !/\sstyle\s*=|<style[\s>]/i.test(h), h.match(/.{0,40}(\sstyle\s*=|<style).{0,40}/i));
  rec(`${n}: no javascript: URLs`, !/javascript:/i.test(h));
  rec(`${n}: no http:// resource loads (src/srcset/link href)`, !/<(?:img|script|source|link|iframe|embed|object)[^>]*\s(?:src|srcset|href)="http:/i.test(h));
  rec(`${n}: no off-site resource loads (only links leave the site)`, !/<(?:img|script|source|link|iframe|embed|object|audio|video)[^>]*\s(?:src|srcset|href)="(?:https?:)?\/\//i.test(h));
  const blank = h.match(/<a\s[^>]*target="_blank"[^>]*>/g) || [], bad = blank.filter(a => !/rel="[^"]*\bnoopener\b[^"]*\bnoreferrer\b|rel="[^"]*\bnoreferrer\b[^"]*\bnoopener\b/.test(a));
  rec(`${n}: every target="_blank" (${blank.length}) has rel="noopener noreferrer"`, bad.length === 0, bad.slice(0, 2));
  rec(`${n}: no <iframe>, <object>, <embed> or <base>`, !/<(iframe|object|embed|base)[\s>]/i.test(h));
  const forms = h.match(/<form[^>]*>/gi) || [];
  rec(`${n}: ${n === "/reviewers.html" ? "one form, the feedback form, sent to this site only, with a spam trap" : "no form"}`,
    n === "/reviewers.html" ? forms.length === 1 && /action="\/thank-you\.html"/.test(forms[0]) && /data-netlify="true"/.test(forms[0]) && /data-netlify-honeypot="website"/.test(forms[0]) && /name="website"/.test(h) : !forms.length, forms);
}
/* Bootstrap is shipped exactly as published (bootstrap@5.3.9 dist/js/bootstrap.min.js), so it is pinned by its hash instead of
   being read line by line. Only its Collapse is used, on the phone menu, with no HTML passed to it. */
const BOOTSTRAP = "aecf7c4f6420b9362bcac4b723f20b617835b9f2dc5b07b1e95a63000e2ceb6c";
const sha = f => require("crypto").createHash("sha256").update(fs.readFileSync(f)).digest("hex");
rec("/js/bootstrap.min.js is the unmodified Bootstrap 5.3.9 file, with its licence beside it",
  sha(path.join(SITE, "js/bootstrap.min.js")) === BOOTSTRAP && /MIT License/.test(fs.readFileSync(path.join(SITE, "LICENSE-bootstrap.txt"), "utf8")));
for (const f of files.filter(f => f.endsWith(".css"))) {
  const c = fs.readFileSync(f, "utf8");
  rec(`${rel(f)}: no data: or off-site url() (the policy would refuse it)`, !/url\(\s*["']?(?:data:|https?:|\/\/)/i.test(c));
}
for (const f of files.filter(f => f.endsWith(".js") && rel(f) !== "/js/bootstrap.min.js")) {
  const j = fs.readFileSync(f, "utf8"), n = rel(f);
  rec(`${n}: no eval / new Function / document.write / string timers / insertAdjacentHTML / outerHTML`, !/\beval\s*\(|new\s+Function\s*\(|document\.write|set(?:Timeout|Interval)\s*\(\s*["'`]|insertAdjacentHTML|outerHTML/.test(j));
  const ih = (j.match(/\.innerHTML\s*=/g) || []).length;
  rec(`${n}: innerHTML only where the data is static (reader/js/charts.js)`, ih === 0 || n === "/reader/js/charts.js", ih);
  rec(`${n}: no setAttribute("style") / cssText (would need 'unsafe-inline')`, !/setAttribute\(\s*["']style|cssText/.test(j));
  rec(`${n}: no network calls (fetch, XHR, WebSocket, sendBeacon)`, !/\bfetch\s*\(|XMLHttpRequest|WebSocket|sendBeacon|EventSource/.test(j));
}
rec("no source maps, Markdown, tools, backups or dotfiles in the deployable folder (_headers, robots.txt allowed)",
  !files.some(f => /\.(md|map|py|sh|bak|orig|tmp|log)$|\/(tools|qa|data|node_modules)\/|\/\.[^/]+$/.test(rel(f))), files.map(rel).filter(f => /\.(md|map|py|sh|bak|orig|tmp|log)$|\/(tools|qa|data)\/|\/\.[^/]+$/.test(f)));

/* ---------- 2. _headers parsing, and vercel.json parity ---------- */
function parseHeaders(txt) {
  const rules = []; let cur = null;
  for (const line of txt.split("\n")) {
    if (!line.trim() || line.trim().startsWith("#")) continue;
    if (line.startsWith("/")) { cur = { path: line.trim(), h: [] }; rules.push(cur); continue; }
    const i = line.indexOf(":"); if (cur && i > 0) cur.h.push([line.slice(0, i).trim(), line.slice(i + 1).trim()]);
  }
  return rules;
}
const RULES = parseHeaders(fs.readFileSync(path.join(SITE, "_headers"), "utf8"));
// Netlify matching: "/x/*" matches "/x/" and everything under it; otherwise an exact path (trailing slash ignored).
const netlifyMatch = (pat, p) => pat.endsWith("/*") ? p.startsWith(pat.slice(0, -1)) || p === pat.slice(0, -2) : p.replace(/\/$/, "") === pat.replace(/\/$/, "");
function headersFor(p) {
  const out = {};
  for (const r of RULES) if (netlifyMatch(r.path, p)) for (const [k, v] of r.h) { const key = k.toLowerCase(); out[key] = out[key] && out[key] !== v ? out[key] + ", " + v : v; }
  return out;
}
const vercel = JSON.parse(fs.readFileSync(path.join(SITE, "vercel.json"), "utf8"));
function vercelFor(p) {
  const out = {};
  for (const r of vercel.headers) if (new RegExp("^" + r.source + "$").test(p)) for (const { key, value } of r.headers) out[key.toLowerCase()] = value;
  return out;
}
const SAMPLE = ["/", "/index.html", "/sources.html", "/reviewers.html", "/thank-you.html", "/404.html", "/no-such-page", "/css/site.css", "/js/site.js", "/js/bootstrap.min.js", "/css/bootstrap-subset.css", "/assets/photos/girl-reading.jpg", "/assets/brand/favicon.svg",
  "/reader", "/reader/", "/reader/index.html", "/reader/sources.html", "/reader/js/reader.js", "/reader/assets/fonts/noto-sans-latin-400-normal.woff2",
  "/reader/Bloom_Reading_Futures_2030_Prospectus.pdf", "/pilot/READ_AHEAD_Pilot_Summary.pdf", "/pilot/READ_AHEAD_Pilot_Programme.pdf", "/robots.txt"];
for (const p of SAMPLE) {
  const a = headersFor(p), b = vercelFor(p);
  rec(`vercel.json sends the same headers as _headers for ${p}`, JSON.stringify(Object.entries(a).sort()) === JSON.stringify(Object.entries(b).sort()), { netlify: a, vercel: b });
}
const CSP = headersFor("/")["content-security-policy"] || "";
const dir = n => (CSP.split(";").map(s => s.trim()).find(s => s.split(/\s+/)[0] === n) || "").split(/\s+/).slice(1).join(" ");
rec("CSP: default-src 'none'; script-src and style-src 'self' only (no 'unsafe-inline', no 'unsafe-eval', no hashes, no hosts)",
  dir("default-src") === "'none'" && dir("script-src") === "'self'" && dir("style-src") === "'self'", CSP);
rec("CSP: object-src 'none', base-uri 'none', form-action 'self', frame-ancestors 'none', upgrade-insecure-requests",
  dir("object-src") === "'none'" && dir("base-uri") === "'none'" && dir("form-action") === "'self'" && dir("frame-ancestors") === "'none'" && /(^|;\s*)upgrade-insecure-requests(\s*;|$)/.test(CSP), CSP);

/* ---------- 3. a static server that applies _headers ---------- */
const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css; charset=utf-8", ".js": "text/javascript; charset=utf-8", ".svg": "image/svg+xml",
  ".png": "image/png", ".jpg": "image/jpeg", ".webp": "image/webp", ".woff2": "font/woff2", ".pdf": "application/pdf", ".txt": "text/plain; charset=utf-8", ".json": "application/json" };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://x"), p = decodeURIComponent(url.pathname);
  let f = path.join(SITE, p), status = 200;
  if (!f.startsWith(SITE)) { res.writeHead(400); return res.end(); }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, "index.html");
  else if (!fs.existsSync(f) && fs.existsSync(f + ".html")) f = f + ".html";       // Netlify pretty URLs
  if (!fs.existsSync(f) || path.basename(f) === "_headers") { f = path.join(SITE, "404.html"); status = 404; }
  const h = Object.assign({ "Content-Type": TYPES[path.extname(f)] || "application/octet-stream" }, headersFor(p));
  res.writeHead(status, h); res.end(req.method === "HEAD" ? undefined : fs.readFileSync(f));
});

(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const BASE = "http://127.0.0.1:" + server.address().port;
  // Header arrival over HTTP
  for (const p of ["/", "/sources.html", "/reviewers.html", "/no-such-page", "/reader/index.html", "/reader/Bloom_Reading_Futures_2030_Prospectus.pdf", "/pilot/READ_AHEAD_Pilot_Programme.pdf"]) {
    const r = await fetch(BASE + p);
    const need = ["content-security-policy", "strict-transport-security", "x-frame-options", "x-content-type-options", "referrer-policy", "permissions-policy", "cross-origin-opener-policy", "cross-origin-resource-policy"];
    const miss = need.filter(k => !r.headers.get(k));
    rec(`HTTP ${p}: all eight security headers sent (status ${r.status})`, !miss.length, miss);
    if (/^\/(reader|pilot)/.test(p)) rec(`HTTP ${p}: X-Robots-Tag noindex`, /noindex/.test(r.headers.get("x-robots-tag") || ""));
    if (p.endsWith(".pdf")) rec(`HTTP ${p}: served as application/pdf, ${Math.round(+r.headers.get("content-length") / 1024)} KB`, r.status === 200 && r.headers.get("content-type") === "application/pdf");
  }

  const b = await launch();
  const log = [];
  b.on(m => {
    if (m.method === "Log.entryAdded") log.push({ kind: "log", level: m.params.entry.level, source: m.params.entry.source, text: m.params.entry.text, url: m.params.entry.url });
    if (m.method === "Runtime.consoleAPICalled" && (m.params.type === "error" || m.params.type === "warning" || m.params.type === "assert")) log.push({ kind: "console", level: m.params.type, text: m.params.args.map(a => a.value || a.description).join(" ") });
    if (m.method === "Runtime.exceptionThrown") log.push({ kind: "exception", level: "error", text: (m.params.exceptionDetails.exception || {}).description || m.params.exceptionDetails.text });
    if (m.method === "Page.javascriptDialogOpening") { log.push({ kind: "dialog", level: "error", text: m.params.message }); b.send("Page.handleJavaScriptDialog", { accept: true }).catch(() => {}); }
  });
  await b.send("Log.enable");
  // Count CSP violations in the page itself (CDP-injected scripts are not subject to the page's CSP).
  await b.send("Page.addScriptToEvaluateOnNewDocument", { source: 'window.__csp=[];document.addEventListener("securitypolicyviolation",e=>window.__csp.push(e.violatedDirective+" "+e.blockedURI+" "+(e.sourceFile||"")+":"+e.lineNumber));' });

  async function visit(name, url, w, h, check, expect404) {
    log.length = 0;
    await b.open(BASE + url, w, h, { wait: 500 });
    const viol = await b.evalJS("window.__csp || []");
    if (check) await check();
    await sleep(150);
    const refused = log.filter(l => /Refused to|Content Security Policy|Content-Security-Policy|Permissions-Policy|Permissions policy/i.test(l.text));
    // The 404 page's own document arrives with status 404, which Chrome logs as a network error: that one is expected.
    const errors = log.filter(l => l.level === "error" && !(expect404 && l.source === "network" && /status of 404/.test(l.text) && l.url === BASE + url));
    rec(`${name}: zero CSP violations (securitypolicyviolation events and "Refused to" log entries)`, viol.length === 0 && refused.length === 0, { viol, refused });
    rec(`${name}: zero console errors, exceptions or dialogs`, errors.length === 0, errors);
  }

  await visit("landing 1440", "/", 1440, 900, async () => {
    rec("landing 1440: stylesheet, fonts and images applied (html.js set by js/boot.js, webfont loaded, cover image decoded)",
      await b.evalJS('document.documentElement.classList.contains("js") && document.fonts.check("700 16px \\"Noto Sans\\"") && [...document.images].filter(i=>i.loading!=="lazy").every(i=>i.complete&&i.naturalWidth>0) && getComputedStyle(document.body).fontFamily.includes("Noto")'));
    rec("landing 1440: footer carries the copyright line", await b.evalJS('/© 2026 W\\. Gopaul\\. All rights reserved\\./.test(document.querySelector("footer").textContent)'));
    rec("landing: the Download/Board prospectus links are same-origin", await b.evalJS('[...document.querySelectorAll("a[href*=\\"reader/\\"]")].every(a=>new URL(a.href).origin===location.origin)'));
  });
  await visit("landing 390 (menu)", "/", 390, 844, async () => {
    await b.evalJS('document.querySelector(".menu-btn").click()'); await sleep(600);
    rec("landing 390: menu opens (Bootstrap Collapse runs under the CSP)", await b.evalJS('document.querySelector(".menu-btn").getAttribute("aria-expanded")==="true" && document.getElementById("site-nav").classList.contains("show")'));
  });
  await visit("sources 1440", "/sources.html", 1440, 900, async () => {
    rec("sources: footer carries the copyright line", await b.evalJS('/© 2026 W\\. Gopaul\\. All rights reserved\\./.test(document.querySelector("footer").textContent)'));
  });
  await visit("reviewers 390 (feedback form)", "/reviewers.html", 390, 844, async () => {
    rec("reviewers: Documents tab first, form hidden", await b.evalJS('!document.getElementById("documents").hidden && document.getElementById("feedback").hidden'));
    await b.evalJS('document.getElementById("tab-feedback").click()'); await sleep(200);
    rec("reviewers: the Give feedback tab shows the form", await b.evalJS('document.getElementById("documents").hidden && !document.getElementById("feedback").hidden && document.getElementById("tab-feedback").getAttribute("aria-selected")==="true"'));
    rec("reviewers: five ratings of 1 to 5 or not enough information, two open questions", await b.evalJS('document.querySelectorAll(".fb__rate").length===5 && [...document.querySelectorAll(".fb__rate")].every(f=>[...f.querySelectorAll("input")].map(i=>i.value).join()==="1,2,3,4,5,Not enough information") && document.querySelectorAll(".fb__form textarea").length===2'));
    await b.evalJS('document.getElementById("fb-role").selectedIndex=1');
    rec("reviewers: the form will not send without the ratings", await b.evalJS('!document.querySelector(".fb__form").checkValidity()'));
    await b.evalJS('document.querySelectorAll(".fb__rate").forEach((f,i)=>f.querySelectorAll("input")[i+1].click()); document.querySelector(".fb__send").click()'); await sleep(700);
    rec("reviewers: sending is allowed by the policy and lands on the thank-you page", await b.evalJS('location.pathname==="/thank-you.html" && /Your feedback has been sent/.test(document.body.textContent)'));
  });
  await visit("404 (unknown path)", "/no-such-page", 1440, 900, async () => {
    rec("404: page styled and footer carries the copyright line", await b.evalJS('document.body.classList.contains("notfound") && getComputedStyle(document.querySelector(".masthead")).backgroundColor!=="rgba(0, 0, 0, 0)" && /© 2026 W\\. Gopaul/.test(document.querySelector("footer").textContent)'));
  }, true);
  const figs = async name => {
    const f = await b.evalJS(`(()=>{const sw=getComputedStyle(document.querySelector(".src-row li.hl")).backgroundColor;
      return {boxes:document.querySelectorAll(".src-row li").length, sw, hb:[...document.querySelectorAll(".hbars .hb")].map(e=>getComputedStyle(e).width),
        x:getComputedStyle(document.querySelector(".treaties li.ty-1991")).getPropertyValue("--x").trim(), t:getComputedStyle(document.querySelector(".kb--t80")).getPropertyValue("--t").trim()}})()`);
    rec(`${name}: charts and figure geometry render (5 funding-source boxes, lime highlight, TTNLA bars, treaty and target positions from CSS)`,
      f.boxes === 5 && f.sw === "rgb(217, 246, 83)" && f.hb.length === 3 && f.hb.every(w => parseFloat(w) > 0) && f.x === "61.33%" && f.t === "80%", f);
  };
  await visit("reader single 1440", "/reader/index.html", 1440, 900, async () => {
    rec("reader: --s0 scale set by js/boot.js before paint, html.js", await b.evalJS('document.documentElement.classList.contains("js") && +getComputedStyle(document.documentElement).getPropertyValue("--s0") > 0'));
    await b.key("ArrowRight", "ArrowRight", 39); await sleep(400);
    rec("reader single: ArrowRight turns to page 2 (#page-2, page 2 visible)", await b.evalJS('location.hash==="#page-2" && !document.querySelector("[data-frame=\\"2\\"]").hidden && document.querySelector("[data-frame=\\"1\\"]").hidden'));
    await b.evalJS('document.getElementById("next").click()'); await sleep(400);
    rec("reader single: Next button turns to page 3", await b.evalJS('location.hash==="#page-3"'));
    await figs("reader single");
    rec("reader: Download PDF link is same-origin and points at the PDF", await b.evalJS('[...document.querySelectorAll("a[download]")].length>0 && [...document.querySelectorAll("a[download]")].every(a=>new URL(a.href).origin===location.origin && /Bloom_Reading_Futures_2030_Prospectus\\.pdf$/.test(a.pathname))'));
    rec("reader: footer carries the copyright line", await b.evalJS('/© 2026 The Bloom Foundation\\. All rights reserved\\./.test(document.querySelector(".rfoot").textContent)'));
  });
  await visit("reader spreads 1440", "/reader/index.html?view=spread#page-4", 1440, 900, async () => {
    rec("reader spreads: pages 4 and 5 shown side by side", await b.evalJS('(()=>{const a=document.getElementById("page-4").getBoundingClientRect(),c=document.getElementById("page-5").getBoundingClientRect();return !document.querySelector("[data-frame=\\"5\\"]").hidden && Math.abs(a.top-c.top)<2 && c.left>a.left})()'));
    await b.key("ArrowRight", "ArrowRight", 39); await sleep(400);
    rec("reader spreads: ArrowRight turns to pages 6–7", await b.evalJS('!document.querySelector("[data-frame=\\"6\\"]").hidden && !document.querySelector("[data-frame=\\"7\\"]").hidden'));
    await figs("reader spreads");
  });
  await visit("reader Fit page 1440×900", "/reader/index.html?fit=1", 1440, 900, async () => {
    rec("reader Fit page: whole page in view", await b.evalJS('document.documentElement.classList.contains("is-fit") && document.getElementById("page-1").getBoundingClientRect().bottom<=901'));
  });
  await visit("reader 390", "/reader/index.html", 390, 844, async () => {
    rec("reader 390: narrow reflow", await b.evalJS('document.documentElement.classList.contains("is-narrow") && document.documentElement.scrollWidth<=390'));
    await b.evalJS('document.getElementById("next").click()'); await sleep(400);
    rec("reader 390: Next turns to page 2", await b.evalJS('location.hash==="#page-2"'));
  });
  await visit("reader sources", "/reader/sources.html", 1440, 900, async () => {
    rec("reader sources: footer carries the copyright line", await b.evalJS('/© 2026 The Bloom Foundation\\. All rights reserved\\./.test(document.querySelector("footer").textContent)'));
  });
  // Hostile input: the hash and ?view/?fit are parsed with anchored regular expressions and never written as HTML.
  await visit("reader with hostile hash and parameters", "/reader/index.html?view=%3Cimg%20src%3Dx%20onerror%3Dalert(1)%3E&fit=%22%3E%3Cscript%3Ealert(2)%3C/script%3E#page-%3Cimg%20src=x%20onerror=alert(3)%3E", 1440, 900, async () => {
    rec("reader hostile URL: no injected element, falls back to page 1", await b.evalJS('!document.querySelector("img[src=x], script:not([src])") && !document.querySelector("[data-frame=\\"1\\"]").hidden'));
  });
  await visit("reader sources with poisoned sessionStorage", "/reader/sources.html", 1440, 900, async () => {
    await b.evalJS('sessionStorage.setItem("readahead-page","javascript:alert(1)")'); await b.evalJS("location.reload()"); await sleep(900);
    rec("reader sources: a poisoned readahead-page value is ignored (Return link stays index.html)", await b.evalJS('document.getElementById("backLink").getAttribute("href")==="index.html"'));
    await b.evalJS('sessionStorage.setItem("readahead-page","5")'); await b.evalJS("location.reload()"); await sleep(900);
    rec("reader sources: a valid stored page (5) still sets the Return link", await b.evalJS('document.getElementById("backLink").getAttribute("href")==="index.html#page-5"'));
  });
  // The PDF opens in Chrome's built-in viewer under the same headers (CSP, X-Frame-Options DENY, CORP): the viewer's
  // extension frame and the plugin frame both load, and nothing is refused. (Chrome asks for /favicon.ico on a PDF; 404 is fine.)
  log.length = 0;
  await b.send("Page.navigate", { url: BASE + "/reader/Bloom_Reading_Futures_2030_Prospectus.pdf" }); await sleep(3000);
  const tg = (await b.send("Target.getTargets")).targetInfos.map(t => t.type + " " + t.url);
  const pdfRefused = log.filter(l => /Refused to|Content Security Policy|X-Frame-Options|blocked/i.test(l.text));
  rec("PDF opens in Chrome's viewer under the site headers (viewer frame and PDF frame load, nothing refused)",
    tg.some(t => /^iframe chrome-extension:\/\/mhjfbmdgcfjbbpaeojofohoefgiehjai\//.test(t)) && tg.some(t => /^iframe http.*\.pdf$/.test(t)) && !pdfRefused.length, { tg, pdfRefused });
  rec("PDF contentType is application/pdf", (await b.evalJS("document.contentType")) === "application/pdf");
  b.close(); server.close();
  console.log(`\ncsp_check: ${pass}/${pass + fail} checks passed`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.error(e); server.close(); process.exit(1); });
