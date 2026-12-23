#!/usr/bin/env python3
"""Point the PDF's links at the published site. Chrome writes absolute file:// URIs for the source tags
(file:///…/reader/sources.html#E01), which break once the PDF is shared or downloaded on its own.
Every /URI that points into this folder is rewritten to BASE + path (and links into the parent folder to
SITE + path), so a source tag in a downloaded PDF opens the register entry on the live site:
    https://unique-bienenstitch-3cf709.netlify.app/reader/sources.html#E01
Change BASE (and SITE) here if the site moves; it is the only place the address is set.
Each rewritten link also gets a /Contents description (PDF/UA: links need alternate text).
Bookmarks: Chrome drops the space at a soft line break in heading text ("Nationof Readers"), so each
outline title is replaced by the matching heading text from index.html (matched ignoring whitespace).
Structure tree, outline and fonts are cloned unchanged.
Metadata (v4.4): Author "The Bloom Foundation", a Subject, a /Copyright entry and an XMP packet (dc:title, dc:creator,
dc:description, dc:rights, xmpRights:Marked) that agrees with the Info dictionary; Title, Producer and dates are kept. Usage: python3 -I tools/relink_pdf.py file.pdf"""
import sys, os, re, html as H
from pypdf import PdfReader, PdfWriter
from pypdf.generic import NameObject, TextStringObject, StreamObject
from xml.sax.saxutils import escape as xesc

BASE = "https://unique-bienenstitch-3cf709.netlify.app/reader/"   # the reader folder on the live site
SITE = BASE.rsplit("/reader/", 1)[0] + "/"                         # the landing page (parent folder)

here = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
pdf = sys.argv[1]
prefix = "file://" + here + "/"
parent = "file://" + os.path.dirname(here) + "/"
r = PdfReader(pdf)
w = PdfWriter(clone_from=r)
w.pdf_header = r.pdf_header  # keep the source version (Chrome: 1.4, needed for tagged PDF)
n = 0
for page in w.pages:
    for a in page.get("/Annots", []) or []:
        annot = a.get_object(); act = annot.get("/A")
        if not act: continue
        act = act.get_object(); uri = str(act.get("/URI", ""))
        if uri.startswith(prefix): new = BASE + uri[len(prefix):]
        elif uri.startswith(parent): new = SITE + uri[len(parent):]
        else: continue
        act[NameObject("/URI")] = TextStringObject(new); n += 1
        frag = new.split("#", 1)[1] if "#" in new else ""
        desc = ("Source " + frag + " in the evidence and funding register") if frag and "sources.html" in new else ("Link: " + new)
        annot[NameObject("/Contents")] = TextStringObject(desc)
src = open(os.path.join(here, "index.html"), encoding="utf-8").read()
heads = [re.sub(r"\s+", " ", H.unescape(re.sub(r"<[^>]+>", " ", m))).strip() for m in re.findall(r"<h[23][^>]*>(.*?)</h[23]>", src, re.S)]
heads = [re.sub(r"\s+([.,])", r"\1", t) for t in heads]
key = lambda t: re.sub(r"\s+", "", t)
bymap = {key(t): t for t in heads}
fixed = 0
def fix(node):
    global fixed
    while node is not None:
        o = node.get_object(); t = str(o.get("/Title", ""))
        if key(t) in bymap and bymap[key(t)] != t:
            o[NameObject("/Title")] = TextStringObject(bymap[key(t)]); fixed += 1
        if "/First" in o: fix(o["/First"])
        node = o.get("/Next")
if "/Outlines" in w._root_object and "/First" in w._root_object["/Outlines"].get_object():
    fix(w._root_object["/Outlines"].get_object()["/First"])
# Document metadata (v4.4). The copyright line is the one in every page footer.
AUTHOR = "The Bloom Foundation"
RIGHTS = "\u00a9 2026 The Bloom Foundation. All rights reserved."
SUBJECT = "Board prospectus (discussion draft) for Bloom Reading Futures 2030 and the proposed READ AHEAD. campaign, Trinidad and Tobago. " + RIGHTS
info = dict(r.metadata or {})
title = str(info.get("/Title", ""))
w.add_metadata({"/Creator": AUTHOR, "/Author": AUTHOR, "/Subject": SUBJECT, "/Copyright": RIGHTS})
def xmp_date(d):
    m = re.match(r"D:(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)", str(d or ""))
    return f"{m[1]}-{m[2]}-{m[3]}T{m[4]}:{m[5]}:{m[6]}Z" if m else ""
cd, md = xmp_date(info.get("/CreationDate")), xmp_date(info.get("/ModDate"))
alt = lambda v: f'<rdf:Alt><rdf:li xml:lang="x-default">{xesc(v)}</rdf:li></rdf:Alt>'
xmp = f"""<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?>
<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#">
<rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"
 xmlns:pdf="http://ns.adobe.com/pdf/1.3/" xmlns:xmp="http://ns.adobe.com/xap/1.0/">
<dc:format>application/pdf</dc:format>
<dc:title>{alt(title)}</dc:title>
<dc:creator><rdf:Seq><rdf:li>{xesc(AUTHOR)}</rdf:li></rdf:Seq></dc:creator>
<dc:description>{alt(SUBJECT)}</dc:description>
<dc:rights>{alt(RIGHTS)}</dc:rights>
<xmpRights:Marked>True</xmpRights:Marked>
<pdf:Producer>{xesc(str(info.get("/Producer", "")))}</pdf:Producer>
<xmp:CreatorTool>{xesc(str(info.get("/Creator", "")))}</xmp:CreatorTool>
{f"<xmp:CreateDate>{cd}</xmp:CreateDate>" if cd else ""}{f"<xmp:ModifyDate>{md}</xmp:ModifyDate>" if md else ""}
</rdf:Description></rdf:RDF></x:xmpmeta>
<?xpacket end="w"?>""".encode("utf-8")
ms = StreamObject(); ms.set_data(xmp)
ms[NameObject("/Type")] = NameObject("/Metadata"); ms[NameObject("/Subtype")] = NameObject("/XML")
w._root_object[NameObject("/Metadata")] = w._add_object(ms)
tmp = pdf + ".tmp"
with open(tmp, "wb") as f: w.write(f)
os.replace(tmp, pdf)
print(f"relink_pdf: {n} links pointed at {BASE}; {fixed} bookmark titles respaced; metadata: Author, Subject, Copyright, XMP dc:rights")
