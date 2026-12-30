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

The pilot: `site/pilot/` holds the public programme and summary PDFs and their cover images. They come from the READ AHEAD 2.0 programme. When either changes, replace the PDF, remake the cover images, and check the page numbers, page count and file size on the home page (`qa.js` checks the first two).

Photographs in `site/assets/photos/` are licensed stock (Adobe Stock 172779202 and 576011546). Keep the credit under each one.

The accordions are native `<details>` styled in `css/site.css`; the phone menu is a few lines in `js/site.js`. No third-party script or style is shipped. When CSS or JavaScript changes, raise the `?v=` number on every page.

`site/reviewers.html` is the page to share with reviewers (not linked from the home page, not listed by search engines). `python3 -I landing_docs/tools/build_reviewer_page.py OUT.html` makes the one-file version with the two pilot PDFs inside it. The Board prospectus is for Board members and is not on this page.

`python3 landing_docs/tools/build_reviewer_pdf.py OUT.pdf` makes the three-page PDF version; its buttons link to the live site.

The page has two tabs: the documents and a feedback form. The form is plain HTML handled by Netlify Forms, so form detection must be switched on in Netlify **before** the folder is uploaded; answers then appear under Forms in the Netlify project. The one-file copy holds the same form: it sends to the website in a new tab, and also lets a reviewer copy or save the answers.

Page 7 of the prospectus no longer carries the conflict of interest note (owner's decision, 24 December 2026). The interest must be declared to the Board separately before it votes.

Copyright line: the website pages say "© 2026 W. Gopaul" (owner's instruction, 24 December 2026). The Board prospectus, web and PDF, says the same since 25 December 2026.

## Building the folder to upload

`site/` keeps readable, commented CSS and JavaScript. The folder that goes to Netlify is a built copy with those files minified and their comments removed:

    ESBUILD=/path/to/esbuild landing_docs/tools/build_package.sh OUT_DIR

Run `qa.js` and `csp_check.js` against `OUT_DIR/READ_AHEAD_site` before uploading it.

While the site is a draft on a temporary address, every page is marked noindex (`_headers`, `vercel.json` and a robots meta tag in each page). At launch on the official address remove these and add a canonical link.
