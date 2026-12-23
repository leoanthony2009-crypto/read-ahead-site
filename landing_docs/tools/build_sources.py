#!/usr/bin/env python3
"""Build the PUBLIC source register (site/sources.html) for the READ AHEAD. landing page.

Council ruling (skeptic M4): the public register carries ONLY the source IDs that the landing
page cites. No F (funding), FW (framework) or L (link-check) rows, no "use / recommended action"
column and no pointer to the Board prospectus. The full register stays at reader/sources.html.

    SITE_ROOT=/tmp/bloom_work/v4/site python3 -I landing_docs/tools/build_sources.py [full_register.html]

Rows are copied verbatim from the fact-checked full register except that the last column
(internal editorial action) is dropped. The script fails if an ID cited in index.html is
missing from the full register, so the page can never link to a row that does not exist."""
import re, sys, pathlib

import os
# The deployable folder. Tools live outside it (landing_docs/tools); override with SITE_ROOT.
SITE = pathlib.Path(os.environ.get("SITE_ROOT", "/tmp/bloom_work/v4/site")).resolve()
SRC = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/bloom_work/site/sources.html")
OUT = SITE / "sources.html"

full = SRC.read_text(encoding="utf-8")
index = (SITE / "index.html").read_text(encoding="utf-8")
ORDER = "ERSB"
cited = sorted(set(re.findall(r'href="sources\.html#([A-Z]+\d+)"', index)),
               key=lambda i: (ORDER.index(i[0]) if i[0] in ORDER else 9, int(re.sub(r"\D", "", i))))
bad = [i for i in cited if not re.fullmatch(r"[ERSB]\d\d", i)]
if bad:
    sys.exit(f"index.html cites non-public register IDs: {bad}")

rows = {m.group(1): m.group(0) for m in re.finditer(r'<tr id="([A-Z]+\d+)">.*?</tr>', full, re.S)}
missing = [i for i in cited if i not in rows]
if missing:
    sys.exit(f"cited IDs missing from the full register: {missing}")


def public_row(r):
    rid = re.match(r'<tr id="([^"]+)"', r).group(1)
    cells = [m.group(0) for m in re.finditer(r"<t([hd])\b.*?</t\1>", r, re.S)]
    assert len(cells) == 5, (rid, len(cells))
    return '<tr id="{}">\n{}\n</tr>'.format(rid, "\n".join(cells[:4]))


def table(ids, label, head2):
    body = "".join(public_row(rows[i]) for i in ids)
    return (f'<div class="tw" tabindex="0" role="region" aria-label="{label} (scrolls sideways on small screens)"><table>\n'
            f'<thead><tr><th scope="col">ID</th><th scope="col">{head2}</th><th scope="col">Link</th>'
            f'<th scope="col">Status and date accessed</th></tr></thead>\n<tbody>\n{body}\n</tbody></table></div>')


ev = [i for i in cited if i[0] == "E"]
rt = [i for i in cited if i[0] in "RSB"]
main = f'''<div class="wrap reg-body">
<section id="evidence" tabindex="-1" aria-labelledby="h-ev">
<h2 id="h-ev">A. Evidence <span class="n">{len(ev)} sources</span></h2>
{table(ev, "Evidence sources table", "Claim and source")}
</section>
<section id="rights" aria-labelledby="h-rf">
<h2 id="h-rf">B. Rights, Sustainable Development Goals and branding rules <span class="n">{len(rt)} sources</span></h2>
<p class="note">Prefixes: R = rights instruments, S = Sustainable Development Goal targets, B = rules on using the Goals’ name and icons.</p>
{table(rt, "Rights, Goals and branding sources table", "Item and detail")}
</section>
</div>'''

page = f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Source register. READ AHEAD. A Bloom Foundation initiative.</title>
<meta name="description" content="The sources behind every external fact on the READ AHEAD. campaign page.">
<meta name="theme-color" content="#183F32">
<link rel="icon" href="assets/brand/favicon.svg" type="image/svg+xml">
<link rel="icon" href="assets/brand/favicon-32.png" type="image/png" sizes="32x32">
<link rel="stylesheet" href="css/site.css?v=4.6">
<link rel="stylesheet" href="css/sources.css?v=4.6">
</head>
<body class="sources">
<a class="skip" href="#evidence">Skip to register</a>
<header class="masthead">
  <div class="wrap masthead__bar">
    <a class="masthead__logo" href="index.html"><img src="assets/brand/read-ahead-reverse.svg" width="710" height="405" alt="READ AHEAD. campaign page"></a>
    <a class="btn btn--lime-line" href="index.html">Back to the campaign</a>
  </div>
</header>
<main id="main" tabindex="-1">
<div class="reg-top">
  <div class="wrap">
    <h1 class="h2">Source register</h1>
    <p class="lede">Every source tag on the campaign page (for example <span class="tag">E35</span> or <span class="tag">R02</span>) links to a row below. All sources were accessed on 5 December 2026.</p>
    <nav class="reg-nav" aria-label="Register sections"><a href="#evidence">A. Evidence ({len(ev)})</a> <a href="#rights">B. Rights, Goals and branding rules ({len(rt)})</a></nav>
  </div>
</div>
{main}
</main>
<footer class="footer">
  <div class="wrap">
    <p>Rows are copied from Bloom’s fact-checked source register and list only the sources cited on the campaign page. Status is recorded as found. External links open the publisher’s site in a new tab; their continued availability is not guaranteed.</p>
    <p class="footer__status">READ AHEAD. is a proposed Bloom Foundation campaign. The name is not yet trademark-cleared and the Year of Reading, from September 2027, is a proposal. Nothing is funded, endorsed or committed by any government, the United Nations or any partner.</p>
    <p class="footer__copy">© 2026 The Bloom Foundation. All rights reserved.</p>
  </div>
</footer>
</body>
</html>
'''
OUT.write_text(page, encoding="utf-8")
print("wrote", OUT, len(page), "bytes;", len(ev) + len(rt), "rows:", " ".join(ev + rt))
