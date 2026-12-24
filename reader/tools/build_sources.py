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

# This page is public. It shows only the rows that the prospectus or the campaign page cites, and never the internal
# columns (recommended action, route, amounts and deadlines): those stay in the CSV files, outside the published site.
READER = open(os.path.join(ROOT, "index.html"), encoding="utf-8").read()
SITE_INDEX = os.path.join(os.path.dirname(ROOT), "site", "index.html")
LANDING = open(SITE_INDEX, encoding="utf-8").read() if os.path.exists(SITE_INDEX) else ""
CITED = set(re.findall(r'sources\.html#([A-Z]+\d+)', READER + LANDING))
for a, b in re.findall(r'sources\.html#E(\d+)"[^>]*>(?:<[^>]+>)*E?\d+[–-]E?(\d+)', READER):   # a range tag such as E11–13
    CITED |= {f"E{n:02d}" for n in range(int(a), int(b) + 1)}
ev = [r for r in ev if r["id"] in CITED]
rf = [r for r in rf if r["id"] in CITED]
PLAIN = {  # possible funding sources named in Figure 8: what each one is, and nothing about how it might be approached
    "F01": ("The UNICEF office that covers Trinidad and Tobago. No open call was found.", "Named as a possible source only"),
    "F02": ("A shared United Nations website where civil society organisations can register.", "Named as a possible source only"),
    "F03": ("A UNESCO programme for its Member States. Requests go through each country’s National Commission.", "Named as a possible source only"),
    "F08": ("The European Union’s office in Trinidad and Tobago. The past calls we found have closed.", "Named as a possible source only"),
    "F09": ("A United Nations Development Programme report on company giving in Trinidad and Tobago, which describes it as voluntary.", "Named as a possible source only"),
}

def ev_rows():
    for r in ev:
        yield f"""<tr id="{r['id']}">
<th scope="row">{r['id']}</th>
<td>{html.escape(r['claim'])}<div class="meta">{html.escape(r['source_title'])} — {html.escape(r['publisher'])}; published {html.escape(r['publication_date'])}</div></td>
<td class="url">{links(r['url'])}</td>
<td><span class="st {status_class(r['status'])}">{html.escape(r['status'])}</span><div class="meta">Confidence: {html.escape(r['confidence'])}<br>Accessed {html.escape(r['access_date'])}</div></td>
</tr>"""

def rf_rows():
    for r in rf:
        detail, status = PLAIN.get(r['id'], (r['claim_or_detail'], r['status']))
        conf = "" if r['id'] in PLAIN else f"Confidence: {html.escape(r['confidence'])}<br>"
        yield f"""<tr id="{r['id']}">
<th scope="row">{r['id']}</th>
<td><strong>{html.escape(r['item'])}</strong> <span class="cat">{html.escape(r['category'])}</span><div>{html.escape(detail)}</div></td>
<td class="url">{links(r['url'])}</td>
<td><span class="st {'st-part' if r['id'] in PLAIN else status_class(r['status'])}">{html.escape(status)}</span><div class="meta">{conf}Accessed {html.escape(r['access_date'])}</div></td>
</tr>"""

page = f"""<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Source register — Bloom Reading Futures 2030 / READ AHEAD. (Board discussion draft)</title>
<meta name="robots" content="noindex, nofollow">
<meta name="description" content="Source register for the Bloom Reading Futures 2030 Board prospectus (READ AHEAD.), Board discussion draft.">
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
  <h1>Source register</h1>
  <p class="lede">Every source tag in the seven-page Board prospectus (for example <span class="tag">E11</span> or <span class="tag">F08</span>) links to a row below.
  Each row shows the date the source was checked. Status and confidence are recorded as found; items marked unverified or partly verified
  are not claims of fact. No funding opportunity, partnership or endorsement is asserted.</p>
  <p class="back"><a href="index.html" id="backLink">Return to the prospectus</a> <a href="../index.html" id="siteLink">READ AHEAD. campaign page</a></p>
  <nav aria-label="Register sections"><a href="#evidence">A. Evidence ({len(ev)} rows)</a> <a href="#rights">B. Rights, Goals and possible funding sources ({len(rf)} rows)</a></nav>
</div>
</header>
<main>
<section id="evidence" aria-labelledby="h-ev" tabindex="-1">
<h2 id="h-ev">A. Evidence register <span class="n">{len(ev)} sources</span></h2>
<div class="tw" tabindex="0" role="region" aria-label="Evidence register table (scrolls sideways on small screens)"><table>
<thead><tr><th scope="col">ID</th><th scope="col">Claim and source</th><th scope="col">Link</th><th scope="col">Status</th></tr></thead>
<tbody>
{''.join(ev_rows())}
</tbody></table></div>
</section>
<section id="rights" aria-labelledby="h-rf">
<h2 id="h-rf">B. Rights, Goals and possible funding sources</h2>
<p class="note">Prefixes: R = rights instruments · S = SDG targets · B = SDG branding rules · F = possible funding sources named in the prospectus.
Naming an organisation does not mean that it has agreed to anything or been asked.</p>
<div class="tw" tabindex="0" role="region" aria-label="Rights, Goals and possible funding sources table (scrolls sideways on small screens)"><table>
<thead><tr><th scope="col">ID</th><th scope="col">Item and detail</th><th scope="col">Link</th><th scope="col">Status</th></tr></thead>
<tbody>
{''.join(rf_rows())}
</tbody></table></div>
</section>
</main>
<footer class="foot"><p>External links open the publisher's site; their continued availability is not guaranteed.</p><p class="copy">© 2026 The Bloom Foundation. All rights reserved.</p></footer>
<script src="js/sources.js" defer></script>
</body>
</html>
"""
with open(OUT, "w", encoding="utf-8") as f:
    f.write(page)
print(f"wrote {OUT}: {len(ev)} evidence rows, {len(rf)} rights/funding rows")
