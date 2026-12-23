#!/usr/bin/env bash
# Fast design loop: PDF, page previews at 70 dpi, overflow audit, type audit.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
node "$HERE/tools/pdf.js" >/dev/null; python3 -I "$HERE/tools/relink_pdf.py" "$HERE/Bloom_Reading_Futures_2030_Prospectus.pdf"
mkdir -p "$HERE/qa/pdfpages"
pdftoppm -r 70 -png "$HERE/Bloom_Reading_Futures_2030_Prospectus.pdf" "$HERE/qa/pdfpages/p"
pdfinfo "$HERE/Bloom_Reading_Futures_2030_Prospectus.pdf" | grep -E "^(Pages|File size)"
"$HERE/tools/overflow.sh"; echo
node "$HERE/tools/type_audit.js" || true
