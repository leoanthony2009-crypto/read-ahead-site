#!/bin/sh
# Builds the folder to upload: a copy of site/ with CSS and JavaScript minified and comments removed.
# Usage: ESBUILD=/path/to/esbuild landing_docs/tools/build_package.sh OUT_DIR
set -eu
OUT="$1"; ESBUILD="${ESBUILD:-esbuild}"
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"
rm -rf "$OUT/READ_AHEAD_site"; mkdir -p "$OUT"; cp -R "$ROOT/site" "$OUT/READ_AHEAD_site"
find "$OUT/READ_AHEAD_site" \( -name '*.css' -o -name '*.js' \) -type f | while read -r f; do
  "$ESBUILD" "$f" --minify --legal-comments=none --log-level=warning --allow-overwrite --outfile="$f"
done
(cd "$OUT" && rm -f READ_AHEAD_website.zip && zip -qrX READ_AHEAD_website.zip READ_AHEAD_site)
echo "Built $OUT/READ_AHEAD_site and READ_AHEAD_website.zip"
