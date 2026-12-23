#!/usr/bin/env python3
"""Colour-area share of a full-page screenshot: each pixel is assigned to the nearest brand colour.
    python3 -I tools/colour_share.py qa/index-1440-full.png  -> JSON percentages"""
import sys, json
from PIL import Image
PAL = {"forest": (0x18, 0x3F, 0x32), "lime": (0xD9, 0xF6, 0x53), "ivory": (0xF4, 0xEE, 0xE2), "ivory_deep": (0xEC, 0xE4, 0xD4), "white": (0xFF, 0xFF, 0xFF),
       "sage": (0xDF, 0xE8, 0xDE), "blue": (0x28, 0x3B, 0xD1), "ink": (0x19, 0x19, 0x19), "coral": (0xEF, 0x58, 0x43)}
im = Image.open(sys.argv[1]).convert("RGB")
im = im.resize((im.width // 4, im.height // 4), Image.NEAREST)
names = list(PAL); cols = [PAL[n] for n in names]
counts = dict.fromkeys(names, 0)
for (n, px) in im.getcolors(maxcolors=1 << 24):
    best = min(range(len(cols)), key=lambda i: sum((a - b) ** 2 for a, b in zip(px, cols[i])))
    counts[names[best]] += n
tot = sum(counts.values())
out = {k: round(100 * v / tot, 1) for k, v in counts.items()}
out["ivory_group"] = round(out["ivory"] + out["ivory_deep"], 1)
out["light_total"] = round(out["ivory"] + out["ivory_deep"] + out["white"], 1)
print(json.dumps(out))
