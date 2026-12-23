/* Print type audit (v4): smallest rendered text size per role on each A4 page (print media, ?print).
 * Roles and floors (pt), from the v4 improvement plan:
 *   body  11   prose and decisions (leads, body copy, board notes, resolutions, gate, model and pilot text)
 *   table 9.5  tables, figure captions and labels, chart text, margin notes (9pt absolute floor)
 *   note  9    the per-page Notes strip
 *   tag   8.5  source tags and keyword tags
 * Display type (> 14px) is ignored. v4.2: there are no exceptions any more; the p6 funding pathways and the p7
 * conflict-of-interest note (10pt until v4.1) are body text at 11pt, and a "no 10pt prose" check fails if any
 * body-role text, or either of those two blocks, is set below 11pt. Exit code 1 if any floor is broken.
 * Usage: node tools/type_audit.js */
"use strict";
const path = require("path");
const { launch } = require("./cdp");
const FLOOR = { body: 11, table: 9.5, note: 9, tag: 8.5 };
// Former 10pt exceptions (v4.1), now enforced at the 11pt body floor and checked by name (v4.2).
const WATCH = { ".path-list li": "p6 funding pathways", ".coi-note": "p7 conflict-of-interest note" };
(async () => {
  const b = await launch();
  try {
    await b.open("file://" + path.resolve(__dirname, "..", "index.html") + "?print", 1000, 1200, { media: "print", wait: 600 });
    const res = await b.evalJS(`(() => {
      const out = {}, worst = {}, watch = {}; let prose10 = 0;
      const TAG = "a.src, .pkw";
      const NOTE = ".page > .notes, .notes--cover, .notes--close";
      const WATCH = ${JSON.stringify(Object.keys(WATCH))};
      const SMALL = ".fig-k, .fig-cap, .fig-note, .bn-label, .pl, .ev, .gap-s, .mile, .arc-note, .tiers-note, .dash-cap, .kpi-head, .charter-k, .cv-kicker, .cv-top, .rh-sec, .st-all, .hz-note, .tn, .days, .proxy, .mix-no";
      const BODY = ".lead, .body-copy, .lai-col > p:last-child, .gap-b, .board-note > p:not(.bn-label), .decision li, .ph p:last-child, .innov-list li, .td, .kl, .outcomes-line, .stop, .charter-intro, .checks li, .pull--side footer, .board-note--cover p, .pmotto, .cv-desc, .fig-n--hero .l, .path-list li, .coi-note";
      document.querySelectorAll(".page").forEach(p => {
        const pg = p.getAttribute("data-page");
        const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT);
        let n; while ((n = w.nextNode())) {
          if (!n.textContent.trim()) continue;
          const el = n.parentElement; if (!el || el.closest(".vh")) continue;
          const r = el.getBoundingClientRect(); if (!r.width) continue;
          const cs = getComputedStyle(el); const px = parseFloat(cs.fontSize);
          if (cs.visibility === "hidden" || cs.display === "none") continue;
          let scale = 1; const svg = el.closest("svg"); if (svg && svg.viewBox && svg.viewBox.baseVal && svg.viewBox.baseVal.width) scale = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width;
          const pt = +(px * scale * 0.75).toFixed(2);
          if (px * scale > 14.8) continue;
          if (!el.closest(TAG)) WATCH.forEach(sel => { if (el.closest(sel)) { const k = pg + " " + sel; watch[k] = Math.min(watch[k] || 99, pt); } });
          const role = el.closest(TAG) ? "tag" : el.closest(NOTE) ? "note" : el.closest(SMALL) ? "table" : el.closest(BODY) ? "body" : "table";
          if (role === "body" && pt < 10.99) prose10++;
          const k = pg + ":" + role;
          if (!(k in out) || pt < out[k]) { out[k] = pt; worst[k] = (typeof el.className === "string" && el.className ? el.className : el.tagName) + " '" + n.textContent.trim().slice(0, 28) + "'"; }
        }
      });
      return { out, worst, watch, prose10 };
    })()`);
    const roles = ["body", "table", "note", "tag"]; let bad = 0; const min = {};
    for (let pg = 1; pg <= 7; pg++) {
      const row = roles.map(r => { const v = res.out[pg + ":" + r]; if (v === undefined) return r + " -"; if (!(r in min) || v < min[r]) min[r] = v; const f = v < FLOOR[r] - 0.01; if (f) bad++; return r + " " + v + "pt" + (f ? " FAIL(" + res.worst[pg + ":" + r] + ")" : ""); });
      console.log("p" + pg + "  " + row.join("  |  "));
    }
    console.log("MIN  " + roles.map(r => r + " " + min[r] + "pt").join("  |  ") + "   floors: " + JSON.stringify(FLOOR));
    const want = Object.keys(WATCH).length; let seen = 0;
    for (const [k, v] of Object.entries(res.watch)) { seen++; const ok = v >= 10.99; if (!ok) bad++; console.log((ok ? "PASS" : "FAIL") + "  p" + k + " (" + WATCH[k.split(" ").slice(1).join(" ")] + "): " + v + "pt, floor 11pt"); }
    if (seen < want) { bad++; console.log("FAIL  former 10pt blocks not all found (" + seen + "/" + want + ")"); }
    if (res.prose10) bad++;
    console.log((res.prose10 ? "FAIL" : "PASS") + "  no 10pt prose: " + res.prose10 + " body-text runs below 11pt");
    console.log(bad ? "type audit: " + bad + " FAIL" : "type audit: PASS");
    process.exitCode = bad ? 1 : 0;
  } finally { b.close(); }
})();
