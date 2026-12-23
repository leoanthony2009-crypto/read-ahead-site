#!/usr/bin/env python3
"""Standalone SVG of the Bloom OS extended-value diagram (mirrors #bloom-os on the landing page at 1440).
    python3 -I build_bloom_os_svg.py SITE_ROOT OUT.svg
Fonts (Noto Sans / Noto Sans Display, SIL OFL) are embedded as base64 so the file renders the same anywhere."""
import sys, base64, os
from xml.sax.saxutils import escape as E
root, out = sys.argv[1], sys.argv[2]
F = lambda n: base64.b64encode(open(os.path.join(root, "assets/fonts", n), "rb").read()).decode()
FOREST, IVORY, IVDEEP, SAGE, LIME, MUTED, SOFT, RULE = "#183F32", "#F4EEE2", "#ECE4D4", "#DFE8DE", "#D9F653", "#52635B", "#C9D4C8", "#5D776D"
W = 1440; L = 64; C = 400; R = 1376   # label x, content x, right edge
o = []
def t(x, y, s, size=17, w=400, fill="#191919", disp=False, anchor="start"):
    fam = 'font-family="Noto Sans Display" font-stretch="87.5%"' if disp else 'font-family="Noto Sans"'
    o.append(f'<text x="{x}" y="{y}" {fam} font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}">{s}</text>')
def rect(x, y, w, h, fill): o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{fill}"/>')
def line(x1, y1, x2, y2, c, sw=1): o.append(f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" stroke="{c}" stroke-width="{sw}"/>')
def tri(x, y, c): o.append(f'<path d="M{x-8} {y} h16 l-8 14 z" fill="{c}"/>')
def step(y, n, label, on_forest=False):
    c = LIME if on_forest else FOREST
    t(L + 36, y + 15, n, 18, 700, c, True); t(L + 62, y + 15, E(label.upper()), 14, 700, c)
# header
y = 0
t(L, 90, "THE EXTENDED VALUE OF BLOOM OS", 14, 700, FOREST)
t(L, 150, "Start with reading. Build for", 56, 700, FOREST, True); t(L, 207, "education. Connect a nation.", 56, 700, FOREST, True)
for i, s in enumerate(["READ AHEAD. is the public engagement campaign;", "Bloom Reading Futures 2030 is the educational strategy.", "Bloom OS is the proposed digital infrastructure: one",
                       "connected product in which Bloom Read delivers,", "EduTrend informs and Bloom BSC directs."]):
    t(880, 100 + i * 29, E(s), 18, 400, "#191919")
o.append(f'<rect x="880.75" y="248.75" width="360" height="32" fill="none" stroke="{FOREST}" stroke-width="1.5"/>'); t(892, 270, "Proposed. Not yet built, funded or endorsed.", 15, 700, FOREST)
t(L, 330, "Read from top to bottom.", 15, 700, MUTED)
# bands 01, 02
y = 350
for n, lab, name, role, note in [("01", "The campaign", "READ AHEAD.", "Public engagement campaign", "Bringing children, schools and communities together|to build a nation of readers."),
                                  ("02", "The strategy", "Bloom Reading Futures 2030", "Educational strategy", "Stronger teaching, wider access to books|and honest local measurement.")]:
    line(L, y, R, y, FOREST); step(y + 34, n, lab)
    t(C, y + 64, E(name), 34, 700, FOREST, True); t(C, y + 92, E(role), 17, 700, FOREST); [t(880, y + 60 + k * 24, E(ln), 16, 400, "#191919") for k, ln in enumerate(note.split("|"))]
    y += 130
spine_top = 350 + 34
# forest band: 03 + 04
fy = y; rect(0, fy, W, 600, FOREST)
step(fy + 34, "03", "The infrastructure", True)
t(C, fy + 64, "Bloom OS", 34, 700, IVORY, True); t(C, fy + 92, "Proposed digital infrastructure", 17, 700, LIME)
ew = (R - C) / 3
for i, (nm, vb, does) in enumerate([("Bloom Read", "delivers", "Assess · plan · support · review"), ("EduTrend", "informs", "Measure · compare · explain"), ("Bloom BSC", "directs", "Objectives · indicators · actions")]):
    x = C + i * ew; line(x, fy + 122, x, fy + 230, RULE)
    o.append(f'<text x="{x + 16}" y="{fy + 158}" font-family="Noto Sans Display" font-stretch="87.5%" font-size="30" font-weight="700" fill="{IVORY}">{nm} <tspan fill="{LIME}">{vb}</tspan></text>')
    t(x + 16, fy + 190, does, 16, 400, SOFT)
t(C + 2 * ew + 16, fy + 214, "(BSC: Balanced Scorecard)", 14, 400, SOFT)
rect(C, fy + 230, R - C, 56, SAGE); t(C + 16, fy + 266, "All on Bloom Core", 22, 700, FOREST, True); t(C + 216, fy + 265, "Identity · data · audit · exports", 16, 700, FOREST)
cy = fy + 330; step(cy, "04", "The cycle", True)
t(C, cy + 18, "Human review links EduTrend findings to Bloom BSC objectives and assigned actions; revised evidence feeds the next cycle.", 16, 400, SOFT)
gap = 32; sw_ = (R - C - 5 * gap) / 6; sy = cy + 70
for i, (v, e) in enumerate([("Assess", "Bloom Read"), ("Analyse", "EduTrend"), ("Prioritise", "Bloom BSC"), ("Implement", "Bloom Read"), ("Review", "Evidence"), ("Report", "Approved reports")]):
    x = C + i * (sw_ + gap); line(x, sy, x + sw_, sy, SOFT, 2)
    t(x, sy + 24, f"0{i+1}", 14, 700, LIME); t(x, sy + 50, v, 22, 700, IVORY, True); t(x, sy + 72, e, 15, 400, SOFT)
    if i < 5: o.append(f'<path d="M{x + sw_ + gap/2 - 5} {sy + 36} l12 7 l-12 7 z" fill="{LIME}"/>')
x1 = C + sw_ / 2; x6 = R - sw_ / 2; ly = sy + 136
o.append(f'<path d="M{x6} {sy + 92} V{ly} H{x1} V{sy + 98}" fill="none" stroke="{LIME}" stroke-width="2"/><path d="M{x1 - 8} {sy + 98} h16 l-8 -13 z" fill="{LIME}"/>')
lab = "Evidence → professional judgement → agreed action → new evidence"
rect((x1 + x6) / 2 - 290, ly - 14, 580, 28, FOREST); t((x1 + x6) / 2, ly + 6, lab, 16, 700, IVORY, anchor="middle")
y = fy + 600
# 05 reach
line(L, y, R, y, FOREST); step(y + 34, "05", "The reach")
cw = (R - C - 3 * 24) / 4
for i, (who, sub, d) in enumerate([("Child", "Reading", ["Provision matched to", "assessed needs."]), ("School", "Support", ["Plans, owners, delivery and", "review dates."]),
                                    ("Community", "Partnership", ["Libraries, families, faith", "and civil society partners."]), ("Board and funders", "Reports", ["Authorised aggregate", "reports. No identifiable", "pupil information."])]):
    x = C + i * (cw + 24); tx = x + (16 if i == 3 else 0)
    if i == 3: rect(x, y + 32, cw, 166, IVDEEP)
    line(x, y + 33, x + cw, y + 33, FOREST, 2)
    t(tx, y + 66, who, 24, 700, FOREST, True); t(tx, y + 88, sub, 16, 700, FOREST)
    for j, s in enumerate(d): t(tx, y + 116 + j * 26, E(s), 16, 400, "#191919")
y += 230
# 06 phasing
line(L, y, R, y, FOREST); step(y + 34, "06", "The phasing")
t(C, y + 46, "Conditional strategy: further work only after evidence gates.", 16, 400, "#191919")
t(C, y + 70, "Any programme expansion follows the 2028 independent evaluation and a Board decision.", 16, 400, "#191919")
py = y + 92; line(C, py + 7, R, py + 7, FOREST, 2)
for i, (yr, nm, d) in enumerate([("2027", "Reading", ["Validate reading improvement,", "intervention management and", "institutional reporting."]),
                                 ("2028", "Schools", ["Wider school improvement,", "inclusion and professional", "development, if demand is", "demonstrated."]),
                                 ("2029", "Connect", ["Authorised integrations,", "community partnerships and", "education board infrastructure."]),
                                 ("2030+", "Caribbean", ["Explore regional expansion", "and international", "development reporting."])]):
    x = C + i * (cw + 24); rect(x, py, 14, 14, LIME if i == 0 else FOREST)
    if i == 0: o.append(f'<rect x="{x+1}" y="{py+1}" width="12" height="12" fill="none" stroke="{FOREST}" stroke-width="2"/>')
    o.append(f'<text x="{x}" y="{py + 60}" font-family="Noto Sans Display" font-stretch="87.5%" font-size="34" font-weight="700" fill="{FOREST}">{yr} <tspan font-family="Noto Sans" font-size="17">{nm}</tspan></text>')
    for j, s in enumerate(d): t(x, py + 88 + j * 22, E(s), 15, 400, "#191919")
spine_end = y + 34
# spine
line(L + 8, spine_top + 8, L + 8, fy, FOREST, 2); line(L + 8, fy, L + 8, fy + 600, LIME, 2); line(L + 8, fy + 600, L + 8, spine_end, FOREST, 2)
rect(L, spine_top, 16, 16, FOREST)
for yy, c in [(350 + 130 + 34, FOREST), (fy + 34, LIME), (cy, LIME), (fy + 600 + 34, FOREST), (spine_end, FOREST)]: tri(L + 8, yy, c)
y = py + 200
# safeguards
line(L, y, R, y, FOREST, 2); t(L + 36, y + 40, "SAFEGUARDS", 14, 700, FOREST)
sg = [["Professional educators determine support needs."], ["The system does not diagnose automatically or", "make high-stakes educational decisions."],
      ["Not a public school league table: it supports", "improvement, not punishment."], ["All data access requires role, lawful purpose", "and permission."]]
hw = (R - C - 24) / 2
for i, ls in enumerate(sg):
    x = C + (i % 2) * (hw + 24); yy = y + 40 + (i // 2) * 76
    for j, s in enumerate(ls): t(x, yy + j * 24, E(s), 16, 700, FOREST)
    line(x, yy + 48 - (0 if len(ls) > 1 else 0), x + hw, yy + 48, FOREST)
t(C, y + 210, "Summarised from the Bloom OS blueprint (December 2026). Names, stages and dates are proposals.", 15, 400, MUTED)
H = y + 260
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}" role="img" aria-labelledby="t d">
<title id="t">The extended value of Bloom OS (proposed)</title>
<desc id="d">Read from top to bottom. 01 The campaign: READ AHEAD., the public engagement campaign. 02 The strategy: Bloom Reading Futures 2030, the educational strategy. 03 The infrastructure: Bloom OS, proposed digital infrastructure, in which Bloom Read delivers (assess, plan, support, review), EduTrend informs (measure, compare, explain) and Bloom BSC, a Balanced Scorecard, directs (objectives, indicators, actions), all on Bloom Core (identity, data, audit, exports). 04 The cycle: Assess, Analyse, Prioritise, Implement, Review, Report, then back to Assess; evidence, professional judgement, agreed action, new evidence. 05 The reach: Child, reading; School, support; Community, partnership; Board and funders, authorised aggregate reports with no identifiable pupil information. 06 The phasing, conditional on evidence gates: 2027 Reading, 2028 Schools, 2029 Connect, 2030+ Caribbean; any programme expansion follows the 2028 independent evaluation and a Board decision. Safeguards: professional educators determine support needs; no automatic diagnosis or high-stakes educational decisions by the system; not a public school league table; all data access requires role, lawful purpose and permission. Proposed. Not yet built, funded or endorsed.</desc>
<style>
@font-face {{ font-family: "Noto Sans Display"; src: url(data:font/woff2;base64,{F("noto-sans-display-latin-wdth-normal.woff2")}) format("woff2"); font-weight: 100 900; font-stretch: 62.5% 100%; }}
@font-face {{ font-family: "Noto Sans"; src: url(data:font/woff2;base64,{F("noto-sans-latin-400-normal.woff2")}) format("woff2"); font-weight: 400; }}
@font-face {{ font-family: "Noto Sans"; src: url(data:font/woff2;base64,{F("noto-sans-latin-700-normal.woff2")}) format("woff2"); font-weight: 700; }}
</style>
<rect width="{W}" height="{H}" fill="{IVORY}"/>
{chr(10).join(o)}
</svg>
'''
open(out, "w").write(svg); print(out, W, H)
