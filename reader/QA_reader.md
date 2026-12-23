# QA — READ AHEAD. Board prospectus reader (Bloom Reading Futures 2030), build v4.5 (sharpened tables and diagrams)

Run: 5 December 2026, `tools/render.sh` (exit 0). Chrome for Testing 158 (headless), Node 22, Python 3, poppler, pypdf. Outputs in `qa/`.
Only Chromium was tested here; Firefox and Safari/WebKit were not available. History of changes and the per-finding evidence: `CHANGELOG_flipbook.md` (sections "v4 redesign", "v4.1 second-review fixes" and "v4.2 owner-approved changes", "v4.4 security and copyright" and "v4.5 sharpened tables and diagrams").

## Results (actual, this build)

| Check | Tool | Result |
|---|---|---|
| Register page rebuilt | `tools/build_sources.py` | 35 evidence rows, 59 rights/funding rows; bar inside a `<header>` landmark, meta description, `#evidence` focusable |
| Static budget rows and funding mix match `js/data.js` | `node tools/bake_static.js --check` | match |
| Figures and arithmetic | `node tools/check_figures.js` | ALL CHECKS PASSED (`qa/check_figures.txt`). New in v4.2: funding-mix segment widths match the amounts (±0.1 %), no blue or coral in the bar, lime only on the anchor sponsor, a hatched segment present; rounded shares sum to 99.9 % (budget and mix) and the p6 Notes strip carries the rounding note |
| Copy fidelity against the council-checked text | `python3 tools/copy_check.py` | 197/213 sentences verbatim, 16 deliberate changes (listed in the script; v4.2 adds the removed p6 Leadership paragraph), 0 missing; 16 required replacements present (rounding note new, p6 Leadership replacement retired); the removed Leadership wording is absent and its three facts are present on p7; forbidden strings absent (old name, pay figures, "by invitation", superseded wordings) |
| Overflow: every element inside its A4 page and margins; fixed boxes hold their text; labels do not collide | `tools/overflow.sh` | 0 issues on all 7 pages. Spare height p1–p7: 34, 4, 6, 48, 9, 40, 9 px |
| Print type audit | `node tools/type_audit.js` | PASS: body 11 pt, tables/figures 9.5 pt, notes 9 pt, tags 8.5 pt on every page. No exceptions: p6 funding pathways and p7 conflict-of-interest note 11 pt (checked by name); "no 10pt prose": 0 body-text runs below 11 pt (`render.sh` fails if this line is missing) |
| Browser QA | `node tools/cdp_qa.js` | 107/107 PASS (`qa/browser_qa.txt`), no console errors |
| Text spacing, WCAG 1.4.12 | `node tools/text_spacing.js` | PASS: 0 overlapping text pairs with the standard spacing CSS in single, fit and spread (1440), scroll all pages (1024) and reflow (390) views; reader footer not covered (`qa/text_spacing.txt`) |
| PDF | `tools/pdf.sh` (pdf.js + relink_pdf.py) | 7 pages, A4 (594.96 × 841.92 pt), 322,298 bytes (315 KB; was 526 KB), PDF 1.4, Tagged: yes, `/Lang en-GB`, title set, 15 bookmarks (7 pages + 8 sections), 41/41 links absolute to `https://unique-bienenstitch-3cf709.netlify.app/reader/sources.html#…`, each with `/Contents` |
| Fonts | `pdffonts` | all embedded; 0 Type 3 (`render.sh` fails on any). Noto Sans Display prints from six static instances as CID TrueType (W400/W500/W700/W800 at 87.5 %, W800 at 75 %, W900 at 62.5 %) |
| Text | `pdftotext` | 2,458 words selectable (the p6 Leadership paragraph is gone); no pay figures; TT$632,500, TT$312,000 / 49.3 %, "from September 2027" and the rounding note present |
| Screenshots | `node tools/shots.js`, `node tools/shots_pages.js` | `qa/shots/`; per-page review set in `/tmp/bloom_work/v4/shots_after/flipbook/` (1440 single/fit, spreads, spreads with Fit page, 1024, 768, 390, 320, 390/320 first screen, full-length 390/320, `pdf-p-1…7.png`) |

What the 107 browser checks cover: page turns (keys, buttons, Home/End, no wrap), aria-disabled ends with spoken "First page."/"Last page.", history Back/Forward, deep links (`#page-N`, legacy `#pN`), spreads, scroll all pages, Contents (focus in, arrows, Escape, thumbnails lazy), "Go to" (now in Contents: arrows only choose, Enter/Go goes), Fit page (whole page at 1440×900 with body ≥ 11 px; fit-width fallback and message in a short window), one-row bar at 1440 without boxed controls, reduced motion, responsive widths 320–1440, no horizontal scroll, CLS, skip link, focus not obscured, focus rings (lime on dark bands, including the p3 rights band), PIRLS labels ≥ 12 px at 390, decision heading on its own line at 390, text spacing keeps the footer reachable, no-JS reflow, print media, register links. New in v4.2 (7 checks): phone bar in two rows at 390 and 320 (Contents · ← n/7 →, then Download PDF; Sources not in the bar; targets ≥ 44 px; no sideways scroll), Sources reachable in Contents at 320, Spreads with Fit page at 1440×900 (scale = min(width fit, height fit) = 0.752, both pages in view) and the 0.75 floor in a 1440×700 window, no "01 Vision" kicker on the cover, rounding note present and p6 Leadership paragraph gone.

## v4.5 results (sharpened tables and diagrams, this build)

| Check | Result |
|---|---|
| `tools/render.sh` | exit 0 |
| Figures | ALL CHECKS PASSED, including: one highlight on the mix bar (the anchor), one highlighted budget row (the largest line), amounts before bars, bar widths proportional to the amounts |
| Copy | 197/213 verbatim, 16 deliberate, 0 missing; 18 new v4.5 lines each found in the reader and in their source (landing #bloom-os or the Bloom OS blueprint text); numbering chips exactly Figure 1–9, Table 1–5 |
| Overflow | 0 issues; spare height p1–p7: 34, 4, 10, 4, 10, 17, 6 px |
| Type audit | PASS: body 11 pt, tables/figures 9.5 pt, notes 9 pt, tags 8.5 pt; no 10 pt prose |
| Browser QA | 112/112 (107 earlier + 5 new v4.5 checks: one lime highlight per numbered chart/table and none outside, sequential numbering, p6 table header/alignment/double-rule total, Bloom OS label/content, Bloom OS at 390) |
| Text spacing | PASS, 0 overlaps |
| PDF | 7 A4 pages, 336,408 bytes, tagged, `/Lang en-GB`, 15 bookmarks (unchanged), 41 links absolute, all fonts embedded, 0 Type 3, 2,541 words |
| Site | synced to `site/reader/`, cover images rebuilt, `csp_check.js` 141/141 |
| Screenshots | `/tmp/bloom_work/v4/shots_after/flipbook/` (reader views, `pdf-p-1…7.png` at 80 dpi, `pdf150-p-2…7.png` at 150 dpi) |

## Known limits

* Body text is 11 pt everywhere (v4.2). After v4.5, pages 2 and 4 have 4 px spare, 7 has 6 px, 3 and 5 have 10 px, 6 has 17 px; any added copy needs a layout change or an eighth page.
* On screen, the A4 pages differ from print in three deliberate ways (so they can grow with user text spacing): the Notes strip is in the flow, the funding-mix labels are a five-column row with swatches, and the p3 article column is wider. In normal settings the Notes strip sits where print puts it.
* Fit page (Single page and Spreads) never shrinks a page below scale 0.75; in windows shorter than about 900 px (one-row bar) it fits the width instead and says so. Without Fit page, spreads fit the width (0.876 at 1440), so the lower part of each page needs scrolling.
* PDF/UA and PDF/X were not validated (no PAC or veraPDF here). Chrome's tags are basic. The ≥/≤ patch glyphs print from the DejaVu-derived patch face (CID TrueType).
* Font preloads cannot load from `file://` (CORS); the fonts still render. Over http(s) there are no console errors.
* The reader still ships its own copy of the fonts (shared-font change belongs to the site sync).
* Lighthouse and axe were not re-run in this pass (the second audit's figures are in `review2/a11y_perf_reaudit.md`).
