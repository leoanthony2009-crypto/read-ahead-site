/* Reviewer page: the "Documents" and "Give feedback" tabs. Without JavaScript both parts are simply shown one after the
   other and the tabs are ordinary links. Nothing is stored or sent from here: the form is a plain HTML form. */
(function () {
  "use strict";
  var list = document.querySelector(".rv__tabs");
  if (!list) return;
  var tabs = Array.prototype.slice.call(list.querySelectorAll("a"));
  var panel = function (tab) { return document.getElementById(tab.hash.slice(1)); };
  var byHash = function (hash) { return tabs.filter(function (t) { return t.hash === hash; })[0]; };

  function show(tab) {
    tabs.forEach(function (t) {
      var on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      panel(t).hidden = !on;
    });
  }
  function go(tab) {
    show(tab);
    /* Previews that show this page inside another page do not allow its address to change; the tabs work without it. */
    try { if (location.hash !== tab.hash) history.pushState(null, "", tab.hash); } catch (e) { /* keep the address as it is */ }
    window.scrollTo(0, 0);
  }

  list.setAttribute("role", "tablist");
  tabs.forEach(function (t) {
    t.setAttribute("role", "tab");
    t.setAttribute("aria-controls", t.hash.slice(1));
    panel(t).setAttribute("role", "tabpanel");
    panel(t).setAttribute("aria-labelledby", t.id);
  });
  list.addEventListener("keydown", function (e) {
    var i = tabs.indexOf(document.activeElement), n = tabs.length;
    var to = { ArrowRight: (i + 1) % n, ArrowLeft: (i + n - 1) % n, Home: 0, End: n - 1, " ": i }[e.key];
    if (i < 0 || to === undefined) return;
    e.preventDefault();
    go(tabs[to]);
    tabs[to].focus();
  });
  document.addEventListener("click", function (e) {
    var a = e.target.closest('a[href^="#"]'), tab = a && byHash(a.hash);
    if (!tab || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    go(tab);
    tab.focus({ preventScroll: true });
  });
  window.addEventListener("popstate", function () { if (!location.hash || byHash(location.hash)) show(byHash(location.hash) || tabs[0]); });
  show(byHash(location.hash) || tabs[0]);
  if (byHash(location.hash)) window.scrollTo(0, 0);
})();
