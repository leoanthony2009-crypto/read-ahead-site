#!/usr/bin/env python3
"""Contact sheet of PNGs: python3 -I tools/sheet.py out.png cols in1.png in2.png ..."""
import sys
from PIL import Image
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
ims = [Image.open(f).convert("RGB") for f in files]
w = max(i.width for i in ims); h = max(i.height for i in ims); rows = (len(ims) + cols - 1) // cols
s = Image.new("RGB", (w * cols + 8 * (cols - 1), h * rows + 8 * (rows - 1)), (120, 120, 120))
for k, i in enumerate(ims): s.paste(i, ((k % cols) * (w + 8), (k // cols) * (h + 8)))
s.save(out); print(out, s.size)
