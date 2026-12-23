/* READ AHEAD. Board prospectus reader (vanilla JS, no dependencies).
 * - Seven A4 pages scaled to the window width (text grows with browser zoom).
 * - Views: single page, spreads (cover alone, then 2–3, 4–5, 6–7, wide screens only),
 *   and "scroll all pages" (linear). Narrow screens get a reflowed reading mode, never tiny pages.
 * - "Fit page" (single page and spreads): scale = min(width fit, height fit), so the whole A4 page (or both pages of a
 *   spread) is visible in the window, but never so small that 11 pt body text renders below 11 CSS px (scale 0.75);
 *   where the window is too short for that, the page fits the width instead and the live region says so (v4.1, S5;
 *   spreads v4.2, O-d: at 1440×900 a spread fits at 0.752 instead of the width fit 0.876).
 * - Each page's frame follows the page's own height (ResizeObserver), so text that grows with user text spacing
 *   or zoom pushes the next page and the footer down instead of being covered (v4.1, WCAG 1.4.12).
 * - Deep links #page-1 … #page-7 (legacy #p1 … #p7 accepted); page turns are pushed to history,
 *   so the browser Back button returns to the previous page.
 * - Keyboard: ←/→ and PageUp/PageDown turn pages, Home/End go to the first/last page —
 *   ignored while focus is in a form control, the contents list or anything editable.
 * - Hidden pages are [hidden] and inert. Page changes are announced in a polite live region.
 * - ?print shows all pages at true A4 size (used by the QA tools); ?print&qa adds an overflow report.
 */
(function () {
  "use strict";
  var doc = document, html = doc.documentElement;
  var params = new URLSearchParams(location.search);
  var TOTAL = 7, PAGE_W = 793.7, PAGE_H = 1122.5; // 210 x 297 mm at 96 dpi
  var MIN_S = 0.88, MAX_S = 1.3, SPREAD_MIN = 0.8;
  var FIT_MIN = 11 / 14.67, FIT_PAD = 12;      // Fit page floor: 11 pt (14.67 px) body text at no less than 11 px
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  var book = doc.getElementById("book");
  var frames = Array.prototype.slice.call(doc.querySelectorAll(".frame"));
  var pages = frames.map(function (f) { return f.querySelector(".page"); });
  // Page titles for the live region: the visible-to-AT text only (audit S3: no doubled or run-together words).
  var titles = pages.map(function (p) {
    var h = p.querySelector("h2"); if (!h) return "";
    var v = h.querySelector(".vh");
    return (v || h).textContent.replace(/\s+/g, " ").trim();
  });

  function renderFigures() { if (window.BloomCharts) window.BloomCharts.render(doc); }

  if (params.has("print")) {
    html.classList.add("print-preview");
    renderFigures();
    if (params.has("qa")) (doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve()).then(function () { setTimeout(runQA, 60); });
    return;
  }

  var nav = doc.querySelector(".rbar-nav"), contents = doc.getElementById("contents"), status = doc.getElementById("status");
  var indicator = doc.getElementById("indicator"), jump = doc.getElementById("jump");
  var btnPrev = doc.getElementById("prev"), btnNext = doc.getElementById("next"), btnContents = doc.getElementById("contentsBtn");
  var btnSingle = doc.getElementById("viewSingle"), btnSpread = doc.getElementById("viewSpread"), btnLinear = doc.getElementById("viewLinear");
  var btnFull = doc.getElementById("fullBtn"), btnGo = doc.getElementById("jumpGo"), spreadNote = doc.getElementById("spreadNote");
  var btnFit = doc.getElementById("fitBtn");
  var bar = doc.getElementById("rbar");
  pages.forEach(function (p) { p.setAttribute("tabindex", "-1"); });

  var state = { page: 1, view: "single", fit: false };
  // Until boot is done, the URL hash is written only if the visitor brought one: writing #page-1 before
  // the load event makes Chrome scroll to and focus that page, so the first Tab skipped the skip link.
  var booted = false;
  try { var saved = localStorage.getItem("readahead-reader-view"); if (/^(single|spread|linear)$/.test(saved)) state.view = saved; } catch (e) {}
  if (/^(single|spread|linear)$/.test(params.get("view") || "")) state.view = params.get("view");
  try { state.fit = localStorage.getItem("readahead-reader-fit") === "1"; } catch (e) {}
  if (params.get("fit") === "1") state.fit = true; else if (params.get("fit") === "0") state.fit = false;

  function availW() { return Math.min(window.innerWidth, doc.documentElement.clientWidth || window.innerWidth) - 48; }
  function isNarrow() { return window.innerWidth < 760 || availW() / PAGE_W < MIN_S; }
  function spreadScale() { return Math.min((availW() - 2) / (PAGE_W * 2), 1.1); }
  function canSpread() { return !isNarrow() && spreadScale() >= SPREAD_MIN; }
  function linear() { return isNarrow() || state.view === "linear"; }
  function availH() { return window.innerHeight - bar.getBoundingClientRect().height - FIT_PAD; }
  function widthScale() { return spreadOn() ? spreadScale() : Math.min(availW() / PAGE_W, MAX_S); }
  // Fit page is possible when the page already fits, or when fitting it keeps body text at 11 px or more.
  function fitPossible() { var f = availH() / PAGE_H; return f >= widthScale() || f >= FIT_MIN; }
  function fitWanted() { return state.fit && !linear(); }
  function fitOn() { return fitWanted() && fitPossible(); }
  function scaleFor() {
    var s = widthScale();
    if (fitOn()) s = Math.min(s, availH() / PAGE_H);
    return s;
  }
  function spreadOn() { return state.view === "spread" && canSpread(); }
  function visibleSet(p) {
    if (linear()) return [1, 2, 3, 4, 5, 6, 7];
    if (!spreadOn() || p === 1) return [p];
    var left = p % 2 === 0 ? p : p - 1;
    return [left, Math.min(left + 1, TOTAL)];
  }
  function setInert(el, on) { if (on) el.setAttribute("inert", ""); else el.removeAttribute("inert"); el.inert = !!on; }

  function layout() {
    html.classList.toggle("is-narrow", isNarrow());
    html.classList.toggle("is-linear", linear());
    html.classList.toggle("is-spread", spreadOn());
    html.classList.toggle("is-fit", fitOn());
    if (isNarrow()) {
      frames.forEach(function (f) { f.style.width = ""; f.style.height = ""; f.style.removeProperty("--s"); });
      return;
    }
    var s = scaleFor();
    frames.forEach(function (f) {
      var h = Math.max(PAGE_H, f.querySelector(".page").scrollHeight);
      f.style.setProperty("--s", s.toFixed(4));
      f.style.width = (PAGE_W * s).toFixed(1) + "px";
      f.style.height = (h * s).toFixed(1) + "px";
    });
  }

  function sentence(t) { return /[.!?]$/.test(t) ? t : t + "."; }
  function label(vis) {
    return vis.length === 2 ? "Pages " + vis[0] + "–" + vis[1] + " of " + TOTAL : "Page " + vis[0] + " of " + TOTAL;
  }

  function show(p, opts) {
    opts = opts || {};
    p = Math.max(1, Math.min(TOTAL, p | 0));
    var dir = p > state.page ? "next" : p < state.page ? "prev" : "";
    state.page = p;
    var vis = visibleSet(p), lin = linear();
    frames.forEach(function (f, i) {
      var n = i + 1, on = vis.indexOf(n) !== -1;
      f.hidden = !on; setInert(f, !on);
      f.classList.remove("turn-next", "turn-prev", "is-left", "is-right");
      if (on && vis.length === 2) f.classList.add(n === vis[0] ? "is-left" : "is-right");
      if (on && dir && !lin && !reduceMotion.matches && !opts.instant) { void f.offsetWidth; f.classList.add(dir === "next" ? "turn-next" : "turn-prev"); }
    });
    var shown = lin ? [p] : vis;
    indicator.textContent = label(shown);
    jump.value = String(p);
    // At either end the button stays focusable and says it is unavailable (aria-disabled), so focus never jumps
    // to the other button and a repeated Enter does not reverse direction (audit O7).
    btnPrev.setAttribute("aria-disabled", String(shown[0] === 1));
    btnNext.setAttribute("aria-disabled", String(shown[shown.length - 1] === TOTAL));
    Array.prototype.forEach.call(contents.querySelectorAll("a[data-go]"), function (a) {
      if (shown.indexOf(+a.getAttribute("data-go")) !== -1) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current");
    });
    if (!opts.silent) {
      status.textContent = vis.length === 2 && !lin
        ? "Pages " + vis[0] + " and " + vis[1] + " of " + TOTAL + ". Page " + vis[0] + ": " + sentence(titles[vis[0] - 1]) + " Page " + vis[1] + ": " + sentence(titles[vis[1] - 1])
        : "Page " + p + " of " + TOTAL + ": " + titles[p - 1];
    }
    var hash = "#page-" + p;
    try { sessionStorage.setItem("readahead-page", String(p)); } catch (e) {}
    if (opts.push && location.hash !== hash) history.pushState({ page: p }, "", hash);
    else if (opts.replace !== false && (booted || pageFromHash())) history.replaceState({ page: p }, "", hash);
    if (lin && opts.scroll !== false) {
      frames[p - 1].scrollIntoView({ behavior: reduceMotion.matches || opts.instant ? "auto" : "smooth", block: "start" });
    } else if (!lin && !opts.keepScroll) {
      window.scrollTo(0, 0);
    }
    if (opts.focusPage) pages[p - 1].focus({ preventScroll: !lin ? false : true });
  }

  function step(d) {
    if (linear()) return show(state.page + d, { push: true });
    var vis = visibleSet(state.page);
    if (d > 0) show(vis[vis.length - 1] + 1, { push: true });
    else show(spreadOn() ? visibleSet(vis[0] - 1)[0] : vis[0] - 1, { push: true });
  }

  function applyView(silent) {
    var sp = canSpread();
    btnSpread.disabled = !sp;
    btnSpread.hidden = !sp;                       // not offered where it cannot work …
    spreadNote.hidden = sp || isNarrow();         // … and the reason is visible text, not a tooltip
    btnSingle.setAttribute("aria-pressed", String(state.view === "single" || (state.view === "spread" && !sp)));
    btnSpread.setAttribute("aria-pressed", String(state.view === "spread" && sp));
    btnLinear.setAttribute("aria-pressed", String(state.view === "linear"));
    btnFit.hidden = linear();
    btnFit.setAttribute("aria-pressed", String(fitWanted()));
    layout();
    show(state.page, { instant: true, silent: silent !== false, scroll: true });
  }
  function setView(v) {
    state.view = v;
    try { localStorage.setItem("readahead-reader-view", v); } catch (e) {}
    applyView(true);
    status.textContent = v === "linear" ? "All seven pages, scrolling in order." : v === "spread" ? "Two-page spreads." : "Single page.";
  }

  /* ---------------- events ---------------- */
  function atEnd(btn) { return btn.getAttribute("aria-disabled") === "true"; }
  // At either end the press is not silent (audit O5): the live region says where the reader is.
  function sayEnd(btn) { status.textContent = ""; setTimeout(function () { status.textContent = btn === btnPrev ? "First page." : "Last page."; }, 30); }
  btnPrev.addEventListener("click", function () { if (atEnd(btnPrev)) sayEnd(btnPrev); else step(-1); });
  btnNext.addEventListener("click", function () { if (atEnd(btnNext)) sayEnd(btnNext); else step(1); });
  function fitMessage() {
    if (!state.fit) return "Fit width.";
    return fitOn() ? "Fit page: the whole page is in view."
      : "Fit page would make the text smaller than 11 pixels in this window, so the page fits the width instead.";
  }
  btnFit.addEventListener("click", function () {
    state.fit = !state.fit;
    try { localStorage.setItem("readahead-reader-fit", state.fit ? "1" : "0"); } catch (e) {}
    applyView(true);
    status.textContent = fitMessage();
  });
  btnSingle.addEventListener("click", function () { setView("single"); });
  btnSpread.addEventListener("click", function () { setView("spread"); });
  btnLinear.addEventListener("click", function () { setView(state.view === "linear" ? "single" : "linear"); });
  // "Go to": a pointer choice goes at once; with the keyboard, arrow keys only choose (Chrome fires
  // change on every arrow press) and Enter or the Go button goes, so history is not flooded.
  var jumpKeyed = false;
  // "Go to" sits in the Contents panel (v4.1, S4): going closes the panel and focuses the page, like a contents link.
  function goJump() {
    jumpKeyed = false;
    var open = !contents.hidden;
    if (open) setContents(false);
    if (+jump.value !== state.page) show(+jump.value, { push: true, focusPage: open });
  }
  jump.addEventListener("keydown", function (e) {
    if (e.key === "Enter") { e.preventDefault(); goJump(); }
    else if (/^(Arrow|Page|Home|End)/.test(e.key) || e.key.length === 1) jumpKeyed = true;
  });
  jump.addEventListener("change", function () { if (!jumpKeyed) goJump(); });
  jump.addEventListener("blur", function (e) { if (e.relatedTarget !== btnGo && jumpKeyed) { jumpKeyed = false; jump.value = String(state.page); } });
  btnGo.addEventListener("click", goJump);

  // Sticky toolbar: keep keyboard focus from hiding underneath it (WCAG 2.4.11).
  doc.addEventListener("focusin", function (e) {
    if (isNarrow() || bar.contains(e.target) || e.target === pages[state.page - 1]) return;
    var r = e.target.getBoundingClientRect(), b = bar.getBoundingClientRect().bottom;
    if (r.top < b + 8) window.scrollBy(0, r.top - b - 16);
  });

  function setContents(open, refocus) {
    contents.hidden = !open;
    btnContents.setAttribute("aria-expanded", String(open));
    if (open) { var cur = contents.querySelector('[aria-current="page"]') || contents.querySelector("a[data-go]"); cur.focus(); }
    else if (refocus) btnContents.focus();
  }
  btnContents.addEventListener("click", function () { setContents(contents.hidden); });
  contents.addEventListener("click", function (e) {
    var a = e.target.closest("a[data-go]"); if (!a) return;
    e.preventDefault();
    setContents(false);
    show(+a.getAttribute("data-go"), { push: true, focusPage: true });
  });
  contents.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { setContents(false, true); return; }
    if (e.target === jump) return;                 // the select keeps its own arrow keys
    if (/^Arrow(Left|Right|Up|Down)$/.test(e.key) || e.key === "Home" || e.key === "End") {
      e.preventDefault(); e.stopPropagation();
      var as = Array.prototype.slice.call(contents.querySelectorAll("a[data-go]")), i = as.indexOf(doc.activeElement);
      if (i === -1) return;
      if (e.key === "Home") i = 0; else if (e.key === "End") i = as.length - 1;
      else i = Math.max(0, Math.min(as.length - 1, i + (/Right|Down/.test(e.key) ? 1 : -1)));
      as[i].focus();
    }
  });
  contents.addEventListener("focusout", function (e) {
    if (e.relatedTarget && !contents.contains(e.relatedTarget) && e.relatedTarget !== btnContents) setContents(false);
  });

  doc.addEventListener("keydown", function (e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return;
    var t = e.target;
    if (t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName))) return;
    if (t && t.closest && t.closest("#contents")) return;
    var k = e.key;
    if (linear() && (k === "PageDown" || k === "PageUp" || k === "Home" || k === "End")) return; // native scrolling
    if (k === "ArrowRight" || k === "PageDown") { e.preventDefault(); step(1); }
    else if (k === "ArrowLeft" || k === "PageUp") { e.preventDefault(); step(-1); }
    else if (k === "Home") { e.preventDefault(); show(1, { push: true }); }
    else if (k === "End") { e.preventDefault(); show(TOTAL, { push: true }); }
  });

  function pageFromHash() {
    var m = /^#(?:page-|p)([1-7])$/.exec(location.hash);
    return m ? +m[1] : null;
  }
  window.addEventListener("popstate", function () { var n = pageFromHash() || 1; if (n !== state.page || linear()) show(n, { replace: false, instant: true }); });
  window.addEventListener("hashchange", function () { var n = pageFromHash(); if (n && n !== state.page) show(n, { replace: false }); });

  if (doc.fullscreenEnabled && !isNarrow()) {
    btnFull.hidden = false;
    btnFull.addEventListener("click", function () { if (doc.fullscreenElement) doc.exitFullscreen(); else html.requestFullscreen(); });
    doc.addEventListener("fullscreenchange", function () { btnFull.textContent = doc.fullscreenElement ? "Exit full screen" : "Full screen"; });
  }

  var rt, wasNarrow = isNarrow();
  window.addEventListener("resize", function () {
    clearTimeout(rt);
    rt = setTimeout(function () {
      if (isNarrow() !== wasNarrow) { wasNarrow = isNarrow(); applyView(true); return; }
      applyView(true);
    }, 90);
  });

  // Linear mode: the indicator follows the page in view (quietly; no announcement while scrolling).
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      if (!linear()) return;
      entries.forEach(function (en) {
        if (en.isIntersecting) {
          var n = frames.indexOf(en.target) + 1;
          if (n !== state.page) show(n, { silent: true, scroll: false });
        }
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    frames.forEach(function (f) { io.observe(f); });
  }
  // Printing from the reader: every page must be in the print and in the accessibility tree
  // (Chrome builds the tagged-PDF structure and the bookmarks from it), so lift hidden/inert first.
  window.addEventListener("beforeprint", function () {
    frames.forEach(function (f) { f.classList.remove("turn-next", "turn-prev"); f.hidden = false; setInert(f, false); });
  });
  window.addEventListener("afterprint", function () { show(state.page, { instant: true, silent: true, keepScroll: true, replace: false }); });

  /* ---------------- start ---------------- */
  renderFigures();
  state.page = pageFromHash() || 1;
  applyView(true);
  booted = true;
  html.classList.add("reader-ready");
  if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(function () { layout(); });
  if ("ResizeObserver" in window) {
    var roQueued = false;
    var ro = new ResizeObserver(function () {
      if (roQueued) return;
      roQueued = true;
      requestAnimationFrame(function () { roQueued = false; layout(); });
    });
    pages.forEach(function (p) { ro.observe(p); });
  }
  window.addEventListener("load", function () { if (!linear() || state.page === 1) window.scrollTo(0, 0); else frames[state.page - 1].scrollIntoView({ block: "start" }); });

  /* ---------------- QA: overflow audit (tools/overflow.sh) ---------------- */
  function runQA() {
    var out = [];
    Array.prototype.forEach.call(doc.querySelectorAll(".page"), function (p) {
      var pr = p.getBoundingClientRect(), issues = [], cs = getComputedStyle(p);
      var cl = pr.left + parseFloat(cs.paddingLeft), cr = pr.right - parseFloat(cs.paddingRight);
      Array.prototype.forEach.call(p.querySelectorAll("*"), function (el) {
        if (el.closest("svg") && el.tagName.toLowerCase() !== "svg") return;
        if (el.closest(".vh")) return;
        var r = el.getBoundingClientRect();
        if (!r.width && !r.height) return;
        var tol = 1.5;
        if (r.bottom > pr.bottom + tol || r.right > pr.right + tol || r.left < pr.left - tol || r.top < pr.top - tol)
          issues.push((typeof el.className === "string" && el.className ? el.className : el.tagName) + " @" + Math.round(r.bottom - pr.top) + "/" + Math.round(r.right - pr.left));
        if ((r.right > cr + 1.5 || r.left < cl - 1.5) && !el.closest(".closing, .rights-band, .cv-logo, .cv-rule, .charter, .decision, .pilot, .nest--digital"))
          issues.push("margin:" + (typeof el.className === "string" && el.className ? el.className : el.tagName) + " @" + Math.round(r.left - pr.left) + "-" + Math.round(r.right - pr.left));
        if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow === "hidden" && el.clientWidth > 0) issues.push("clipX:" + (el.className || el.tagName));
      });
      // Fixed-height boxes must hold their text (no clipping or spill); direct labels must not collide.
      Array.prototype.forEach.call(p.querySelectorAll(".gap-panel, .nest--child, .band-text, .cv-mast, .mix-labels, .treaties"), function (el) {
        var r = el.getBoundingClientRect();
        Array.prototype.forEach.call(el.querySelectorAll("p, li, span, b"), function (c) {
          if (c.closest(".vh") || c.classList.contains("mlead") || c.classList.contains("cv-rule")) return;
          var cr = c.getBoundingClientRect(); if (!cr.height) return;
          if (cr.bottom > r.bottom + 1.5) issues.push("spill:" + (c.className || c.tagName) + " in " + el.className.split(" ")[0] + " by " + Math.round(cr.bottom - r.bottom));
        });
      });
      [".ml", ".treaties > li", ".closing > .close-line, .closing > .close-copy"].forEach(function (sel) {
        var els = Array.prototype.slice.call(p.querySelectorAll(sel)), rs = els.map(function (e) { return e.getBoundingClientRect(); });
        for (var i = 0; i < rs.length; i++) for (var j = i + 1; j < rs.length; j++) {
          var a = rs[i], b = rs[j];
          if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) issues.push("collide:" + sel + " " + i + "/" + j);
        }
      });
      // Leaders must not cross a label they do not belong to
      var leads = Array.prototype.slice.call(p.querySelectorAll(".mlead")), labs = Array.prototype.slice.call(p.querySelectorAll(".ml"));
      leads.forEach(function (l, i) {
        var lr = l.getBoundingClientRect();
        labs.forEach(function (lab, j) { if (i === j) return; var r = lab.getBoundingClientRect(); if (lr.left > r.left && lr.left < r.right && lr.bottom > r.top + 1 && lr.top < r.bottom) issues.push("leader " + i + " crosses label " + j); });
      });
      // spare height: free space above the Notes strip (or the closing band)
      var anchor = p.querySelector(".page > .notes") || p.querySelector(".closing");
      var prev = anchor && anchor.previousElementSibling;
      var slack = anchor && prev ? Math.round(anchor.getBoundingClientRect().top - prev.getBoundingClientRect().bottom) : null;
      out.push({ page: p.getAttribute("data-page"), slack: slack, issues: issues.slice(0, 12) });
    });
    var pre = doc.createElement("pre"); pre.id = "qa-out"; pre.textContent = JSON.stringify(out); doc.body.appendChild(pre);
  }
})();
