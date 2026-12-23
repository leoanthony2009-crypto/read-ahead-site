#!/usr/bin/env python3
"""Render sources.html (the evidence-and-funding register that sits OUTSIDE
the seven flipbook pages) from the two research CSVs.

Usage:  python3 tools/build_sources.py [research_dir]
Default research_dir: ./data (copies of research/*.csv)
"""
import csv, html, os, sys, re

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
RES = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, "data")
OUT = os.path.join(ROOT, "sources.html")

def read(name):
    with open(os.path.join(RES, name), newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))

def links(cell):
    parts = [p.strip() for p in re.split(r"\s;\s|\s;|;\s", cell or "") if p.strip()]
    out = []
    for p in parts:
        if p.startswith("http"):
            e = html.escape(p)
            out.append(f'<a class="ext" href="{e}" target="_blank" rel="noopener noreferrer">{e}'
                       f'<span class="vh"> (external site, opens in a new tab)</span></a>')
        else:
            out.append(html.escape(p))
    return "<br>".join(out)

def status_class(s):
    s = (s or "").lower()
    if s.startswith("verified") or s.startswith("ok"): return "st-ok"
    if "partly" in s or "corrected" in s or "prospect" in s or "forecast" in s or "open for" in s: return "st-part"
    return "st-warn"

ev = read("evidence_register.csv")
rf = read("rights_funding_register.csv")

def ev_rows():
    for r in ev:
        yield f"""<tr id="{r['id']}">
<th scope="row">{r['id']}</th>
<td>{html.escape(r['claim'])}<div class="meta">{html.escape(r['source_title'])} — {html.escape(r['publisher'])}; published {html.escape(r['publication_date'])}</div></td>
<td class="url">{links(r['url'])}</td>
<td><span class="st {status_class(r['status'])}">{html.escape(r['status'])}</span><div class="meta">Confidence: {html.escape(r['confidence'])}<br>Accessed {html.escape(r['access_date'])}</div></td>
<td>{html.escape(r['recommended_action'])}</td>
</tr>"""

def rf_rows():
    for r in rf:
        amt = r['amount_deadline_if_confirmed']
        yield f"""<tr id="{r['id']}">
<th scope="row">{r['id']}</th>
<td><strong>{html.escape(r['item'])}</strong> <span class="cat">{html.escape(r['category'])}</span><div>{html.escape(r['claim_or_detail'])}</div>{('<div class="meta">Route: ' + html.escape(r['eligibility_route']) + '</div>') if r['eligibility_route'] not in ('n/a','') else ''}{('<div class="meta">Amount / deadline (only if confirmed): ' + html.escape(amt) + '</div>') if amt not in ('n/a','') else ''}</td>
<td class="url">{links(r['url'])}</td>
<td><span class="st {status_class(r['status'])}">{html.escape(r['status'])}</span><div class="meta">Confidence: {html.escape(r['confidence'])}<br>Accessed {html.escape(r['access_date'])}</div></td>
<td>{html.escape(r['recommended_action'])}</td>
</tr>"""

page = f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Source register — Bloom Reading Futures 2030 / READ AHEAD. (Board discussion draft)</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Evidence and funding register for the Bloom Reading Futures 2030 Board prospectus (READ AHEAD.), Board discussion draft.">
<link rel="icon" href="assets/brand/forward-motif.svg" type="image/svg+xml">
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/sources.css">
</head>
<body>
<a class="skip" href="#evidence">Skip to register</a>
<header class="masthead">
<div class="bar"><div class="bar-in"><a class="bar-brand" href="../index.html"><img src="assets/brand/read-ahead-reverse.svg" width="710" height="405" alt="READ AHEAD. campaign home"></a><p><b>Bloom Reading Futures 2030</b> <span class="draft-flag">Board discussion draft</span></p></div></div>
<div class="top">
  <p class="kicker">Board discussion draft, supplement</p>
  <h1>Evidence and funding register</h1>
  <p class="lede">Every source tag in the seven-page Board prospectus (for example <span class="tag">E11</span> or <span class="tag">F08</span>) links to a row below.
  All sources were accessed on 5 December 2026. Status and confidence are recorded as found; items marked unverified, forecast or prospect
  are not claims of fact. No funding opportunity, partnership or endorsement is asserted.</p>
  <p class="back"><a href="index.html" id="backLink">Return to the prospectus</a> <a href="../index.html" id="siteLink">READ AHEAD. campaign page</a></p>
  <nav aria-label="Register sections"><a href="#evidence">A. Evidence ({len(ev)} rows)</a> <a href="#rights">B. Rights, SDGs, frameworks and funding ({len(rf)} rows)</a></nav>
</div>
</header>
<main>
<section id="evidence" aria-labelledby="h-ev" tabindex="-1">
<h2 id="h-ev">A. Evidence register <span class="n">E01–E{len(ev):02d}</span></h2>
<div class="tw" tabindex="0" role="region" aria-label="Evidence register table (scrolls sideways on small screens)"><table>
<thead><tr><th scope="col">ID</th><th scope="col">Claim and source</th><th scope="col">Link</th><th scope="col">Status</th><th scope="col">Use and recommended action</th></tr></thead>
<tbody>
{''.join(ev_rows())}
</tbody></table></div>
</section>
<section id="rights" aria-labelledby="h-rf">
<h2 id="h-rf">B. Rights, SDG, framework and funding register</h2>
<p class="note">Prefixes: R = rights instruments · S = SDG targets · B = SDG branding rules · FW = frameworks · F = funding routes · L = link checks.
Funding routes F04 (GEF Small Grants) and F05 (CDB BNTF) are recorded here for completeness; they are <strong>not</strong> proposed as routes in the prospectus.</p>
<div class="tw" tabindex="0" role="region" aria-label="Rights, SDG, framework and funding register table (scrolls sideways on small screens)"><table>
<thead><tr><th scope="col">ID</th><th scope="col">Item and detail</th><th scope="col">Link</th><th scope="col">Status</th><th scope="col">Recommended action</th></tr></thead>
<tbody>
{''.join(rf_rows())}
</tbody></table></div>
</section>
</main>
<footer class="foot"><p>Generated from <code>data/evidence_register.csv</code> and <code>data/rights_funding_register.csv</code> by <code>tools/build_sources.py</code>. External links open the publisher's site; their continued availability is not guaranteed.</p><p class="copy">© 2026 The Bloom Foundation. All rights reserved.</p></footer>
<script src="js/sources.js" defer></script>
</body>
</html>
"""
with open(OUT, "w", encoding="utf-8") as f:
    f.write(page)
print(f"wrote {OUT}: {len(ev)} evidence rows, {len(rf)} rights/funding rows")
