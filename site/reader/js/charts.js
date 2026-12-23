/* READ AHEAD. / Bloom Reading Futures 2030 — figures and charts generated from js/data.js.
 * No hand-typed totals:
 *   [data-fig] spans  -> BLOOM_DATA.figures()
 *   #budgetTable rows -> budgetRows(): a direct-labelled bar table (an HTML table, so the data is the fallback)
 *   #mixChart         -> mixChart(): one 100% bar (SVG with title/desc) and direct labels under each segment
 * The same functions run in Node: tools/bake_static.js writes their output into index.html, so the reader
 * and the PDF show the budget and the funding mix without JavaScript (audit S2). tools/check_figures.js
 * fails if the baked HTML differs from what these functions produce from js/data.js. */
(function (root) {
  "use strict";
  var D = root.BLOOM_DATA || (typeof require === "function" ? require("./data.js") : null);
  // Segment fills (v4.2, review O-c): forest tints with one lime accent for the anchor sponsor; the hatch (sage with
  // forest lines) stays on the second 15.8% segment. No blue or coral in the bar. Every segment also has a 1 px forest
  // hairline (non-scaling) and a 3-unit gap, so neighbours are separated even where their fills are close; adjacent
  // fills: lime/forest 9.6:1, forest/#7FA394 4.2:1, #7FA394/hatch lines 4.2:1, hatch sage/#4F7A69 3.9:1. Every segment
  // carries its own direct label, so colour is never the only cue.
  var MIX = [
    { fill: "#D9F653" },                  // anchor sponsor: the one lime accent
    { fill: "#183F32" },                  // forest
    { fill: "#7FA394" },                  // forest tint, light
    { fill: "url(#mixHatch)", sw: "#DFE8DE", hatch: true }, // sage, hatched with forest
    { fill: "#4F7A69" }                   // forest tint, mid
  ];
  // Label placement under the bar: tier (row) and alignment, per segment, so no label collides with a leader.
  // end: right-aligned to its own segment's end; right: right-aligned to the bar's end; tier "up": one line above the bar.
  var PLACE = [ { tier: 0 }, { tier: 0 }, { tier: 0, end: true }, { tier: 0 }, { tier: "up", right: true } ];

  // Explicit table roles: on phones the rows are re-laid as a label line over a bar line (v4.1, S10), and the roles
  // keep the table semantics whatever the CSS display of the rows.
  function budgetRows() {
    var total = D.sum(D.budget);
    var rows = D.budget.slice().sort(function (a, b) {
      if (a.id === "contingency") return 1;
      if (b.id === "contingency") return -1;
      return b.amount - a.amount;
    });
    var max = Math.max.apply(null, rows.map(function (r) { return r.amount; }));
    var out = "";
    rows.forEach(function (r) {
      // v4.5.1: the table's one lime highlight is the Total row (owner rule: no emphasis on staffing/pay lines).
      var cls = r.id === "contingency" ? ' class="is-reserve"' : r.amount === max ? ' class="is-lead"' : "";
      out += "<tr" + cls + ' role="row"><th scope="row" role="rowheader">' + r.label.replace(/ (\(.*\))$/, '<span class="sub"> $1</span>') + "</th>" +
        // v4.5: the amount comes first, right-aligned in a fixed column (tabular figures), then the bar in its own track.
        '<td class="bar-cell" role="cell"><span class="amt">' + D.fmt(r.amount) + '</span><span class="bar-track"><span class="bar bar--' + r.id + '"></span></span></td>' +
        '<td class="pct" role="cell">' + D.pct(r.amount, total, 1).toFixed(1) + "%</td></tr>";
    });
    out += '<tr class="total hl" role="row"><th scope="row" role="rowheader">Total</th><td class="bar-cell" role="cell"><span class="amt">' + D.fmt(total) + '</span><span class="bar-track"></span></td><td class="pct" role="cell">100%</td></tr>';
    return out;
  }

  function mixChart() {
    var mixTotal = D.sum(D.fundingMix), W = 1000, H = 60, gap = 3, x = 0;
    var usable = W - gap * (D.fundingMix.length - 1);
    var svg = '<svg class="mix-bar" viewBox="0 0 ' + W + " " + H + '" preserveAspectRatio="none" role="img" aria-labelledby="mix-t mix-d">' +
      '<title id="mix-t">Hypothetical funding mix, total TT$' + D.fmt(mixTotal) + "</title>" +
      '<desc id="mix-d">' + D.fundingMix.map(function (m) {
        return m.label + " TT$" + D.fmt(m.amount) + " (" + D.pct(m.amount, mixTotal, 1).toFixed(1) + "%)";
      }).join("; ") + ". No funds are committed.</desc>" +
      '<defs><pattern id="mixHatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#DFE8DE"/><line x1="0" y1="0" x2="0" y2="10" stroke="#183F32" stroke-width="3"/></pattern></defs>';
    var labels = '<div class="mix-labels" aria-hidden="true">', lead = "";
    D.fundingMix.forEach(function (m, i) {
      var w = m.amount / mixTotal * usable, c = MIX[i % MIX.length], p = PLACE[i] || { tier: 0 };
      svg += '<rect x="' + x.toFixed(1) + '" y="0" width="' + w.toFixed(1) + '" height="' + H + '" fill="' + c.fill + '" stroke="#183F32" stroke-width="1" vector-effect="non-scaling-stroke"' + (m.id === "anchor" ? ' class="hl"' : "") + "/>";
      x += w + gap; // label and leader positions: figureCSS()
      labels += '<p class="ml ml--t' + p.tier + (p.right || p.end ? " ml--r" : "") + " mx" + (i + 1) + '"><span class="sw' + (c.hatch ? " sw--hatch" : "") + " mx" + (i + 1) + '"></span>' +
        "<b>" + m.label + '</b> <span class="mv">TT$' + D.fmt(m.amount) + '</span> <span class="mp">' + D.pct(m.amount, mixTotal, 1).toFixed(1) + "%</span></p>";
      lead += '<span class="mlead mlead--t' + p.tier + " mx" + (i + 1) + '"></span>';
    });
    svg += "</svg>";
    return '<div class="mix-wrap">' + svg + "</div>" + labels + lead + "</div>";
  }

  // v4.4 (security): no style="" attributes, so the Content-Security-Policy needs no 'unsafe-inline' for styles.
  // The data-driven geometry (bar widths, label and leader positions, swatch fills) is written as CSS rules instead;
  // tools/bake_static.js puts them between the /*bake:figures*/ markers in css/reader.css.
  function figureCSS() {
    var max = Math.max.apply(null, D.budget.map(function (r) { return r.amount; }));
    var css = "";
    D.budget.forEach(function (r) {
      if (!/^[a-z0-9-]+$/.test(r.id)) throw new Error("budget id is not a safe class name: " + r.id);
      // v4.5: the bar sits in its own track (after the amount column), so the largest line fills the track (100%).
      css += ".bars .bar.bar--" + r.id + " { width: " + (r.amount / max * 100).toFixed(2) + "%; }\n";
    });
    var mixTotal = D.sum(D.fundingMix), W = 1000, gap = 3, x = 0;
    var usable = W - gap * (D.fundingMix.length - 1);
    D.fundingMix.forEach(function (m, i) {
      var w = m.amount / mixTotal * usable, c = MIX[i % MIX.length], p = PLACE[i] || { tier: 0 }, k = ".mx" + (i + 1);
      var startPct = x / W * 100, midPct = (x + w / 2) / W * 100, endPct = (x + w) / W * 100;
      x += w + gap;
      var pos = p.right ? "right: 0" : p.end ? "right: " + (100 - endPct + 0.6).toFixed(2) + "%" : "left: " + (startPct + (i ? 0.6 : 0)).toFixed(2) + "%";
      css += ".mix-labels .ml" + k + " { " + pos + "; }\n";
      css += ".mix-labels .sw" + k + " { background: " + (c.sw || c.fill) + "; }\n";
      css += ".mix-labels .mlead" + k + " { left: " + midPct.toFixed(2) + "%; }\n";
    });
    return css;
  }

  function render(doc) {
    doc = doc || document;
    var figs = D.figures();
    Array.prototype.forEach.call(doc.querySelectorAll("[data-fig]"), function (el) {
      var k = el.getAttribute("data-fig");
      if (figs[k] !== undefined && el.textContent !== figs[k]) el.textContent = figs[k];
    });
    // The budget rows and the funding mix are baked into index.html (tools/bake_static.js); only fill them if missing.
    Array.prototype.forEach.call(doc.querySelectorAll(".js-budget tbody"), function (tb) { if (!tb.querySelector("tr")) tb.innerHTML = budgetRows(); });
    Array.prototype.forEach.call(doc.querySelectorAll(".js-mix"), function (box) { if (!box.querySelector("svg")) box.innerHTML = mixChart(); });
  }

  var api = { render: render, budgetRows: budgetRows, mixChart: mixChart, figureCSS: figureCSS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BloomCharts = api;
})(this);
