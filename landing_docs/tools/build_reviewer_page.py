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
# The whole form is in the file. "Send feedback" posts to the website in a new tab, so the answers here are never lost; if that
# cannot be reached, the reviewer can copy or save the answers and send them back.
BACK = """<section class="fb__back">
        <h2 class="h3">If sending does not work</h2>
        <p>Sending needs an internet connection and opens a thank-you page. If you do not see that page, copy or save your answers and send them to the person who shared this file with you.</p>
        <div class="actions"><button class="btn btn--line" type="button" id="fb-copy">Copy my answers</button><button class="btn btn--line" type="button" id="fb-save">Save my answers</button></div>
        <p id="fb-said" role="status"></p>
        <p class="fb__q" id="fb-out" hidden><label for="fb-text">Your answers</label><textarea id="fb-text" rows="12" readonly></textarea></p>
      </section>
    </form>"""
html, n = re.subn(r'action="/thank-you\.html"', f'action="{LIVE}thank-you.html" target="_blank" rel="noopener"', html)
html, m = re.subn(r"</form>", lambda _: BACK, html)
if (n, m) != (1, 1): sys.exit("feedback form not found")
html = re.sub(r'<script src="(js/reviewers\.js)[^"]*"></script>', lambda m: "<script>\n" + (SITE / m[1]).read_text() + (pathlib.Path(__file__).parent / "offline_form.js").read_text() + "</script>", html)
# Phones often show an emailed page in a preview that cannot save files or run the form, so say where to go instead.
html, k = re.subn(r'(</ul>\n)(  </div>\n</section>\n<section class="rv__guide">)', lambda m: m[1] + '    <p class="rv__tip">On a phone or tablet, if a download does not start, press <strong>Open</strong> instead. It needs an internet connection.</p>\n' + m[2], html, count=1)
html, l = re.subn(r'(<main[^>]*>\n)', lambda m: m[1] + f'<noscript><p class="rv__pre">This is a preview, so downloads and the form may not work here. <a href="{LIVE}reviewers.html">Open the web page instead</a>.</p></noscript>\n', html, count=1)
if (k, l) != (1, 1): sys.exit("page layout has changed")
left = re.findall(r'(?:src|href)="(?!data:|#|https:)[^"]{1,80}', html)
if left or 'url("../' in html: sys.exit(f"still points at local files: {left}")
pathlib.Path(sys.argv[1]).write_text(html)
print(sys.argv[1], round(len(html) / 1e6, 1), "MB,", html.count("data:application/pdf"), "PDFs inside")
