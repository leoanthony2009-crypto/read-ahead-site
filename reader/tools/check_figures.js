#!/usr/bin/env node
/* Arithmetic check for every figure in the flipbook.
 * Usage: node tools/check_figures.js   (exit code 1 on any failure)
 * Also checks that the rendered index.html does not contain hand-typed
 * figures that disagree with js/data.js. */
"use strict";
const path = require("path");
const fs = require("fs");
const D = require(path.join(__dirname, "..", "js", "data.js"));

let failures = 0;
function check(name, actual, expected) {
  const ok = actual === expected;
  if (!ok) failures++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}: ${actual}${ok ? "" : " (expected " + expected + ")"}`);
}

const budgetTotal = D.sum(D.budget);
check("Six-school operating budget total", budgetTotal, D.expectedBudgetTotal);
check("Budget total equals TT$632,500", budgetTotal, 632500);
const nonContingency = budgetTotal - D.budget.find(r => r.id === "contingency").amount;
check("Contingency is 10% of other costs (575,000 x 10%)", Math.round(nonContingency * 0.10), 57500);
const mixTotal = D.sum(D.fundingMix);
check("Hypothetical funding mix total", mixTotal, 632500);
check("Funding mix equals operating budget", mixTotal, budgetTotal);
check("Combined requirement (operating + development)", budgetTotal + D.developmentPhase, D.expectedCombined);
check("Combined equals TT$722,500", budgetTotal + D.developmentPhase, 722500);
check("Ten-school alternative is a separate figure (not additive)", D.tenSchoolAlternative, 744700);
check("Pilot pupils = schools x 30", D.pilot.schools * D.pilot.pupilsPerSchool, 180);

console.log("\nBudget lines (share of TT$" + D.fmt(budgetTotal) + ", 1 dp):");
let pctSum = 0;
D.budget.forEach(r => {
  const p = D.pct(r.amount, budgetTotal, 1);
  pctSum += p;
  console.log(`  ${r.label.padEnd(28)} ${D.fmt(r.amount).padStart(8)}  ${p.toFixed(1).padStart(5)}%`);
});
console.log(`  Sum of rounded percentages: ${pctSum.toFixed(1)}% (rounding may differ from 100.0 by ±0.2)`);
if (Math.abs(pctSum - 100) > 0.25) { failures++; console.log("FAIL  rounded percentages drift > 0.25"); }

console.log("\nFunding mix (share of TT$" + D.fmt(mixTotal) + "):");
D.fundingMix.forEach(r => console.log(`  ${r.label.padEnd(28)} ${D.fmt(r.amount).padStart(8)}  ${D.pct(r.amount, mixTotal, 1).toFixed(1).padStart(5)}%`));

// Grouped shares used in page copy (by function; employer on-costs sit in operations)
const fnRows = D.functions.map(f => ({ label: f.label, amount: D.fnTotal(f.id) }));
console.log("\nBy function (share of TT$" + D.fmt(budgetTotal) + "):");
fnRows.forEach(r => console.log(`  ${r.label.padEnd(28)} ${D.fmt(r.amount).padStart(8)}  ${D.pct(r.amount, budgetTotal, 1).toFixed(1).padStart(5)}%`));
check("Every budget line has a known function", D.budget.every(r => D.functions.some(f => f.id === r.fn)), true);
check("Function totals sum to the budget", D.sum(fnRows), budgetTotal);
// Client instruction (Dec 2026): no individual pay. One combined staffing line (leadership + administration).
const staffing = D.budget.filter(r => r.fn === "staffing");
check("Exactly one staffing line in the budget", staffing.length, 1);
check("Programme staffing (leadership and administration) = TT$312,000", D.fnTotal("staffing"), 312000);
check("Staffing share of the budget = 49.3%", D.pct(D.fnTotal("staffing"), budgetTotal, 1), 49.3);
check("Employer on-costs remain a separate line (TT$40,000)", (D.budget.find(r => r.id === "oncosts") || {}).amount, 40000);
check("No individual-pay data fields remain (directorSalary, directorShare, devConsultancy)",
  ["directorSalary", "directorShare", "devConsultancy"].some(k => k in D || k in D.figures()), false);
check("No budget line labelled as a single post or salary", D.budget.some(r => /director|administration$|salar/i.test(r.label)), false);
const pupils = D.pilot.schools * D.pilot.pupilsPerSchool;
check("Cost per pupil per year = 632,500 / 180, rounded (TT$3,514)", Math.round(budgetTotal / pupils), 3514);
const anchor = D.fundingMix.find(m => m.id === "anchor").amount;
check("Anchor sponsor share of the funding mix = 39.5%", D.pct(anchor, mixTotal, 1), 39.5);
for (const m of D.fundingMix) check(`Funding mix unchanged: ${m.label}`, m.amount, { anchor: 250000, intl: 150000, philanthropy: 100000, corporate: 100000, community: 32500 }[m.id]);

// Scan both pages for stray hard-coded figures; [data-fig] fallbacks must equal computed values
const expectFig = D.figures();
// Source-tag set of the fact-checked council flipbook (../flipbook/index.html), frozen here,
// plus one R12 tag added by the council skeptic fix m2 (page 3 lead, Art. 28 and illiteracy; 5 Dec 2026).
const REF_TAGS = "B01 B02 E01 E02 E02 E04 E08 E11 E14 E15 E21 E23 E27 E35 E35 E35 F01 F02 F03 F08 F09 R01 R02 R03 R04 R06 R07 R09 R10 R11 R12 R12 R13 R15 R16 R17 S02 S03 S04 S06 S07";  // v4.5.2: + E35 on the p2 Notes caveat (2011-2016 change not significant)
const allowed = new Set([632500, 90000, 722500, 744700].map(n => D.fmt(n)));
for (const page of ["index.html"]) {  // the reader (index.html) is the only page carrying figures
  const html = fs.readFileSync(path.join(__dirname, "..", page), "utf8");
  check(`The withdrawn 44.3% leadership claim does not appear in ${page}`, /44\.3/.test(html), false);
  // Salary removal: visible text (tags, scripts and styles stripped) must carry no individual pay
  const vis = html.replace(/<(script|style)[\s\S]*?<\/\1>/g, " ").replace(/<[^>]+>/g, " ");
  for (const [lbl, re] of [["240,000", /240,000/], ["37.9", /37\.9/], ["60,000", /60,000/], ["72,000", /72,000/], ["salary/salaries", /salar/i]])
    check(`${page} visible text has no "${lbl}"`, re.test(vis), false);
  check(`${page} carries "from September 2027" on the cover and pilot lede`, (vis.match(/from September 2027/g) || []).length >= 2, true);
  // The budget rows and funding mix are baked from data.js by tools/bake_static.js: they must be current,
  // and their figures are then computed values, so they are excluded from the stray-figure scan.
  let bakeOk = true; try { require("child_process").execFileSync("node", [path.join(__dirname, "bake_static.js"), "--check"], { stdio: "pipe" }); } catch (e) { bakeOk = false; }
  check(`${page}: baked budget rows and funding mix match js/charts.js output`, bakeOk, true);
  // v4.2 (O-c): the baked funding-mix bar keeps its proportions (segment width / usable width = amount / total, gap 3 of 1000)
  // and uses forest tints with one lime accent (anchor sponsor) and a hatch; no blue or coral in the bar.
  const mixSvg = ((html.split("<!--bake:mix-->")[1] || "").split("</svg>")[0]) || "";
  const rects = [...mixSvg.matchAll(/<rect x="([\d.]+)" y="0" width="([\d.]+)" height="60" fill="([^"]+)"/g)].map(m => ({ x: +m[1], w: +m[2], fill: m[3] }));
  const usable = 1000 - 3 * (D.fundingMix.length - 1);
  check(`${page}: funding-mix bar has one segment per source`, rects.length, D.fundingMix.length);
  D.fundingMix.forEach((m, i) => { const r = rects[i] || { w: -1 }; check(`${page}: funding-mix segment ${m.label} width = ${(m.amount / mixTotal * 100).toFixed(1)}% of the bar (±0.1)`, Math.abs(r.w / usable - m.amount / mixTotal) <= 0.001, true); });
  check(`${page}: funding-mix segments run in order without overlap`, rects.every((r, i) => !i || Math.abs(r.x - (rects[i - 1].x + rects[i - 1].w + 3)) < 0.15), true);
  check(`${page}: funding-mix bar has no blue or coral`, /283BD1|EF5843/i.test(mixSvg), false);
  check(`${page}: lime only on the anchor sponsor segment`, rects.filter(r => /D9F653/i.test(r.fill)).length === 1 && /D9F653/i.test((rects[D.fundingMix.findIndex(m => m.id === "anchor")] || {}).fill || ""), true);
  check(`${page}: funding-mix bar has a hatched segment`, rects.some(r => r.fill === "url(#mixHatch)"), true);
  // v4.5 highlight system: the mix bar's one lime highlight (class "hl") is the anchor-sponsor segment, and nothing else in it.
  const hlRects = [...mixSvg.matchAll(/<rect [^>]*class="hl"[^>]*>/g)].map(m => m[0]);
  check(`${page}: funding-mix bar has exactly one highlight (class hl), on the lime anchor segment`, hlRects.length === 1 && /fill="#D9F653"/i.test(hlRects[0] || ""), true);
  // v4.5: the budget table's one highlight is the largest line; bar widths are proportional to the amounts (largest = 100% of
  // its track) in the baked figure CSS; amounts sit before the bars, so every row (and the total) carries one .amt.
  const budgetHtml = (html.split("<!--bake:budget-->")[1] || "").split("<!--/bake:budget-->")[0];
  const hlRows = [...budgetHtml.matchAll(/<tr class="([^"]*\bhl\b[^"]*)"[^>]*><th[^>]*>([^<]+)/g)].map(m => m[2].trim());
  const maxLine = D.budget.reduce((a, r) => r.amount > a.amount ? r : a);
  check(`${page}: budget table has exactly one highlighted row, the Total (no emphasis on the staffing line; largest line ${maxLine.id})`, hlRows.length === 1 && hlRows[0] === "Total", true);
  check(`${page}: every budget row and the total show the amount before the bar (amount column)`, (budgetHtml.match(/<td class="bar-cell" role="cell"><span class="amt">/g) || []).length, D.budget.length + 1);
  const cssTxt = fs.readFileSync(path.join(__dirname, "..", "css", "reader.css"), "utf8");
  const maxAmt = maxLine.amount;
  D.budget.forEach(r => { const m = cssTxt.match(new RegExp("\\.bar--" + r.id + " \\{ width: ([\\d.]+)%")); check(`${page}: budget bar ${r.id} width = amount / largest line (${(r.amount / maxAmt * 100).toFixed(2)}%, ±0.01)`, !!m && Math.abs(+m[1] - r.amount / maxAmt * 100) <= 0.01, true); });
  // v4.2 rounding note: the budget shares and the funding mix each sum to 99.9% against "Total 100%"
  const shareSum = arr => Math.round(arr.reduce((a, r) => a + +(r.amount / D.sum(arr) * 100).toFixed(1), 0) * 10) / 10;
  console.log(`  rounded shares sum: budget ${shareSum(D.budget)}%, funding mix ${shareSum(D.fundingMix)}%`);
  check(`${page}: p6 Notes strip carries the rounding note`, /<footer class="notes">[^]*?Shares are rounded to one decimal place, so they may not add to exactly 100%\.[^]*?<\/footer>\s*<\/section>\s*<\/div>\s*<!-- =+ PAGE 7/.test(html), true);
  const unbaked = html.replace(/<!--bake:(\w+)-->[\s\S]*?<!--\/bake:\1-->/g, "");
  const found = [...unbaked.matchAll(/TT\$\s?([\d,]{5,})/g)].map(m => m[1]);
  const stray = found.filter(f => !allowed.has(f));
  check(`Hard-coded TT$ figures in ${page} limited to the four headline values`, stray.length, 0);
  if (stray.length) console.log("  stray:", stray.join(", "));
  for (const m of html.matchAll(/data-fig="(\w+)">([^<]*)</g)) check(`${page} fallback [data-fig=${m[1]}]`, m[2], expectFig[m[1]]);
  const tags = [...html.matchAll(/class="src" href="sources\.html#([A-Z]+\d+)"/g)].map(m => m[1]).sort().join(" ");
  check(`${page}: source tags = council-checked flipbook + skeptic m2 R12 (${REF_TAGS.split(" ").length})`, tags, REF_TAGS);
}

// PDF_CHECK=1: the built PDF text must also be free of individual pay (run after pdf.sh; skipped if no pdftotext output yet)
const pdfTxt = path.join(__dirname, "..", "qa", "pdf_text.txt");
const pdfPath = path.join(__dirname, "..", "Bloom_Reading_Futures_2030_Prospectus.pdf");
if (process.env.PDF_CHECK && fs.existsSync(pdfTxt) && fs.statSync(pdfTxt).mtimeMs >= fs.statSync(pdfPath).mtimeMs) {
  const t = fs.readFileSync(pdfTxt, "utf8");
  for (const [lbl, re] of [["240,000", /240,000/], ["37.9", /37\.9/], ["60,000", /60,000/], ["72,000", /72,000/], ["salary/salaries", /salar/i]])
    check(`PDF text has no "${lbl}"`, re.test(t), false);
  check("PDF text has the TT$312,000 staffing line and 49.3%", /312,000/.test(t) && /49\.3%/.test(t), true);
  check("PDF text has the TT$632,500 total", /632,500/.test(t), true);
  check("PDF text says \"from September 2027\"", /from\s+September\s+2027/.test(t), true);
  check("PDF text carries the p6 rounding note (v4.2)", /Shares\s+are\s+rounded\s+to\s+one\s+decimal\s+place,\s+so\s+they\s+may\s+not\s+add\s+to\s+exactly\s+100%\./.test(t), true);
  check("PDF text has no p6 Leadership paragraph (v4.2)", /Paid\s+professional\s+leadership/.test(t), false);
} else console.log("NOTE  PDF text check skipped (run with PDF_CHECK=1 after pdftotext; render.sh does this)");

console.log(failures ? `\n${failures} FAILURE(S)` : "\nALL CHECKS PASSED");
process.exit(failures ? 1 : 0);
