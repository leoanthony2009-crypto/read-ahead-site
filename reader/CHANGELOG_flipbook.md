# READ AHEAD. Board prospectus, v4 redesign: changelog

Scope: the seven-page reader (`index.html`), the matching A4 PDF, `sources.html` links, thumbnails and the QA tools in this folder. File names and `index.html#page-N` anchors are unchanged. The landing page (`../site/`) was not touched.

## System (all pages)

- **Page grid.** A4 with 16 mm margins and a six-column grid (17 px gutter). Each page has a running line in the top margin: section number and name; on pages 2, 4 and 6 only, the document line. Each page also has a 9 pt **Notes** strip in the bottom margin, which takes the caveats that previously sat between modules.
- **Palette.** Sage is `#DFE8DE` (ruling 1). Forest and ivory carry the pages. Lime is used only for rules, the key data point and on-forest emphasis. Sage is used once per page at most, as a figure field.
- **Type split** (ruling 2):
  - Condensed 62.5%/900 is used only for the wordmark, the statement line ("Together, a Nation of Readers." in the closing band), the 479 numeral, the TT$632,500 figure, the pilot numerals and the resolution numbers.
  - Titles are set at 75%/800.
  - Heads are set at 87.5%/700.
- **Print sizes:**
  - Body 11 pt for prose, decisions, board notes and the gate.
  - Tables, captions, chart labels and margin notes 9.5 pt.
  - Notes 9 pt.
  - Tags 8.5 pt.
  - Exceptions are listed under "11 pt shortfall" below.
- **One dominant object per page.** Measured in print at the object's bounding box, against the 673×1002 px type area:

  | Page | Object | Share of type area |
  |---|---|---|
  | 1 | Masthead (wordmark, rule, descriptor and statement block) | 52%. The wordmark block alone is 27%. |
  | 2 | PIRLS chart with the evidence-gap panel | **32%, below the 35% target** |
  | 3 | Forest rights band | 54% with bleed, 46% within the type area |
  | 4 | Nested model with callouts | 57% |
  | 5 | Sage pilot band | 40% with bleed, 34% within the type area |
  | 6 | TT$632,500, the funding bar and the budget | 58% |
  | 7 | Forest decision band | 42% with bleed, 36% within the type area |

  Page 2 has 11 px of slack, so the chart cannot grow further without moving copy off the page.

## Per page: rationale

1. **Cover (masthead).**
   - The reverse wordmark sits unboxed on forest.
   - A lime rule runs from the arrow's top arm to the right bleed. In narrow view it is placed with container units.
   - The descriptor "Trinidad & Tobago / The Year of Reading, from September 2027 (proposed)" sits beside the wordmark.
   - "A Bloom Foundation initiative." and "Trinidad and Tobago, 2027–2030" move to the cover Notes strip, with the campaign caveat.
   - The cover uses four type sizes: 69 px title, 24 px display, 11 pt and 9.5 pt, plus the wordmark artwork.
2. **Why now.**
   - The PIRLS chart is the page.
   - 479 is set as a 107 px numeral next to the 2016 point (lime).
   - The 2021–2026 span is hatched, with the evidence-gap panel ("No PIRLS measure since 2016"). The PIRLS paragraph now lives in that panel.
   - Learn, Adapt and Innovate run as one arrowed sequence.
   - TTNLA is now "mean score" on a 0–100 scale, with the caveat directly under the axis.
3. **Rights.**
   - The treaty timeline is to scale: 1945–2020, with five-year ticks and dots at the true year.
   - A full-bleed forest band holds:
     - the articles-to-action table;
     - the pledge, as a half-page panel with the eight rights in a 4×2 grid;
     - the "For noting" note.
   - The SDG table is set as four goal columns, with "Do:" and "Measure:" labels visible.
4. **Model.**
   - The nested model fills the page width minus the callout column.
   - Pillar heights are set so each callout (1–4 and the dashed "Digital") lines up with its region, with leaders across the gutter.
   - All labels are horizontal, at ≥10 pt.
   - Support tiers are width-encoded bars, 100/76/60%, labelled "Widths are schematic, not data". The descriptions sit in one aligned column.
5. **Pilot.**
   - One sage band holds the five planning numerals and the Roots → Grow → Flourish phase bar. Milestone labels say "sequence, not to scale".
   - The readiness gate is a forest panel.
   - The dashboard draws empty tracks with a tick at each **target** ("Ticks mark targets; nothing has been measured yet.").
   - The attainment caveat moves to Notes.
6. **Investment.**
   - TT$632,500 is the single headline figure. The lead sits under it, and the three secondary figures sit in the margin column.
   - The funding bar is directly labelled under each segment. The smallest segment is labelled above the bar; there is no legend.
   - The budget rows are static HTML.
   - Funding readiness, Sponsor ethics, Not yet priced and Leadership are margin notes. Leadership sits beside the pathways.
7. **Decision.**
   - The decision block comes first: a forest band with the four numbered resolutions and the conflict-of-interest note.
   - Then come the 90-day roadmap, the conditional horizon and the risks in three columns.
   - A closing forest band holds "We stop if", the statement line, the wordmark and the Sources note.

## Audit weakness → change

| Audit item | Change |
|---|---|
| Creative W1: print body about 10 pt; page 4 ring labels 3–5 pt | Body 11 pt, tables 9.5 pt, notes 9 pt, tags 8.5 pt, enforced by `tools/type_audit.js`. Ring labels replaced by horizontal ≥10 pt pillar text and the keyword tags. |
| W3: typographic monotony | Three widths and weights (62.5/900, 75/800, 87.5/700) with fixed roles. |
| W4 and W7: one interior template; no dominant idea; indistinguishable thumbnails | Seven distinct compositions: chart page, band page, diagram page, band-and-panel page, number page, decision-first page. Thumbnails regenerated. |
| W8: overloaded cover, boxed wordmark, repeated descriptors | Wordmark unboxed, with a bleed rule from the arrow. Duplicate descriptors split: one beside the wordmark, one in Notes. Four type sizes. |
| W9: dashboard reads as results | Targets are drawn as ticks on empty tracks, with a caption saying nothing is measured. |
| W9: TTNLA "0–100%" | Axis "0 / 100 (mean score)". Caption "Mean English score". The caveat sits under the axis. |
| W9: funding mix with a legend and crammed labels | Every segment is directly labelled, with name, TT$ and %. |
| W9: tiers do not encode breadth | Width-encoded tier bars, labelled schematic. |
| W10: no fit-page option; no page transition | "Fit page" toggle (remembered; `?fit=1`). A 220 ms page turn (opacity and a 16 px slide), off under reduced motion. |
| S1: PDF links broke once downloaded | `relink_pdf.py` points all 41 links at `BASE = "https://unique-bienenstitch-3cf709.netlify.app/reader/"`. This is a single constant; it is documented in its docstring and README. |
| S2: no-JS narrow clipping; budget and mix built by script | The reflow is CSS-media driven (works without JS). `tools/bake_static.js` writes the budget rows and funding mix into `index.html`, and `--check` runs in `render.sh` and `check_figures.js`. The no-JS header wraps cleanly. |
| S3: garbled live-region title | Plain-text titles, for example "Page 4 of 7: The child at the centre" (tested). |
| S4: label in name | Source-tag labels contain their visible text, for example "Sources E11–13 in the register" (tested). |
| O1: fonts | Local copies kept (identical); preloads kept for http(s). |
| O3: PDF | Figures carry /Alt (4). Link annotations get /Contents. Bookmark titles are respaced, for example "Together, a Nation of Readers.". |
| O7: focus jump at the last page | Prev and Next use `aria-disabled` and stay focusable; focus stays on Next at page 7 (tested). |
| O8: forced colours | Pressed buttons use Highlight. Forest bands and figure fields keep their colours (checked visually with forced colours emulated). |
| O9: narrow key links | Sources and PDF links stay visible in the narrow bar. The controls budget test was raised from 120 to 160 px for that reason. |

## Deliberate copy moves (no fact-checked sentence altered)

All are recorded in `tools/copy_check.py`.

**Removed**
- The noscript sentence "Budget chart rows require JavaScript; the figures are listed in the PDF." It is untrue now that the rows are static (deliberate change 16).

**Moved: page 1 and page 2**
- p1: the descriptor sits beside the wordmark; "A Bloom Foundation initiative." and "Trinidad and Tobago, 2027–2030" move into the cover Notes.
- p2: the pull quote sits beside the title; the PIRLS paragraph sits in the chart panel.

**Moved: page 3**
- "For noting" sits inside the forest band.
- "Treaty years from R01–R04; for the CRC only the year is shown." moves from Notes into the timeline caption.
- The SDG table becomes a four-column list. "SDG target" is kept as visually hidden text before each number.

**Moved: page 4**
- The ring sub-labels "teaching · coaching · inclusion" and "families · libraries · business · universities" are set as keyword tags beside the School and Community pillar names.

**Moved: page 5**
- The attainment-target caveat moves to Notes.

**Moved: page 6**
- The lead sits under the headline figure, and the secondary figures sit beside it.
- "For noting" sits under the budget.
- "Not yet priced" moves to the margin column.
- The pathways and the Leadership note share a row.

**Moved: page 7**
- The decision comes before the roadmap.
- The horizon comes after the roadmap.
- "We stop if" moves into the closing band, after the risks.

**New functional labels (not new facts)**
- "Notes"
- "Widths are schematic, not data."
- "sequence, not to scale"
- "Ticks mark targets; nothing has been measured yet."
- "100 (mean score)"
- the timeline and model captions
- "Fit page"
- the noscript line "JavaScript is off: all seven pages are shown in reading order."

These are captions and controls, not copy-bank copy; please confirm they are acceptable under ruling 3.

**Wording rules**
- No circulation-restriction wording. "Board discussion draft: proposals, not an approved plan" is kept. README and QA_reader were cleaned; `copy_check.py` now forbids those phrases.
- No salaries. "from September 2027" appears at least twice.

## 11 pt shortfall (exact)

Two prose blocks could not be set at 11 pt without cutting copy. They are at 10 pt:
- **p6, Funding pathways (four items).** At 11 pt the list grows 34 px and overruns the Notes strip by **22 px**. Page 6 has 12 px of slack at 10 pt.
- **p7, Conflict-of-interest note.** At 11 pt the note gains a line and pushes the closing band **24 px** past the page edge. Page 7 has 8 px of slack at 10 pt.

Also below 11 pt, but inside the table and note sizes:
- p4 pillar descriptions: 10 pt figure text.
- p6 margin notes (readiness, ethics, not yet priced, leadership): 9.5 pt.
- p7 roadmap, horizon and risks: 9.5 pt tabular.

`tools/type_audit.js` reports the two prose shortfalls on every run.

## Tests (actual runs, `tools/render.sh`, exit 0)

**Figures and copy**
- `bake_static --check`: pass.
- `check_figures`: ALL CHECKS PASSED, including the bake check, the source-tag multiset (40), no salaries, and "from September 2027" at least twice.
- `copy_check`: 198/213 council sentences verbatim, 15 deliberate, **0 missing**; no forbidden phrases.

**Print layout**
- Overflow audit: 7 pages, **no issues**. This includes spill in fixed boxes, label collisions, leaders crossing labels, and margin intrusions. Slack per page is 34, 11, 8, 23, 9, 12 and 8 px.
- Type audit: PASS (body 11, table 9.5, note 9, tag 8.5), with the 2 reported shortfalls above.

**Browser QA (`cdp_qa`): 90/90**
- Navigation, deep links, spreads, contents and print media.
- New checks: Fit page on and off, S2 static rows, S2 no-JS at 390 px, S3 status text, S4 label in name, O7 focus at page 7, a 180–350 ms page turn, and no turn under reduced motion.

**PDF**
- 7 A4 pages, tagged, bookmarks (7 top level, 8 children), all fonts embedded.
- 528 KB, 2,483 words selectable.
- 41 links to the live register.

**Assets and screenshots**
- Thumbnails regenerated in `assets/thumbs/page-1…7.jpg` (112 KB total).
- Screenshots in `/tmp/bloom_work/v4/shots_after/flipbook/`:
  - each page at 1440 single and fit, and at 1024 and 768;
  - spreads 1, 2–3, 4–5 and 6–7;
  - 390 and 320 per page, plus full-length captures;
  - `pdf-p-1…7.png` (pdftoppm -r 80).
- Regenerate with `node tools/shots_pages.js <dir>`.

## Unresolved limitations

- **11 pt not reached** on p6 (pathways) and p7 (conflict-of-interest note); details above. Pages 3, 5 and 7 run with 8–9 px slack, so any copy addition needs a layout change.
- **Dominance below target:** the p2 chart is 32% of the type area. The p5 and p7 bands reach 35% only when the bleed is counted.
- **Spreads at 1440×900** fit the width, so the lower part of each page needs scrolling there. Fit page applies to Single page.
- **Imagery:** no photography or illustration was added (ruling 4). A commissioned T&T illustrator remains the recommended next spend.
- **Font preloads** cannot load from `file://` (a browser CORS rule). The fonts still render; the test ignores only that case. Over http(s) there are no console errors (checked).
- **Narrow controls** take 136 px (390) and 151 px (320) because O9 keeps the Sources and PDF links visible.
- The new functional labels listed above await approval under ruling 3.

## v4.1 second-review fixes (5 December 2026)

Inputs: `review2/creative_rescore.md`, `review2/a11y_perf_reaudit.md`, `review2/content_integrity.md`. Work done in `v4/reader/` only (not synced into `site/reader/`). No fact, number or claim added; no pay figure; "from September 2027" kept; `#page-1`…`#page-7` anchors and file names unchanged; PDF links still absolute through `relink_pdf.py` `BASE`.

| Finding | Change | Evidence |
|---|---|---|
| C2 PIRLS chart unreadable at 390 (labels 5–6 px) | Narrow screens set the chart's labels in larger viewBox units (24/26 px, 29/31 px below 360 px); y-axis labels nudged clear of the year labels; the "479" numeral sits lower in the plot so it never meets the "471" label | `cdp_qa` "C2": smallest label 12.62 px at 390 (12.24 px at 320); `shots_after/flipbook/390-p2.png` |
| C3 "Decision required now" collides with the intro at 390 | Narrow: `#dec-t` and `.dec-intro` are blocks, heading `text-wrap: balance` | `cdp_qa` "C3"; 390 capture of page 7 |
| S1 PDF p4 dead forest block and stray "digital, phased" | Community band is now as tall as its text plus margin (`min-height`, 146 px instead of 216 px); "Digital resources" (same words, "All" label kept) is set inside the dashed digital frame instead of as a fifth callout; "digital, phased" is a 9.5 pt caption knocked out of the frame's bottom edge. Page 4 gained 48 px of air, spent on spacing | `pdf-p-4.png`; overflow slack p4 48 px |
| S3 page shadows | Shadows removed; each page has a 1 px forest hairline (outline), spreads meet on hairlines | `grep box-shadow css/reader.css`: only `none` resets remain |
| S4 two-row, ten-box reader chrome | One 44 px bar on wide screens: logo · title/draft line · Contents · ← Page n of 7 → · Single page / Spreads / Scroll all pages (text, lime underline when pressed) · Fit page · Full screen · Sources (text link) · Download PDF (the only filled control). "Go to" moved into the Contents panel (Enter or Go closes the panel and focuses the page). Wraps to two rows below about 1380 px; phone bar unchanged in function (44 px targets) | `cdp_qa` "S4" (44 px, no boxed control); one existing test changed: the "Go to arrow keys" check now opens Contents first (legitimate location change); `1440-single-p*.png` |
| S5 Fit page at 1440×900 rendered body ≈ 7 px | Fit page never scales below 0.75 (11 pt body ≥ 11 px on screen). At 1440×900 the page fits at 0.752 (body 11.03 px); in a shorter window the page fits the width and the live region says "Fit page would make the text smaller than 11 pixels in this window, so the page fits the width instead." The head script mirrors the rule | `cdp_qa` "S5" ×2; `1440-fit-p*.png` |
| S6 PDF p2 arrow reads as dated | 16 px clear of the year axis, node circles removed (arrowhead kept), "sequence, not to scale" (existing p5 wording) knocked out on the rule | `pdf-p-2.png` |
| S7 PDF p7 resolutions 1–3 left, 4 top-right | One column, 1 to 4 in order (about 11 px shorter, spent on item padding) | `pdf-p-7.png` |
| S10 mobile p6 budget labels wrap to 4 lines | Narrow: each cost line is a full-width label over its bar / amount / share line; explicit ARIA table roles baked into the rows (`charts.js` → `bake_static.js`) keep table semantics under the grid layout | 390 capture of page 6; `bake --check` OK |
| S9 density | No eighth page, no copy cut. Page 4 now has generous spacing; pages 3, 6 and 7 are unchanged in density (slack 6, 12, 7 px) and the two 10 pt blocks remain | type audit |
| N1 WCAG 1.4.12 text spacing breaks A4 views | `ResizeObserver` on every `.frame > .page` (rAF-debounced `layout()`); model bands and callout rows use `min-height`/`minmax()`; on screen the Notes strip is in the flow (same position via a negative bottom margin; print keeps it absolute); funding-mix labels are a five-column flow row with swatches on screen (print keeps leader labels); gap panel shares the chart's grid cell; treaty timeline is a three-row grid; screen-only wider article column on p3; horizon names may break on screen | New `tools/text_spacing.js` (in `render.sh`): 0 overlapping text pairs with spacing in single, fit, spread (1440), scroll (1024) and reflow (390) views; reader footer not covered; `cdp_qa` "N1" |
| N2 blue ring on the p3 forest band (1.47:1) | `.rights-band :focus-visible` added to the lime-ring list (9.61:1) | `cdp_qa` "N2" (keyboard Tab → `rgb(217, 246, 83)`) |
| O5 silent Next/Prev at the ends | Live region says "Last page." / "First page." | `cdp_qa` "O5" |
| O4 reader mobile LCP image | `fetchpriority="high"` also on the bar logo (same SVG, first in the DOM) | markup |
| O3/O9 reader `sources.html` | Bar and header wrapped in one `<header>` landmark, meta description added, `#evidence` gets `tabindex="-1"` (generator `build_sources.py`) | `sources.html` |
| Integrity 3: bookmark "Three levels of support Widths are schematic, not data." | Note moved out of `<h3 id="tiers-t">` into `<p class="tiers-note">` | PDF outline: "Three levels of support" |
| Integrity 5 | "Ticks mark targets; …" → "Vertical marks show targets; nothing has been measured yet." | copy_check replacement locked |
| Integrity 6 | "verified before any public release" → "verified before the campaign is launched" | copy_check replacement locked; old wordings added to FORBIDDEN |
| Integrity 8 | PIRLS "2026" label `text-anchor="middle"` | markup |
| Creative O7 (390 p5 phase markers) | Markers sit above the phase name on every phase | 390 capture of page 5 |
| QA_reader.md stale | Rewritten for this build | `QA_reader.md` |

**Suite (`tools/render.sh`, exit 0):** figures ALL CHECKS PASSED; copy 198/213 verbatim, 15 deliberate, 0 missing, 3 v4.1 replacements present; overflow 0 issues (slack 34, 4, 6, 48, 9, 12, 7 px); type audit PASS (two reported 10 pt shortfalls unchanged); browser QA 98/98 (90 previous + 8 new); text spacing PASS; PDF 7 A4 pages, tagged, `/Lang en-GB`, 15 bookmarks, 41/41 links absolute with `/Contents`, all fonts embedded.

**Not done:** S9 copy density on pages 3, 6, 7 and the two 10 pt blocks (needs an eighth page or approved cuts); Type 3 display fonts in the PDF; reader font de-duplication with the landing (O1, belongs to the site sync); CSS critical-path split (O4 second half); zoom 110–175 % behaviour beyond the Fit floor (O2).

## v4.1.1 final-review fix (5 Dec 2026)
- **Finding (final independent rescore, Critical):** on phones (390/320) the last line of each Notes strip on pages 2–6 was covered by the next page, because the screen-only negative bottom margin from the N1 text-spacing fix survived the narrow-screen override (its selector was less specific).
- **Change:** `css/reader.css` narrow media query now sets `margin: 28px 0 0` on `.page > .notes` and on the more specific `html:not(.print-preview)` selector. Print unchanged.
- **Test added:** `tools/cdp_qa.js` checks at 320 and 390 that every Notes strip stays inside its page. `render.sh` exit 0: 100/100 browser checks, figures and copy checks pass, text spacing 0 overlaps, PDF 7 pages, tagged.

## v4.2 owner-approved changes (5 December 2026)

Inputs: owner approval of seven changes, including optional review items O-c, O-d, O-e, O-g and O-i (`review3/final_scorecard.md`). Work done in `v4/reader/` only (not synced into `site/reader/`); backup before editing: `/tmp/bloom_work/v4_reader_backup_pre42/`. No fact or number added; no pay figure; "from September 2027" kept; no "by invitation" or password wording; file names and `#page-1`…`#page-7` anchors unchanged; PDF links still absolute through `relink_pdf.py` `BASE`.

| Item | Change | Evidence |
|---|---|---|
| 1. Both 10 pt blocks raised to 11 pt, still 7 pages | **p6:** the "Leadership" paragraph (`p.fine.coi`) is deleted because it repeated the p7 conflict-of-interest note. The same facts stay on p7: the author's interest in the Founding Programme Director role, the founding-director consultancy in the development phase, and the decision by Board members with no personal interest. The funding pathways now run the full width at 11 pt (`var(--b)`), two items per row. **p7:** `.coi-note` is 11 pt (line-height 1.34) with its words unchanged. The 24 px came from spacing only: the decision band's margin and padding, the list's top margin, item padding (3/4 px instead of 4/6 px), the note's top margin and padding, and the roadmap's top margin. No other text was cut. | `type_audit.js`: the DEVIATIONS list is removed and both selectors are in BODY. It also checks both blocks by name (11 pt) and adds "PASS no 10pt prose: 0 body-text runs below 11pt"; `render.sh` fails if that line is missing. `copy_check.py`: the Leadership sentence is deliberate change 17. The old replacement is retired. `REMOVED` checks that the wording is gone, and `REMOVED_FACTS_KEPT` checks that the three facts are present on p7. Overflow slack: p6 52 → 40 px (12 px was given to air above the pathways), p7 9 px. |
| 2. Rounding note | Added to the end of the p6 Notes strip, word for word: "Shares are rounded to one decimal place, so they may not add to exactly 100%." It fits within the strip's existing three lines in print. | Checked in four places: a `copy_check` replacement; `check_figures` (inside the p6 Notes strip; it also logs the rounded sums, budget 99.9 % and mix 99.9 %); `check_figures` with `PDF_CHECK` (in the PDF text); and `cdp_qa`. See `pdf-p-6.png`. |
| 3. O-c funding-mix palette | The palette is now the lime accent for the anchor sponsor, then forest, a light forest tint `#7FA394`, sage hatched with forest, and a mid forest tint `#4F7A69`. Blue and coral are out of the bar. Each segment has a 1 px forest hairline (`vector-effect: non-scaling-stroke`, `overflow: visible`) as well as the 3-unit gap. Adjacent fills: lime/forest 9.6:1, forest/#7FA394 4.2:1, #7FA394 vs the hatch lines 4.2:1, hatch sage/#4F7A69 3.9:1. Labels are unchanged: forest text on ivory, with swatches on screen. The hatch stays on the segment it was on before ("Additional corporate"). It is not labelled "uncommitted": every source in the mix is uncommitted ("No funds are committed"), so labelling one would add a claim. | `check_figures` now confirms the proportions: each segment width equals its share of the bar within ±0.1 %, the segments run in order, there is no blue or coral, lime appears only on the anchor, and a hatched segment is present. `bake --check` OK. See `pdf-p-6.png` and `1440-fit-p6.png`. |
| 4. O-d spreads at 1440×900 | With Fit page on, Spreads use scale = min(width fit, height fit) with the same 0.75 floor (0.752 at 1440×900, both pages wholly in view). In a short window they fall back to the width fit and say so. `reader.js` already applied this to spreads; the head script now mirrors it before first paint (it skipped spreads before), and the comments say so. Without Fit page, spreads still fit the width. | Two `cdp_qa` checks: "O-d" at 1440×900 (s = 0.7519 = height fit; width fit 0.8756) and at 1440×700 (floor holds, width fit). See `1440-spread-fit-p1/2/4/6.png` (new in `shots_pages.js`). |
| 5. O-e phone bar | The bar is now two rows at 390 and 320. Row 1 is Contents · ← Page n of 7 →; row 2 is the draft line beside Download PDF. Sources is hidden in the bar and reachable in the Contents panel as "Source register", which also holds the PDF and campaign links; it is also in the page footer. Visual order follows DOM and focus order. All targets are 44 px. The bar is 103 px at 390 (was 136 px) and 108 px at 320 (was 151 px). | `cdp_qa` "O-e" ×3. These are new checks; no existing test was changed (the existing "Sources, PDF and campaign links available in Contents" check still passes as it was). See `390-fold.png` and `320-fold.png`. |
| 6. O-g cover kicker | The "01 Vision" kicker is removed from p1. Bookmarks are unchanged: 15 in all, 7 pages plus 8 sections, and page 1 is "Together, a Nation of Readers." | `cdp_qa` "O-g"; `pdf-p-1.png`. |
| 7. O-i Type 3 fonts | New `tools/font_instances.py` uses fontTools `varLib.instancer` to cut six static instances of the reader's own Noto Sans Display (OFL, no Reserved Font Name): weights 400, 500, 700 and 800 at 87.5 %, 800 at 75 %, and 900 at 62.5 %. Together they are 80 KB in `assets/fonts/noto-sans-display-static-*.woff2`. They are declared as the family "Noto Sans Display Print" and used **in print only** (`@media print { --display: "Noto Sans Display Print", … }`), so the screen still loads the single variable file. Metrics are identical, so the layout is unchanged. The ≥/≤ patch face is deliberately not declared in the print family: a ranged unicode-range face there outranked the 87.5 % static faces in Chrome's matching, and those weights fell back to Type 3. | `pdffonts`: 0 Type 3. Every font is CID TrueType and embedded. `render.sh` now fails on any Type 3 font. The PDF dropped from 526 KB to 315 KB. |

**Suite (`tools/render.sh`, exit 0):**
- **Figures:** ALL CHECKS PASSED, including the new mix and rounding checks.
- **Copy:** 197/213 verbatim, 16 deliberate, 0 missing; removal recorded and facts kept on p7.
- **Overflow:** 0 issues; slack per page 34, 4, 6, 48, 9, 40, 9 px.
- **Type audit:** PASS with no exceptions; no 10 pt prose.
- **Browser QA:** 107/107 (100 previous plus 7 new records covering 9 checks).
- **Text spacing:** PASS, 0 overlaps.
- **PDF:**
  - 7 A4 pages, 322,298 bytes, tagged, `/Lang en-GB`.
  - 15 bookmarks.
  - 41/41 links absolute to `…/reader/sources.html#…`.
  - All fonts embedded, 0 Type 3.
  - 2,458 words selectable.

**Screenshots:** regenerated in `/tmp/bloom_work/v4/shots_after/flipbook/` with `node tools/shots_pages.js` (adds `1440-spread-fit-p*.png` and `390/320-fold.png`), plus `pdf-p-1…7.png` (pdftoppm -r 80).

## v4.4 security and copyright (5 December 2026)

Backup before this pass: `/tmp/bloom_work/v4_backup_pre_sec/reader/`. Details: `landing_docs/SECURITY.md`.

- **No inline script.** The pre-paint script moved from `index.html` to `js/boot.js` (still blocking in `<head>`, same logic); the "Return to the prospectus" script moved from `sources.html` to `js/sources.js` (`tools/build_sources.py` now links it). The site CSP is `script-src 'self'` with no hashes.
- **No style attributes.** The 35 `style=""` attributes in `index.html` are gone, so the CSP is `style-src 'self'` without `'unsafe-inline'`:
  - budget bar widths, funding-mix label/leader positions and swatch fills come from `charts.js` `figureCSS()`; `tools/bake_static.js` writes them between `/*bake:figures*/` markers in `css/reader.css` and `--check` covers both files;
  - TTNLA bars (`.hb--582/588/463`), treaty years (`.ty-1948/1978/1991/2015`) and KPI targets (`.kb--t80/90/100`) are classes in `reader.css`.
  - Rendered output is unchanged (check_figures, overflow, type and text-spacing audits all pass).
- **Copyright** "© 2026 The Bloom Foundation. All rights reserved.":
  - reader footer (`.rfoot .rcopy`, muted on the reader background, 4.63:1, 13 px);
  - `sources.html` footer (via `tools/build_sources.py`);
  - PDF page 7 closing band, under "Together, a Nation of Readers." (`.close-copy`, 9.5 pt sage on forest). It has its own grid row beside "We stop if", so it moves down instead of overlapping when text spacing grows. `?print&qa` now also checks that the campaign line and the copyright line do not collide. Page 7 slack goes from 9 px to 5 px; all type floors are kept.
- **PDF metadata** (`tools/relink_pdf.py`, pypdf):
  - Author "The Bloom Foundation"; a Subject (the existing description plus the copyright line); a `/Copyright` Info entry;
  - an XMP packet (dc:title, dc:creator, dc:description, dc:rights, xmpRights:Marked True, Producer, CreatorTool, dates) that agrees with the Info dictionary;
  - `tools/pdf.sh` now also prints Author, Subject and Metadata Stream.
- **render.sh:** exit 0; 107/107 browser checks; overflow clean (slack p1–p7: 34/4/6/48/9/40/5 px); type audit PASS; text spacing PASS; figures and copy checks pass.
- **PDF:** 7 A4 pages, 324,646 bytes, tagged, `/Lang en-GB`, 15 bookmarks, 41 links, fonts embedded, 0 Type 3, 2,465 words selectable.

## v4.5 sharpened tables and diagrams (5 December 2026)

Owner request: "the prospectus needs sharpening with highlighting tables and diagrams", plus the extended value of Bloom OS diagram. Backup before this pass: `/tmp/bloom_work/v4_reader_backup_pre_sharpen/`. No fact, number or claim added; no pay figure; "from September 2027" kept; no invitation/password wording; still 7 A4 pages; file names, `#page-N` anchors, the 15 bookmarks, alt text and the tagged PDF are unchanged; no inline scripts or `style=""` (strict CSP).

**One highlight system** (CSS block "v4.5 highlight system" in `css/reader.css`): every numbered chart or table has a number chip ("Figure 1–9", "Table 1–5", forest with ivory text; ivory on the p3 forest band), and exactly one lime highlight (class `hl`). Tables get a forest header band or a heavier forest rule, tabular right-aligned figures, zebra or hairlines, and a bold total over a double rule. A decisive number already in the text can be a lime marker (`.mark`, the p6 hero). Flat fills only: no shadows, gradients or rounded cards.

| Page | Change |
|---|---|
| p2 | Figure 1 PIRLS: the highlight is the 479 point (lime point, a dotted leader and a lime marker under the numeral); the trend line is heavier (3.5) and the gridlines lighter. Figure 2 TTNLA: Form III 46.3 (the lowest mean) is a lime value chip. |
| p3 | Figure 3 treaty timeline: the 1991 CRC has a lime node and year; the axis is heavier and the ticks lighter. Table 1 "From rights to action": bold ivory header over a 2 px rule, zebra rows, the CRC 28–29 row (Article 28, named in the lead) is lime (source tags turn forest on it; blue focus ring there). Columns 74/228 px (were 66/236) so "CRC 28–29" fits. Table 2 SDG targets: 3 px forest column rules; 4.1 is the lime chip. |
| p4 | Figure 4 nested model (the lime child panel is its highlight). **New Figure 5, Bloom OS** (below). Figure 6 three levels of support: the universal tier has a lime edge. Space came from spacing only: model 24→14 px above, caption 14→12, levels 34→16, tier rows 10→6, Board note 30→16. |
| p5 | Figure 7 arc: the Roots baseline is the highlight (lime node, lime "baseline" marker). Table 3 dashboard: forest header band, the completed-baseline 100% target is the lime cell. The readiness-gate threshold "No delivery in schools until all eight are met." is a lime callout. |
| p6 | TT$632,500 hero carries a lime marker. Figure 8 funding mix: the anchor segment is the one highlight (`class="hl"`, baked). Table 4 budget: the header row is now visible (forest band: Cost line, Amount (TT$), Share), the amounts stand in their own right-aligned column before the bars (bars in a track, largest line = 100 %, still proportional), zebra rows, the largest line (programme staffing, 312,000, 49.3 %) is the lime row, the total is bold over a double rule. On phones the header is a forest band and the lime row stays. |
| p7 | Table 5 next 90 days: the 61–90 band (investment case, report to the Board) is lime. Figure 9 horizon: 2028 (independent evaluation; expansion decision) is the highlight. TT$90,000 in resolution 4 is a lime marker. Roadmap and horizon margins 10→8 px. |

**Bloom OS (p4, Figure 5, under the dashed "digital, phased" frame):** "The extended value of Bloom OS" with the label "Proposed digital infrastructure. Not yet built, funded or endorsed."; one row: Bloom Read delivers (lime) · EduTrend informs · Bloom BSC directs · All on Bloom Core (forest); the cycle on one line: 01 Assess → 02 Analyse → 03 Prioritise → 04 Implement → 05 Review → 06 Report → 01 (the words "Then back to stage 01." are in the text for assistive technology). No money, dates or partner names. A `<p>`, not a heading, so the bookmarks stay at 15. The engines' "Assess · plan · support · review" lines did not fit within the p4 budget and are left out. Phones: 2 × 2 cells at 16 px.

**Tests changed or added:**
- `tools/copy_check.py`: new `ADDED` allow-list; each new line must be in the reader **and** in its source (landing `site/index.html` #bloom-os, or `/tmp/bloomos/os.txt`); the numbering chips must be exactly Figure 1–9 and Table 1–5.
- `tools/check_figures.js`: the mix bar has exactly one `hl` and it is the lime anchor; the budget has exactly one highlighted row, the largest line; every row shows the amount before the bar; each budget bar width = amount / largest line (±0.01 %). The old 62 % bar cap is gone (selector change: `.bar` now sits in `.bar-track`).
- `tools/cdp_qa.js` (+5): one lime highlight in every numbered chart/table (14) and none outside; one chip each and sequential numbering; the p6 header band, the right-aligned amounts and the double-rule total; the Bloom OS label, no money, three engines on Bloom Core, six stages; 390 px Bloom OS reflow.
- `js/charts.js`: `budgetRows()` (amount first, `bar-track`, `hl` on the largest line), `mixChart()` (`hl` on the anchor), `figureCSS()` (widths relative to the track).

**Suite (`tools/render.sh`, exit 0):** figures ALL CHECKS PASSED; copy 197/213 verbatim, 16 deliberate, 0 missing, all v4.5 lines sourced; overflow 0 issues, slack p1–p7 34/4/10/4/10/17/6 px (was 34/4/6/48/9/40/5); type audit PASS (body 11, tables 9.5, notes 9, tags 8.5; no 10 pt prose); browser QA 112/112; text spacing PASS (0 overlaps); PDF 7 A4 pages, 336,408 bytes, tagged, 15 bookmarks, 41 links, fonts embedded, 0 Type 3, 2,541 words. Site sync: `build_cover.py` regenerated; `csp_check.js` 141/141.

## v4.5.1–v4.5.2 final integrity fixes (5 Dec 2026)
- Budget table (Table 4): the single lime highlight moved from the staffing line to the **Total** figure (owner rule: no emphasis on staffing or pay lines). `check_figures.js` now requires the highlight on Total.
- Page 2 Notes: added "The 2011 to 2016 change was not statistically significant" with source E35, so the highlighted 479 is not read as a significant rise (final integrity review, Significant 1). Spacing on page 2 tightened by ~20 px to keep 7 pages; all type floors met.
- PDF metadata Creator set to "The Bloom Foundation".
- render.sh exit 0: figures, copy, overflow, type audit, 112/112 browser checks, text spacing, 0 Type 3 fonts.

## v4.8 dialect wording (23 December 2026)
Owner's wording rule: our own text says "Trinidadian dialect" in place of "Trinidadian English Creole". Changed on prospectus page 2 (web and PDF), the landing page's families section, and register rows E21, E22 and R14. Source titles and links are unchanged. Nothing else changed: the other six PDF pages render identically.

## 25 December 2026: corrections after the council review (owner's instruction)

- Page 2: 479 is a label beside its point; the chart says the 2011 to 2016 change is not statistically significant; "sequence, not to scale" removed.
- Page 4: small groups are four days a week, as in the pilot programme.
- Page 5: the readiness gate points to all sixteen conditions (programme page 36). Table 3 shows four of the programme's limits for each school (page 32) in place of the 80% and 90% targets. No target for reading results.
- Page 7: heading is "Decision on the wider plan"; the lead says local review of the pilot design is a separate, first decision. The four resolutions are unchanged.
- The document line runs on pages 2 to 7. Copyright line and PDF rights: W. Gopaul.
