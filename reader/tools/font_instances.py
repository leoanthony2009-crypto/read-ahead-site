#!/usr/bin/env python3
# Usage: python3 -I tools/font_instances.py assets/fonts/noto-sans-display-latin-wdth-normal.woff2 assets/fonts
# Static instances of the reader's own variable Noto Sans Display (OFL) for the print/PDF build (v4.2, O-i).
import sys, os
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer
SRC = sys.argv[1]; OUT = sys.argv[2]
COMBOS = [(400, 87.5), (500, 87.5), (700, 87.5), (800, 87.5), (800, 75), (900, 62.5)]
for w, s in COMBOS:
    f = TTFont(SRC)
    inst = instancer.instantiateVariableFont(f, {"wght": w, "wdth": s}, updateFontNames=False)
    # unique PostScript/full names so the PDF lists each instance distinctly
    tag = f"W{w}S{str(s).replace('.', '_')}"
    for rec in inst["name"].names:
        if rec.nameID in (4, 6):
            base = rec.toUnicode()
            rec.string = (base.replace("-Regular", "") + ("-" if rec.nameID == 6 else " ") + tag)
    inst.flavor = "woff2"
    p = os.path.join(OUT, f"noto-sans-display-static-{w}-{str(s).replace('.', '_')}.woff2")
    inst.save(p); print(p, os.path.getsize(p))
