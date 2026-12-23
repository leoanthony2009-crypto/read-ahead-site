#!/usr/bin/env python3
"""Copy-fidelity check for the READ AHEAD. Board prospectus reader (index.html).
Every sentence of the council-checked flipbook (/tmp/bloom_work/flipbook/index.html, or $COUNCIL_REF)
must appear verbatim in index.html (whitespace and source-tag text ignored; page chrome, run-heads,
the noscript note and page cross-references are excluded).
The only allowed differences are listed in DELIBERATE below; each is printed as a NOTE.
Usage: python3 tools/copy_check.py"""
import re, sys, html, os
from html.parser import HTMLParser
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class T(HTMLParser):
    def __init__(s): super().__init__(); s.out=[]; s.skip=0
    def handle_starttag(s,t,a):
        a=dict(a)
        if t in('script','style','title','desc') or (t=='a' and 'src' in (a.get('class') or '').split()) or 'src-sep' in (a.get('class') or ''): s.skip+=1
        if t in ('br','p','li','td','th','div','h2','h3','figcaption','footer','text','textPath','caption','blockquote','header','section','ul','ol','svg','nav','button','noscript'): s.out.append(' ¶ ')
        elif t in ('span','b'): s.out.append(' ')
    def handle_endtag(s,t):
        if t in('script','style','title','desc','a') and s.skip: s.skip-=1
        if t=='span' and s.skip: pass
    def handle_data(s,d):
        if not s.skip: s.out.append(d)
def text(path):
    raw=open(path,encoding='utf-8').read()
    raw=re.sub(r'<span class="src-sep">,</span>','',raw)
    raw=re.sub(r'<a class="src"[^>]*>[^<]*</a>','',raw)
    p=T(); p.feed(raw); t=' '.join(p.out)
    return re.sub(r'\s+',' ',html.unescape(t))
orig=text(os.environ.get('COUNCIL_REF','/tmp/bloom_work/flipbook/index.html'))
CHROME = ('/ 07', 'Skip to', 'Previous', 'Target:', 'JavaScript', 'Board discussion draft ·', 'illustration: original', 'Illustration: original', '(page 7)')
sents=[x.strip() for x in re.split(r'(?<=[.;:])\s+|¶', orig) if len(x.strip())>25 and not any(c in x for c in CHROME)]
# Deliberate changes (READ AHEAD. rebrand, Board instruction of 5 December 2026):
#  1-2. The old working campaign name "Trinidad & Tobago Reads" is replaced by READ AHEAD. (still "working name, to be agreed").
#  3.   The illustration credit is removed: the cut-paper illustrations are no longer used (supplied logos and vector diagrams only).
#  4-5. Earlier deliberate edits carried over from the v2 build (noscript note wording).
#  6.   Council skeptic M3 (5 Dec 2026): E21 names Trinidadian English Creole, not "Tobagonian Creole".
#       Owner wording rule (23 Dec 2026): written as "Trinidadian dialect" in our own text; source titles are unchanged.
#  7.   Council skeptic m2 (5 Dec 2026): R12 supports Art. 28's elimination of illiteracy, not "how children realise" the right.
DELIBERATE = (
    'including Trinidadian and Tobagonian Creole',
    'Literacy is how children realise the right to education.',
    'Public campaign Trinidad & Tobago Reads , a proposed Bloom campaign.',
    'Trinidad & Tobago Reads (working name, to be agreed) as the public face of a measured school programme',
    'it does not depict a real school or child',
    'the figures are listed in the source register', 'all seven pages are shown in reading order',
    # 8-15. Client instruction, Dec 2026: "put it from September 2027 and remove the salaries".
    'A six-school, twelve-month pilot tests whether',           # 8. pilot lede: "proposed to start from September 2027"
    '2027 Establish Pilot, approvals, baseline',                # 9. horizon: "From Sept 2027: pilot, approvals, baseline"
    'Director salary 37.9%', 'on-costs 23.9%',                  # 10. by-function split rewritten from data (staffing 49.3% ...)
    'the Programme Director salary is TT$',                     # 11. leadership note: salary figure and share removed
    'interest in this role, and TT$',                           # 12. leadership note: consultancy amount removed
    'Salaries, on-costs, quotes and scope',                     # 13. footnote: "Staffing costs, on-costs, ..."
    'TT$ 60,000 of the TT$',                                    # 14. p7 conflict of interest: consultancy amount removed
    'One post is',                                              # 15. key-person risk reworded without a pay share
    # 16. v4 redesign (Dec 2026): the budget rows and the funding mix are now static HTML (tools/bake_static.js),
    #     so the "Budget chart rows require JavaScript" noscript sentence no longer applies and is removed.
    'Budget chart rows require JavaScript',
    # 17. v4.2 owner-approved change (Dec 2026): the p6 "Leadership" paragraph is removed because it repeated the p7
    #     conflict-of-interest note. The same facts (author's interest in the Founding Programme Director role, the
    #     founding-director consultancy in the development phase, decision by Board members with no personal interest)
    #     stay on p7; the p7 note is locked in REPLACEMENTS and checked in REMOVED_FACTS_KEPT below.
    'Paid professional leadership is a delivery requirement')
# v4 redesign moves (no sentence changed; each sentence stays contiguous, so the verbatim check above still holds):
#  - p1 cover: descriptor beside the wordmark; "A Bloom Foundation initiative." and "Trinidad and Tobago, 2027–2030" in the cover Notes strip
#  - p2: pull quote beside the title; PIRLS paragraph inside the chart's evidence-gap panel
#  - p3: "For noting" inside the forest band; treaty-years note moved into the timeline caption; SDG table set as four goal columns
#  - p4: ring sub-labels (teaching · coaching · inclusion; families · libraries · business · universities) set beside the pillar names
#  - p5: attainment-target caveat moved into the Notes strip
#  - p6: lead under the headline figure; secondary figures beside it; "For noting" under the budget; "Not yet priced" in the margin column
#  - p7: decision block before the roadmap; horizon after the roadmap; "We stop if" into the closing band
# The replacement sentences that must be present instead:
REPLACEMENTS = (
    'Public campaign READ AHEAD. is a proposed Bloom campaign.',
    'READ AHEAD. (working name, to be agreed) as the public face of a measured school programme, with its own baseline and independent evaluation from the start.',
    'JavaScript is off: all seven pages are shown in reading order.',
    'Respect for home languages, including Trinidadian dialect, while building Standard English literacy.',
    'Literacy is central to the right to education: Article 28 of the Convention on the Rights of the Child names the elimination of illiteracy.',
    'Trinidad & Tobago / The Year of Reading, from September 2027 (proposed)',
    'A six-school, twelve-month pilot, proposed to start from September 2027, tests whether the model can be delivered well, before anyone claims that it works.',
    'Establish From Sept 2027: pilot, approvals, baseline',
    'staffing 49.3% · delivery in schools 22.8% · on-costs, operations and communications 12.5% · evaluation 6.3% · contingency 9.1%',
    'Staffing costs, on-costs, quotes and scope require validation.',
    'The strategy’s author has expressed interest in the Founding Programme Director role. Part of the TT$90,000 development phase is a founding-director consultancy. Appointment, consultancy terms and remuneration are to be decided by Board members with no personal interest, through a transparent conflict-of-interest process; anyone with an interest declares it and does not vote.',
    'Key person. Delivery depends on a small staff team; the steering group should plan cover.',
    # v4.1 second-review wording (content-integrity findings 3, 5 and 6, December 2026); these are v4 strings, not
    # council sentences, so they are locked here rather than listed as DELIBERATE:
    'name availability and trademark rights are to be verified before the campaign is launched.',   # was "before any public release"
    'Vertical marks show targets; nothing has been measured yet.',                                     # was "Ticks mark targets; ..."
    'Three levels of support Widths are schematic, not data.',
    # v4.2 owner-approved rounding note in the p6 Notes strip (budget rows and funding mix each sum to 99.9%):
    'Shares are rounded to one decimal place, so they may not add to exactly 100%.')
# v4.2 deliberate removal: the p6 Leadership paragraph. Its wording must stay gone, and its facts must stay on p7.
REMOVED = ('Paid professional leadership is a delivery requirement',
           'Appointment and pay are decided by Board members with no personal interest')
REMOVED_FACTS_KEPT = ('The strategy’s author has expressed interest in the Founding Programme Director role.',
                      'Part of the TT$90,000 development phase is a founding-director consultancy.',
                      'Appointment, consultancy terms and remuneration are to be decided by Board members with no personal interest')                                       # note moved out of the h3 into its own <p>
# The old name must not survive anywhere in the reader:
FORBIDDEN = ('Tobago Reads', 'Tobagonian', 'realise the right to education',
             # salary removal (Dec 2026): no individual pay anywhere in the reader
             'alary', 'alaries', '240,000', '37.9', '60,000', '72,000', 'directorSalary', 'directorShare', 'devConsultancy',
             'Year of Reading 2027 (proposed)',
             # v4 ruling: no circulation-restriction wording
             'by invitation', 'not for public circulation', 'Not for public circulation', 'By invitation',
             # v4.1: superseded wording must not come back
             'before any public release', 'Ticks mark targets', '<span class="tiers-note">')
# v4.5 (owner request, December 2026): new visible lines. Each must be in the reader AND in its source: the landing page
# section #bloom-os (site/index.html) or the Bloom OS blueprint text (/tmp/bloomos/os.txt). Numbering chips
# ("Figure 1"…"Figure 9", "Table 1"…"Table 5") and the "→ 01" loop mark are labels, not copy; the loop's words are in the
# text for assistive technology. No money, dates, product partners or other new facts are added.
LANDING = os.environ.get('LANDING_REF', os.path.join(os.path.dirname(HERE), 'site', 'index.html'))
OS_DOC = os.environ.get('OS_REF', '/tmp/bloomos/os.txt')
ADDED = (  # (text in the reader, where it comes from)
    ('The extended value of Bloom OS', 'landing'),                 # kicker of #bloom-os
    ('Proposed digital infrastructure', 'landing'),                # "03 The infrastructure" role line
    ('Not yet built, funded or endorsed.', 'landing'),             # "Proposed. Not yet built, funded or endorsed."
    ('Bloom Read delivers', 'landing'), ('EduTrend informs', 'landing'), ('Bloom BSC directs', 'landing'),  # also os.txt l.222
    ('Bloom Read', 'os'), ('Bloom Core', 'os'),
    ('All on Bloom Core', 'landing'),
    ('The cycle', 'landing'),                                      # "04 The cycle"
    ('01 Assess', 'landing'), ('02 Analyse', 'landing'), ('03 Prioritise', 'landing'),
    ('04 Implement', 'landing'), ('05 Review', 'landing'), ('06 Report', 'landing'),
    ('Then back to stage 01.', 'landing'),
    ('The 2011 to 2016 change was not statistically significant', 'landing'))  # v4.5.2 p2 Notes, register E35
FIG_LABELS = ['Figure %d' % i for i in range(1, 10)] + ['Table %d' % i for i in range(1, 6)]
bad=0
def _plain(path):
    raw=open(path,encoding='utf-8').read()
    return re.sub(r'[^\w%$]+','',html.unescape(re.sub(r'<[^>]+>',' ',raw)))
_src={'landing': _plain(LANDING) if os.path.exists(LANDING) else '', 'os': re.sub(r'[^\w%$]+','',open(OS_DOC,encoding='utf-8').read()) if os.path.exists(OS_DOC) else ''}
_reader=re.sub(r'[^\w%$]+','',text(os.path.join(HERE,'index.html')))
for t,src in ADDED:
    n=re.sub(r'[^\w%$]+','',t)
    if not _src[src]: print("   NOTE: source not available, sourcing not re-verified:", src); 
    ok_r = n in _reader; ok_s = (n in _src[src]) if _src[src] else True
    print(("   OK added (v4.5, from %s): " % src if ok_r and ok_s else "   ADDED LINE NOT SOURCED OR MISSING (%s): " % src)+t); bad += 0 if ok_r and ok_s else 1
_labels=re.findall(r'<span class="fig-no"[^>]*>([^<]+)</span>', open(os.path.join(HERE,'index.html'),encoding='utf-8').read())
_ok = sorted(_labels)==sorted(FIG_LABELS) and len(_labels)==len(set(_labels))
print(("   OK numbering labels (v4.5): " if _ok else "   NUMBERING LABELS UNEXPECTED: ")+", ".join(_labels)); bad += 0 if _ok else 1
for page in ('index.html',):
    new=re.sub(r'\s+',' ',text(os.path.join(HERE,page))).replace('¶',' ')
    newn=re.sub(r'[^\w%$]+','',new)
    miss=[s for s in sents if re.sub(r'[^\w%$]+','',s) not in newn]
    noted=[m for m in miss if any(k in m for k in DELIBERATE)]
    miss=[m for m in miss if m not in noted]
    for m in noted: print("   NOTE (deliberate):", m)
    print(f"{page}: {len(sents)-len(miss)-len(noted)}/{len(sents)} council sentences verbatim, {len(noted)} deliberate changes, {len(miss)} missing")
    for m in miss: print("   MISSING:", m[:160])
    bad+=len(miss)
    norm=lambda x: re.sub(r'[^\w%$]+','',x)
    for r in REPLACEMENTS:
        ok = norm(r) in newn; print(("   OK replacement: " if ok else "   MISSING replacement: ")+r); bad += 0 if ok else 1
    for r in REMOVED:
        gone = norm(r) not in newn; print(("   OK removed (v4.2, deliberate): " if gone else "   STILL PRESENT (should be removed): ")+r); bad += 0 if gone else 1
    for r in REMOVED_FACTS_KEPT:
        ok = norm(r) in newn; print(("   OK fact kept on p7: " if ok else "   MISSING p7 fact: ")+r); bad += 0 if ok else 1
    raw=open(os.path.join(HERE,page),encoding='utf-8').read()
    raw+=open(os.path.join(HERE,'js','data.js'),encoding='utf-8').read()   # data.js feeds the rendered figures
    for f in FORBIDDEN:
        if f in raw: print("   FORBIDDEN text present:", f); bad+=1
    print("   Old working name 'Trinidad & Tobago Reads' absent:", 'Tobago Reads' not in raw)
sys.exit(1 if bad else 0)
