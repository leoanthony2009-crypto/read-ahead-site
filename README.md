# READ AHEAD. website

Source for the READ AHEAD. landing page and the Bloom Reading Futures 2030 Board prospectus. Everything described is a proposal.

Keep this repository private: its history holds budget figures that are no longer published. The current files carry no costs.

- `site/`: the files to publish. This is the only folder Netlify should serve (`netlify.toml`).
- `reader/`: source, data and build tools for the prospectus. Its pages and PDF are copied into `site/reader/`.
- `landing_docs/tools/`: build and test tools for the landing page.

After editing `reader/`, run `reader/tools/render.sh`, copy the results into `site/reader/`, then rebuild `site/sources.html`:

    SITE_ROOT=$PWD/site python3 -I landing_docs/tools/build_sources.py reader/sources.html

Tests (Node 22, Chrome); the landing tests need the site served over HTTP:

    python3 -m http.server 8101 -d site
    BASE_URL=http://127.0.0.1:8101 SITE_ROOT=$PWD/site node landing_docs/tools/qa.js /tmp/landing-qa
    SITE_ROOT=$PWD/site node landing_docs/tools/csp_check.js
    node reader/tools/cdp_qa.js

Wording rule: our own text says "Trinidadian dialect". Published source titles stay as printed.
