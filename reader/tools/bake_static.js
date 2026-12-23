#!/usr/bin/env node
/* Bake the budget table rows and the funding-mix chart into index.html as static HTML, generated from
 * js/data.js by js/charts.js, so both read without JavaScript and in the PDF (a11y audit S2).
 * Content sits between <!--bake:budget--> … <!--/bake:budget--> and <!--bake:mix--> … <!--/bake:mix-->.
 * v4.4: the bars' widths, the label and leader positions and the swatch fills are CSS rules (C.figureCSS()) baked into
 * css/reader.css between the bake:figures comment markers, so the pages carry no style="" attributes (strict CSP).
 * Usage: node tools/bake_static.js [--check]   (--check: exit 1 if index.html is out of date) */
"use strict";
const fs = require("fs"), path = require("path");
const C = require(path.join(__dirname, "..", "js", "charts.js"));
const FILE = path.join(__dirname, "..", "index.html");
const html = fs.readFileSync(FILE, "utf8");
const want = { budget: C.budgetRows(), mix: C.mixChart() };
let out = html;
for (const k of Object.keys(want)) {
  const re = new RegExp("<!--bake:" + k + "-->[\\s\\S]*?<!--/bake:" + k + "-->");
  if (!re.test(out)) { console.error("bake marker missing: " + k); process.exit(1); }
  out = out.replace(re, "<!--bake:" + k + "-->" + want[k] + "<!--/bake:" + k + "-->");
}
const CSS_FILE = path.join(__dirname, "..", "css", "reader.css");
const css = fs.readFileSync(CSS_FILE, "utf8");
const cssRe = /\/\*bake:figures\*\/[\s\S]*?\/\*\/bake:figures\*\//;
if (!cssRe.test(css)) { console.error("bake marker missing in css/reader.css: figures"); process.exit(1); }
const cssOut = css.replace(cssRe, "/*bake:figures*/\n" + C.figureCSS() + "/*/bake:figures*/");
if (process.argv.includes("--check")) {
  const ok = out === html && cssOut === css;
  console.log(ok ? "bake: static budget rows, funding mix and figure CSS match js/data.js" : "bake: index.html or css/reader.css is OUT OF DATE (run node tools/bake_static.js)");
  process.exit(ok ? 0 : 1);
}
fs.writeFileSync(FILE, out);
fs.writeFileSync(CSS_FILE, cssOut);
console.log("bake: wrote static budget rows (" + (want.budget.match(/<tr/g) || []).length + ") and funding mix into index.html");
