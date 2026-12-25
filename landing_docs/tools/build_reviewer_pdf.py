#!/usr/bin/env python3
"""Make the PDF version of the reviewer page (A4, three pages) from site/reviewers.html, so the wording never differs.

    python3 landing_docs/tools/build_reviewer_pdf.py OUT.pdf      (needs node with playwright, and pypdf; set CHROME to use an installed Chrome)

Every button is a link to the live website; page 3 can also be printed and filled in by hand."""
import json, pathlib, re, subprocess, sys, tempfile
from pypdf import PdfReader, PdfWriter
SITE = pathlib.Path(__file__).resolve().parents[2] / "site"
LIVE = "https://curious-lolly-e5784c.netlify.app/"
src = (SITE / "reviewers.html").read_text()
one = lambda pat: re.search(pat, src, re.S)[1].strip()
docs = ""
for li in re.findall(r'<li class="doc">(.*?)</li>', src, re.S):
    g = lambda p: re.search(p, li, re.S)[1]
    name, pdf = g(r"<h3[^>]*>(.*?)</h3>"), g(r'href="([^"]+\.pdf)" download')
    label = re.sub("^Download", "Open", g(r"download=[^>]*>(.*?)</a>"))
    docs += f'<li><a href="{LIVE}{pdf}"><img src="{(SITE / g(chr(60) + "img src=" + chr(34) + "([^" + chr(34) + "]+)")).as_uri()}" alt=""></a><h2>{name}</h2><p>{g(chr(34) + "doc__t" + chr(34) + ">(.*?)</p>")}</p><p class="meta">{g(chr(34) + "doc__meta" + chr(34) + ">(.*?)</p>")}</p><a class="btn" href="{LIVE}{pdf}">{label}</a></li>'
rates = "".join(f'<tr><th scope="row">{t}</th>' + "<td><i></i></td>" * 6 + "</tr>" for t in re.findall(r'fb__rate"><legend>(.*?)</legend>', src))
asks = re.findall(r'<label for="fb-(?:prevent|change|fix)">(.*?)</label>', src)
privacy = one(r"describe any child\.</strong></p>\s*<p>(.*?)</p>").replace("this website, stores them and checks them", "the website, stores online answers and checks them").replace("shared this page", "shared this")
roles = "".join(f"<span><i></i> {r}</span>" for r in re.findall(r"<option>(.*?)</option>", src))
foot = f'<footer><span>A Bloom Foundation initiative. Drafts of December 2026.</span><span>{one(r"footer__copy.>(.*?)</p>")}</span></footer>'
FORM = LIVE + "reviewers.html#feedback"
fonts = "".join(f'@font-face{{font-family:"{fam}";src:url("{(SITE / "assets/fonts" / file).as_uri()}");font-weight:{w};font-stretch:62.5% 100%}}' for fam, file, w in
    [("ND", "noto-sans-display-latin-wdth-normal.woff2", "100 900"), ("NS", "noto-sans-latin-400-normal.woff2", 400), ("NS", "noto-sans-latin-700-normal.woff2", 700)])
page = f"""<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><title>READ AHEAD. Draft documents for review</title><style>{fonts}
@page{{size:A4;margin:0}} *{{box-sizing:border-box;margin:0;padding:0}} body{{font:400 11pt/1.45 NS;color:#191919;-webkit-print-color-adjust:exact}}
section{{position:relative;width:210mm;height:297mm;padding:16mm 16mm 22mm;break-after:page;overflow:hidden}} section:last-of-type{{break-after:auto}}
h1,h2,.h{{font-family:ND;font-stretch:75%;font-weight:800;color:#183F32;line-height:1.05}} h1{{font-size:36pt}} h2{{font-size:17pt}} ul{{list-style:none}} a{{color:inherit}}
.dark{{background:#183F32;color:#F4EEE2}} .dark h1,.dark h2{{color:#F4EEE2}} .logo{{width:32mm;display:block;margin-bottom:14mm}} .lede{{font-size:13pt;margin-top:5mm;max-width:165mm}}
.status{{border:1.5px solid #D9F653;padding:3.5mm 4mm;margin:7mm 0 10mm}} .status strong{{color:#D9F653}}
.docs{{display:grid;grid-template-columns:repeat(2,68mm);grid-template-rows:auto auto 1fr auto auto;gap:0 14mm}} .docs li{{display:grid;grid-row:span 5;grid-template-rows:subgrid}} .docs img{{width:44mm;display:block;border:1px solid #8FA398}}
.docs h2{{margin:4mm 0 1.5mm}} .docs .meta{{font-weight:700;margin:2.5mm 0 3mm;font-size:10pt}} .btn{{display:block;background:#D9F653;color:#183F32;font-weight:700;text-align:center;text-decoration:none;padding:3.2mm 2mm}}
.tip{{margin-top:7mm}} footer{{position:absolute;left:16mm;right:16mm;bottom:10mm;display:flex;justify-content:space-between;font-size:9pt;border-top:1px solid currentColor;padding-top:2mm}}
.white h1{{font-size:28pt;margin-bottom:4mm}} .rows{{margin:5mm 0 10mm}} .rows div{{display:grid;grid-template-columns:52mm 1fr;padding:3mm 0;border-top:1px solid #B9C6BD}} dt{{font-weight:700;color:#183F32}}
.ticks{{margin:3mm 0 9mm}} .ticks li{{padding-left:6mm;position:relative;margin-bottom:2.2mm}} .ticks li:before{{content:"";position:absolute;left:0;top:2.4mm;width:3.2mm;height:.8mm;background:#183F32}}
.form h1{{margin-bottom:3mm}} .form .btn{{margin:4mm 0;font-size:12.5pt;padding:4mm}} .form{{font-size:10pt}} i{{display:inline-block;width:4.2mm;height:4.2mm;border:1.4px solid #183F32;vertical-align:-.8mm;background:#fff}}
.roles{{display:grid;grid-template-columns:repeat(3,auto);gap:1.6mm 5mm;margin:2mm 0 4mm}} table{{width:100%;border-collapse:collapse}} th,td{{border-top:1px solid #B9C6BD;padding:1.6mm .5mm;text-align:center}} tbody th{{text-align:left;font-weight:400;width:auto;padding-left:0}} th+th,td{{width:14mm}} tr>:last-child{{width:20mm}} thead th{{font-size:8.5pt;line-height:1.2;color:#183F32;vertical-align:bottom;border:0}}
.q{{font-weight:700;color:#183F32;margin-top:4mm}} .line{{border-bottom:1px solid #8FA398;height:6.6mm}} .note{{background:#DFE8DE;padding:3mm 4mm;margin-top:5mm}} .who{{display:grid;grid-template-columns:1fr 1fr;gap:8mm;margin-top:4mm}} .who span{{border-bottom:1px solid #8FA398;padding-bottom:1mm}}
</style></head><body>
<section class="dark"><img class="logo" src="{(SITE / "assets/brand/read-ahead-reverse.svg").as_uri()}" alt="READ AHEAD."><h1>{one(r"<h1[^>]*rv__title[^>]*>(.*?)</h1>")}</h1><p class="lede">{one(r'<p class="lede">(.*?)</p>')}</p><p class="status">{one(r'hero__status">(.*?)</p>')}</p><ul class="docs">{docs}</ul><p class="tip">The buttons open the documents online, so you need an internet connection.</p>{foot}</section>
<section class="white"><h1>Where to start</h1><p>Nobody needs to read all of it. Begin with the summary, then these pages of the full programme.</p><dl class="rows">{one(r'<dl class="rows">(.*?)</dl>')}</dl><h2>What we would like feedback on</h2><ul class="ticks">{one(r'feedback on</h2>\s*<ul class="ticks">(.*?)</ul>')}</ul><h2>What you should know</h2><ul class="ticks">{one(r'What you should know</h2>\s*<ul class="ticks">(.*?)</ul>')}</ul>{foot}</section>
<section class="white form"><h1>Give feedback</h1><p>It takes about five minutes online. You can also print this page, fill it in and give it to the person who shared it with you.</p><a class="btn" href="{FORM}">Open the feedback form online</a>
<p class="q">I am a</p><div class="roles">{roles}</div><table><thead><tr><th></th><th>1<br>Strongly disagree</th><th>2</th><th>3</th><th>4</th><th>5<br>Strongly agree</th><th>Not enough information</th></tr></thead><tbody>{rates}</tbody></table>
{"".join(f'<p class="q">{q}</p>' + '<div class="line"></div>' * 2 for q in asks)}<div class="who"><span>Name (if you wish)</span><span>Email (only if you would like a reply)</span></div><p class="note"><strong>Please do not name or describe any child.</strong> {privacy}</p>{foot}</section></body></html>"""
out = pathlib.Path(sys.argv[1])
with tempfile.TemporaryDirectory() as d:
    h, raw = pathlib.Path(d) / "p.html", pathlib.Path(d) / "p.pdf"
    h.write_text(page)
    js = ("const {chromium}=require('playwright');(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME||undefined}),p=await b.newPage();await p.goto(%s);await p.evaluate(()=>document.fonts.ready);"
          "const o=await p.evaluate(()=>[...document.querySelectorAll('section')].map(s=>{const f=s.querySelector('footer').getBoundingClientRect().top;return Math.round(f-Math.max(...[...s.children].filter(e=>e.tagName!='FOOTER').map(e=>e.getBoundingClientRect().bottom)))}));"
          "console.log('space above each footer, px:',o.join(' '));if(o.some(x=>x<4))process.exitCode=1;await p.pdf({path:%s,preferCSSPageSize:true,printBackground:true,tagged:true});await b.close()})()") % (json.dumps(h.as_uri()), json.dumps(str(raw)))
    subprocess.run(["node", "-e", js], check=True)
    w = PdfWriter(clone_from=PdfReader(raw))
    w.add_metadata({"/Title": "READ AHEAD. Draft documents for review", "/Author": "W. Gopaul", "/Creator": "READ AHEAD."})
    w.write(out)
print(out, len(PdfReader(out).pages), "pages", round(out.stat().st_size / 1e6, 2), "MB")
