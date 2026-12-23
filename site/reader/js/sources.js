/* READ AHEAD. reader source register: "Return to the prospectus" opens the page last shown in the reader (stored for this
 * tab only). The stored value is accepted only if it is a single digit 1-7 (v4.4: moved out of an inline script). */
(function () {
  try { var n = sessionStorage.getItem("readahead-page"); if (/^[1-7]$/.test(n || "")) document.getElementById("backLink").href = "index.html#page-" + n; } catch (e) {}
})();
