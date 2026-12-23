#!/usr/bin/env bash
# Contents thumbnails (192 px wide JPEG) from the PDF: assets/thumbs/page-1.jpg … page-7.jpg
set -euo pipefail
HERE="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$HERE/assets/thumbs"
for n in 1 2 3 4 5 6 7; do
  pdftoppm -f $n -l $n -scale-to-x 192 -scale-to-y -1 -jpeg -jpegopt quality=78 -singlefile "$HERE/Bloom_Reading_Futures_2030_Prospectus.pdf" "$HERE/assets/thumbs/page-$n"
done
ls -la "$HERE/assets/thumbs" | awk 'NR>3{s+=$5} END{print "thumbs total bytes: " s}'
