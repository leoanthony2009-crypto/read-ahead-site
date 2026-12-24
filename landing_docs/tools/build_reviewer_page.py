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
left = re.findall(r'(?:src|href)="(?!data:|#|https:)[^"]{1,80}', html)
if left or 'url("../' in html: sys.exit(f"still points at local files: {left}")
pathlib.Path(sys.argv[1]).write_text(html)
print(sys.argv[1], round(len(html) / 1e6, 1), "MB,", html.count("data:application/pdf"), "PDFs inside")
