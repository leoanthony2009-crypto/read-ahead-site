/* READ AHEAD. reader: runs in <head> before first paint (a blocking same-origin script, so the Content-Security-Policy
 * needs no inline-script hash; v4.4). It only reads localStorage and two validated URL parameters; it writes nothing
 * into the page but a class and one CSS number. */
(function (h) {
  /* Before first paint: mark JS, pick the narrow reflow, and give the page its scale so nothing shifts when reader.js runs.
     Mirrors reader.js: fit to width (one page, or two in Spreads), or with "Fit page" the smaller of width and height
     (never below 11 px body text), in Single page and Spreads alike. */
  h.className = h.className.replace("no-js", "js");
  var w = Math.min(window.innerWidth, h.clientWidth || window.innerWidth) - 48, fit = false, v = "single";
  try { fit = localStorage.getItem("readahead-reader-fit") === "1"; v = localStorage.getItem("readahead-reader-view") || v; } catch (e) {}
  var m = /[?&]view=(single|spread|linear)/.exec(location.search); if (m) v = m[1];
  if (/[?&]fit=1/.test(location.search)) fit = true; else if (/[?&]fit=0/.test(location.search)) fit = false;
  if (window.innerWidth < 760 || w / 793.7 < 0.88) h.className += " is-narrow";
  else {
    /* spreads (v4.2, O-d): width fit of two pages, then the same Fit page rule (min of width and height, floor 0.75) */
    var sp = v === "spread" && (w - 2) / 1587.4 >= 0.8;
    var s = sp ? Math.min((w - 2) / 1587.4, 1.1) : Math.min(w / 793.7, 1.3);
    if (fit && v !== "linear") { var f = (window.innerHeight - (window.innerWidth >= 1380 ? 44 : 88) - 12) / 1122.5; if (f >= s || f >= 0.7498) s = Math.min(s, f); }
    h.style.setProperty("--s0", s.toFixed(4));
  }
})(document.documentElement);
