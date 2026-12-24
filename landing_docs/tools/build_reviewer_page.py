#!/usr/bin/env python3
"""Make the one-file reviewer page from site/reviewers.html.

    python3 -I landing_docs/tools/build_reviewer_page.py OUT.html

The result needs no other files: styles, fonts, pictures and the three PDFs are inside it, so a reviewer can open it from an
email and download every document without a login or the website. "Open" links go to the public website."""
import base64, mimetypes, pathlib, re, sys
SITE = pathlib.Path(__file__).resolve().parents[2] / "site"
LIVE = "https://curious-lolly-e5784c.netlify.app/"
TYPES = {".webp": "image/webp", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".pdf": "application/pdf"}

def data(path):
    p = SITE / path.split("?")[0]
    return f"data:{TYPES.get(p.suffix) or mimetypes.guess_type(p.name)[0]};base64,{base64.b64encode(p.read_bytes()).decode()}"

html = (SITE / "reviewers.html").read_text()
css = (SITE / "css/site.css").read_text()
css = re.sub(r'url\("\.\./([^"]+)"\) format\("woff2-variations"\),\s*', "", css)
css = re.sub(r'url\("\.\./([^"]+)"\)', lambda m: f'url("{data(m[1])}")', css)
html = re.sub(r'<link rel="(?:preload|icon)"[^>]*>\n', "", html)
html = re.sub(r'<link rel="stylesheet" href="css/site\.css[^>]*>', lambda m: f"<style>\n{css}\n</style>", html)
html = re.sub(r'<source [^>]*>', "", html)
html = re.sub(r'(<img [^>]*?src=")([^"]+)"', lambda m: f'{m[1]}{data(m[2])}"', html)
html = re.sub(r'<a ([^>]*?)href="([^"]+\.pdf)" download="([^"]+)"', lambda m: f'<a {m[1]}href="{data(m[2])}" download="{m[3]}"', html)
html = re.sub(r'href="(?!data:|#|https?:)([^"]+)"', lambda m: f'href="{LIVE}{m[1]}" target="_blank"', html).replace('rel="nofollow"', 'rel="noopener"')
# A file opened from an email has no website of its own to send answers to, so this copy links to the online form and lists the questions.
ONLINE = """<p class="rv__go"><a class="btn btn--forest" href="%sreviewers.html#feedback" target="_blank" rel="noopener">Open the feedback form</a></p>
    <p>The form is online, so you need an internet connection. You can also send your answers to the person who shared this file with you:</p>
    <ul class="ticks">
      <li>What is your role, and which documents did you read?</li>
    </ul>
    <p>Rate each statement from 1 (strongly disagree) to 5 (strongly agree), or say “not enough information”:</p>
    <ul class="ticks">
      <li>1. The programme’s purpose and intended outcomes are clear.</li>
      <li>2. The proposed activities are realistic for participating schools.</li>
      <li>3. The training and resources appear sufficient for implementation.</li>
      <li>4. Safeguarding, inclusion and workload risks have been adequately considered.</li>
      <li>5. I would support progressing to a carefully controlled pilot, subject to any identified changes.</li>
    </ul>
    <p>Then two open questions:</p>
    <ul class="ticks">
      <li>What would prevent this programme from working?</li>
      <li>What must change before you would support a pilot?</li>
    </ul>
    <p><strong>Please do not name or describe any child.</strong></p>""" % LIVE
html, n = re.subn(r"<!-- form -->.*?<!-- /form -->", lambda m: ONLINE, html, flags=re.S)
if n != 1: sys.exit("feedback form not found")
html = re.sub(r'<script src="(js/reviewers\.js)[^"]*"></script>', lambda m: "<script>\n" + (SITE / m[1]).read_text() + "</script>", html)
left = re.findall(r'(?:src|href)="(?!data:|#|https:)[^"]{1,80}', html)
if left or 'url("../' in html: sys.exit(f"still points at local files: {left}")
pathlib.Path(sys.argv[1]).write_text(html)
print(sys.argv[1], round(len(html) / 1e6, 1), "MB,", html.count("data:application/pdf"), "PDFs inside")
