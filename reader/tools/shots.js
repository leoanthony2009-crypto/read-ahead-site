#!/usr/bin/env node
/* Reader screenshots at 320/390/768/1024/1440 (viewport and full page). Usage: node tools/shots.js [outdir] */
"use strict";
const path = require("path"), fs = require("fs");
const { launch } = require("./cdp");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.resolve(process.argv[2] || path.join(ROOT, "qa", "shots"));
fs.mkdirSync(OUT, { recursive: true });
const U = "file://" + path.join(ROOT, "index.html");
(async () => {
  const b = await launch();
  try {
    const set = [[320, 720], [390, 844], [768, 1024], [1024, 768], [1440, 900]];
    for (const [w, h] of set) {
      await b.open(U + "?view=single#page-1", w, h, { wait: 500 });
      await b.shot(path.join(OUT, `reader-${w}-top.png`));
      if (w < 760) {
        await b.shot(path.join(OUT, `reader-${w}-full.png`), true);
      } else {
        await b.open(U + "?view=single#page-3", w, h, { wait: 500 });
        await b.shot(path.join(OUT, `reader-${w}-page3.png`));
      }
    }
    await b.open(U + "?view=spread#page-4", 1440, 900, { wait: 500 });
    await b.shot(path.join(OUT, "reader-1440-spread-4-5.png"));
    await b.open(U + "?view=spread#page-1", 1440, 900, { wait: 500 });
    await b.evalJS('document.getElementById("contentsBtn").click()'); await b.sleep(200);
    await b.shot(path.join(OUT, "reader-1440-contents.png"));
    await b.open(U + "#page-6", 390, 844, { wait: 500 });
    await b.shot(path.join(OUT, "reader-390-deeplink-page6.png"));
    console.log("screenshots in " + OUT);
  } finally { b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
