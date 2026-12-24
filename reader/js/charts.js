/* READ AHEAD. / Bloom Reading Futures 2030: fills every [data-fig] span from js/data.js.
 * The same values are typed into index.html as fallbacks, so the page reads without JavaScript;
 * tools/check_figures.js fails if the two disagree. */
(function (root) {
  "use strict";
  var D = root.BLOOM_DATA || (typeof require === "function" ? require("./data.js") : null);

  function render(doc) {
    doc = doc || document;
    var figs = D.figures();
    Array.prototype.forEach.call(doc.querySelectorAll("[data-fig]"), function (el) {
      var k = el.getAttribute("data-fig");
      if (figs[k] !== undefined && el.textContent !== figs[k]) el.textContent = figs[k];
    });
  }

  var api = { render: render };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BloomCharts = api;
})(this);
