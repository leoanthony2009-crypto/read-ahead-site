#!/usr/bin/env node
/* Build the seven-page A4 PDF from index.html via the Chrome DevTools Protocol (Page.printToPDF),
 * with a tagged structure tree (generateTaggedPDF) and a heading-based outline / bookmarks
 * (generateDocumentOutline). Usage: node tools/pdf.js [out.pdf] */
"use strict";
const path = require("path"), fs = require("fs");
const { launch } = require("./cdp");
const ROOT = path.resolve(__dirname, "..");
const OUT = path.resolve(process.argv[2] || path.join(ROOT, "Bloom_Reading_Futures_2030_Prospectus.pdf"));
(async () => {
  const b = await launch();
  try {
    // view=linear: all seven pages visible and in the accessibility tree (tags + bookmarks need that)
    await b.open("file://" + path.join(ROOT, "index.html") + "?view=linear", 1200, 1000, { media: "print", wait: 800 });
    const r = await b.send("Page.printToPDF", {
      printBackground: true, preferCSSPageSize: true, displayHeaderFooter: false,
      marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0,
      generateTaggedPDF: true, generateDocumentOutline: true
    });
    fs.writeFileSync(OUT, Buffer.from(r.data, "base64"));
    console.log("wrote " + OUT + " (" + Math.round(fs.statSync(OUT).size / 1024) + " KB)");
  } finally { b.close(); }
})().catch(e => { console.error(e); process.exit(1); });
