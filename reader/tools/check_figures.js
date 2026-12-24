#!/usr/bin/env node
/* Checks the figures in the prospectus, and that nothing public carries a cost.
 * Usage: node tools/check_figures.js   (exit 1 on any failure)
 *  1. every [data-fig] fallback in index.html equals js/data.js, and the pilot is one class in each of two schools;
 *  2. no money amount, budget share or old six-school wording in index.html, js/, css/ or the PDF (needs pdftotext);
 *  3. the source tags are the fact-checked set. */
"use strict";
const fs = require("fs"), path = require("path"), { execFileSync } = require("child_process");
const ROOT = path.join(__dirname, ".."), D = require(path.join(ROOT, "js", "data.js"));
let failures = 0;
const check = (name, actual, expected) => { const ok = actual === expected; if (!ok) failures++; console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${actual}${ok ? "" : ` (expected ${expected})`}`); };
const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), F = D.figures();
check("Pilot pupils: 2 schools x 1 class x 30", F.pupils, "60");
for (const m of html.matchAll(/data-fig="(\w+)">([^<]*)</g)) check(`fallback [data-fig=${m[1]}]`, m[2], F[m[1]]);

const BANNED = [["TT$ amount", /TT\$/], ["former budget or funding figure", /632,?500|722,?500|744,?700|90,000|312,?000|250,?000|3,514|39\.5|49\.3/],
  ["individual pay", /salar/i], ["six-school wording", /six[- ]school|180 pupils/i]];
const files = ["index.html", ...["js", "css"].flatMap(d => fs.readdirSync(path.join(ROOT, d)).map(f => d + "/" + f))];
for (const f of files) for (const [name, re] of BANNED) check(`${f}: no ${name}`, re.test(fs.readFileSync(path.join(ROOT, f), "utf8")), false);
const pdf = execFileSync("pdftotext", [path.join(ROOT, "Bloom_Reading_Futures_2030_Prospectus.pdf"), "-"], { encoding: "utf8" }).replace(/\s+/g, " ");
for (const [name, re] of BANNED) check(`PDF: no ${name}`, re.test(pdf), false);
check("PDF: one class in each of two schools", /one class in each of two schools/.test(pdf), true);
check("PDF: from September 2027", /from September 2027/.test(pdf), true);

const REF_TAGS = "B01 B02 E01 E02 E02 E04 E08 E11 E14 E15 E21 E23 E27 E35 E35 E35 F01 F02 F03 F08 F09 R01 R02 R03 R04 R06 R07 R09 R10 R11 R12 R12 R13 R15 R16 R17 S02 S03 S04 S06 S07";
check("source tags unchanged", [...html.matchAll(/class="src" href="sources\.html#([A-Z]+\d+)"/g)].map(m => m[1]).sort().join(" "), REF_TAGS);
console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL CHECKS PASSED");
process.exit(failures ? 1 : 0);
