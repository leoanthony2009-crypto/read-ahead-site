#!/usr/bin/env node
/* Per-page reader screenshots for review: 1440 single, fit, spread and spread with Fit page; 390/320 first screen; 1024 and 768 single; 390 and 320 reflow
 * (each page scrolled into view, plus one full-length capture). Usage: node tools/shots_pages.js [outdir] */
"use strict";
const path = require("path"), fs = require("fs");
const { launch } = require("./cdp");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.resolve(process.argv[2] || path.join(ROOT, "qa", "pages"));
fs.mkdirSync(OUT, { recursive: true });
const U = "file://" + path.join(ROOT, "index.html");
(async () => {
  const b = await launch();
  try {
    for (let p = 1; p <= 7; p++) {
      await b.open(U + "?view=single&fit=0#page-" + p, 1440, 900, { wait: 450 });
      await b.shot(path.join(OUT, `1440-single-p${p}.png`));
      await b.open(U + "?view=single&fit=1#page-" + p, 1440, 900, { wait: 450 });
      await b.shot(path.join(OUT, `1440-fit-p${p}.png`));
      for (const [w, h] of [[1024, 768], [768, 1024]]) {
        await b.open(U + "?view=single&fit=0#page-" + p, w, h, { wait: 450 });
        await b.shot(path.join(OUT, `${w}-single-p${p}.png`));
      }
      for (const [w, h] of [[390, 844], [320, 720]]) {
        await b.open(U + "#page-" + p, w, h, { wait: 450 });
        await b.shot(path.join(OUT, `${w}-p${p}.png`));
      }
    }
    for (const p of [1, 2, 4, 6]) {
      await b.open(U + "?view=spread&fit=0#page-" + p, 1440, 900, { wait: 450 });
      await b.shot(path.join(OUT, `1440-spread-p${p}.png`));
      await b.open(U + "?view=spread&fit=1#page-" + p, 1440, 900, { wait: 450 });   // v4.2 (O-d): spreads with Fit page
      await b.shot(path.join(OUT, `1440-spread-fit-p${p}.png`));
    }
    for (const [w, h] of [[390, 844], [320, 720]]) {   // v4.2 (O-e): the first screen on a phone (reader bar + cover)
      await b.open(U, w, h, { wait: 450 });
      await b.shot(path.join(OUT, `${w}-fold.png`));
    }
    for (const [w, h] of [[390, 844], [320, 720]]) {
      await b.open(U, w, h, { wait: 450 });
      await b.shot(path.join(OUT, `${w}-full.png`), true);
    }
    console.log("page screenshots in " + OUT);
  } finally { b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
