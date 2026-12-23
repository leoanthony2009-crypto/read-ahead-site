#!/usr/bin/env bash
# Full rebuild + QA for the READ AHEAD. Board prospectus reader. Outputs to qa/ (inside the reader).
# Usage: tools/render.sh
set -uo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
OUT="$HERE/qa"; mkdir -p "$OUT/pdfpages" "$OUT/shots"
PDF="$HERE/Bloom_Reading_Futures_2030_Prospectus.pdf"
fail=0
python3 -I "$HERE/tools/build_sources.py" || fail=1
node "$HERE/tools/bake_static.js" --check || fail=1
node "$HERE/tools/check_figures.js" > "$OUT/check_figures.txt" || fail=1; tail -1 "$OUT/check_figures.txt"
python3 -I "$HERE/tools/copy_check.py" | tee "$OUT/copy_check.txt" || fail=1
"$HERE/tools/pdf.sh" "$PDF" | tee "$OUT/pdfinfo.txt"
"$HERE/tools/thumbs.sh"
"$HERE/tools/overflow.sh" | tee "$OUT/overflow_audit.json"; echo
grep -q '"issues":\[[^]]' "$OUT/overflow_audit.json" && { echo "OVERFLOW ISSUES"; fail=1; }
node "$HERE/tools/type_audit.js" | tee "$OUT/type_audit.txt" || fail=1
grep -q "^PASS  no 10pt prose" "$OUT/type_audit.txt" || { echo "NO-10PT-PROSE CHECK MISSING OR FAILED"; fail=1; }
node "$HERE/tools/cdp_qa.js" > "$OUT/browser_qa.txt" || fail=1; grep -E "FAIL|checks passed" "$OUT/browser_qa.txt"
node "$HERE/tools/text_spacing.js" > "$OUT/text_spacing.txt" || fail=1; grep -E "FAIL|text spacing" "$OUT/text_spacing.txt"
node "$HERE/tools/shots.js" "$OUT/shots"
pdffonts "$PDF" > "$OUT/pdffonts.txt"; awk 'NR>2 && $(NF-4)!="yes"{bad=1; print "NOT EMBEDDED: "$0} END{if(!bad) print "pdffonts: all fonts embedded"}' "$OUT/pdffonts.txt"
t3=$(grep -c "Type 3" "$OUT/pdffonts.txt"); echo "pdffonts: $t3 Type 3 fonts"; [ "$t3" -eq 0 ] || { echo "TYPE 3 FONTS IN PDF (v4.2 O-i)"; fail=1; }
pdftotext "$PDF" "$OUT/pdf_text.txt" && echo "pdftotext: $(wc -w < "$OUT/pdf_text.txt") words selectable"
PDF_CHECK=1 node "$HERE/tools/check_figures.js" > "$OUT/check_figures_pdf.txt" || fail=1; grep -E "^(PASS|FAIL)  PDF" "$OUT/check_figures_pdf.txt"; tail -1 "$OUT/check_figures_pdf.txt"
pdftoppm -r 70 -png "$PDF" "$OUT/pdfpages/p"
echo "done: $OUT  (exit $fail)"; exit $fail
