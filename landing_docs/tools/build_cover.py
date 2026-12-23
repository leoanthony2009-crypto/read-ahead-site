#!/usr/bin/env python3
"""Render the Board prospectus cover (page 1 of the PDF) into the landing page's responsive cover images.
Re-run after the final PDF is integrated so the landing page shows the current cover:
    SITE_ROOT=/tmp/bloom_work/v4/site python3 -I landing_docs/tools/build_cover.py /tmp/bloom_work/v4/site/reader/Bloom_Reading_Futures_2030_Prospectus.pdf
Writes assets/brand/prospectus-cover-{460,920}.webp and prospectus-cover.jpg (640 px fallback)."""
import subprocess, sys, tempfile, os
from PIL import Image
pdf = sys.argv[1]
# The deployable folder. Tools live outside it (landing_docs/tools); override with SITE_ROOT.
out = os.path.join(os.environ.get("SITE_ROOT", "/tmp/bloom_work/v4/site"), "assets", "brand")
with tempfile.TemporaryDirectory() as td:
    subprocess.run(["pdftoppm", "-f", "1", "-l", "1", "-r", "220", "-png", pdf, os.path.join(td, "c")], check=True)
    src = Image.open(os.path.join(td, sorted(os.listdir(td))[0])).convert("RGB")
for w, fmt, name in [(460, "WEBP", "prospectus-cover-460.webp"), (920, "WEBP", "prospectus-cover-920.webp"), (640, "JPEG", "prospectus-cover.jpg")]:
    h = round(src.height * w / src.width)
    im = src.resize((w, h), Image.LANCZOS)
    kw = {"quality": 82, "method": 6} if fmt == "WEBP" else {"quality": 84, "optimize": True, "progressive": True}
    im.save(os.path.join(out, name), fmt, **kw)
    print(name, w, h, os.path.getsize(os.path.join(out, name)))
