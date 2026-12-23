#!/usr/bin/env bash
# Build the PDF (tagged, with outline) and verify page count, size, fonts and text.
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
PDF="${1:-$HERE/Bloom_Reading_Futures_2030_Prospectus.pdf}"
node "$HERE/tools/pdf.js" "$PDF"
python3 -I "$HERE/tools/relink_pdf.py" "$PDF"
pdfinfo "$PDF" | grep -E "^(Title|Author|Subject|Pages|Page size|File size|Tagged|PDF version|Metadata Stream)"
