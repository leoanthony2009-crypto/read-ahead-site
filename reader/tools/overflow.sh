#!/usr/bin/env bash
# Overflow audit: every element must sit inside its A4 page (print preview, fonts loaded).
HERE="$(cd "$(dirname "$0")/.." && pwd)"
"${CHROME:-google-chrome}" --headless --no-sandbox --disable-gpu --window-size=1000,1200 --virtual-time-budget=8000 \
  --dump-dom "file://$HERE/index.html?print&qa" 2>/dev/null | sed -n 's:.*<pre id="qa-out">\(.*\)</pre>.*:\1:p'
