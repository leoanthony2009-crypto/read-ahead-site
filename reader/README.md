# READ AHEAD. — Bloom Reading Futures 2030 Board prospectus reader

Board discussion draft: proposals, not an approved plan (`noindex`; send `X-Robots-Tag: noindex` for the PDF if it should stay out of search). Static, self-hosted, no dependencies.

* `index.html` — the reader (7 A4 pages; single page, spreads, scroll all pages; contents with thumbnails; Go to; deep links `#page-1`…`#page-7`; ←/→ keys; phone reflow).
* `Bloom_Reading_Futures_2030_Prospectus.pdf` — 7-page A4 PDF (tagged, bookmarks). `sources.html` — evidence and funding register.
* `css/tokens.css` (supplied palette/fonts), `css/reader.css`; `js/data.js` (every figure), `js/charts.js`, `js/reader.js`.
* `assets/brand/` supplied logos and arrow (never redrawn); `assets/fonts/` Noto (OFL) + ≥/≤ patch; `assets/thumbs/` generated.

Run: open `index.html`, or `python3 -m http.server` in this folder. Rebuild and test everything: `tools/render.sh` (the PDF step also runs `tools/relink_pdf.py`, needs `pypdf`) (Chrome, Node 22+, Python 3, poppler). Results: `QA_reader.md`.
Edit figures only in `js/data.js`, then run `node tools/bake_static.js` (writes the budget rows and funding mix into `index.html` as static HTML, so they show without JavaScript) and `node tools/check_figures.js`; copy is checked against the council text by `tools/copy_check.py`.

PDF links: `tools/relink_pdf.py` points every source tag in the PDF at the live register, through one constant:
`BASE = "https://unique-bienenstitch-3cf709.netlify.app/reader/"` (a tag reads `…/reader/sources.html#E01`). If the site moves, change `BASE` there and rebuild with `tools/pdf.sh`. The same script gives each link a `/Contents` description and restores word spaces in bookmark titles.

v4 redesign (December 2026) and the v4.1 second-review fixes: see `CHANGELOG_flipbook.md`. Reader bar (one row on wide screens): Contents (thumbnails, plus "Go to"), previous/next, Single page, Spreads, Scroll all pages, Fit page, Full screen, Sources, Download PDF. Fit page shows the whole page only while 11 pt body text stays at 11 px or more on screen (scale 0.75); in a shorter window it fits the width and says so (remembered; `?fit=1`). Per-page review screenshots: `node tools/shots_pages.js <outdir>`. Print uses static Noto Sans Display instances (`assets/fonts/noto-sans-display-static-*.woff2`, made by `tools/font_instances.py`) so the PDF has no Type 3 fonts (v4.2). `tools/render.sh` also runs `tools/text_spacing.js` (WCAG 1.4.12: no overlapping text with user text spacing in any view).

© 2026 The Bloom Foundation. All rights reserved. The READ AHEAD. wordmark, logos and campaign posters remain the Bloom Foundation's; the Noto fonts are under the SIL Open Font License (`assets/fonts/OFL-*.txt`).
Security (v4.4): no inline scripts or style attributes (the site serves a strict Content-Security-Policy); the pre-paint script is `js/boot.js`, the sources page script `js/sources.js`, and the figure geometry is baked into `css/reader.css` by `tools/bake_static.js`. See `landing_docs/SECURITY.md`.
