/* READ AHEAD. landing page. The phone menu is Bootstrap's Collapse; the accordions are native <details>, so they open
   without JavaScript. This file adds: links that open the section they point to, "Open all", the logo hand-off and
   printing with every section open. No tracking, no network requests. */
(function () {
  "use strict";
  var root = document.documentElement;
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  var each = function (list, fn) { Array.prototype.forEach.call(list, fn); };

  /* Menu: Bootstrap opens and closes it. If Bootstrap did not load, drop "js" so the menu is simply shown. */
  if (!window.bootstrap) root.classList.remove("js");
  else if (btn && nav) {
    var menu = window.bootstrap.Collapse.getOrCreateInstance(nav, { toggle: false });
    /* Bootstrap ignores hide() while the menu is still opening, so wait for it to finish. */
    var close = function () {
      if (nav.classList.contains("collapsing") && btn.getAttribute("aria-expanded") === "true")
        nav.addEventListener("shown.bs.collapse", function () { menu.hide(); }, { once: true });
      else menu.hide();
    };
    nav.addEventListener("click", function (e) { if (e.target.closest("a")) close(); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { close(); btn.focus(); }
    });
  }

  /* A link to a section inside a closed panel opens every panel around it, then goes there. */
  function reveal() {
    var id;
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { return; }
    var target = id && document.getElementById(id);
    if (!target) return;
    for (var d = target.closest("details"); d; d = d.parentElement && d.parentElement.closest("details")) d.open = true;
    if (!target.closest("details")) return;
    target.scrollIntoView();
    var summary = target.matches("details") && target.querySelector("summary");
    if (summary) summary.focus({ preventScroll: true });
  }
  /* On a link press and on arrival only: Back and Forward keep the place the browser remembers. */
  document.addEventListener("click", function (e) { if (e.target.closest('a[href^="#"]')) setTimeout(reveal, 0); });
  reveal();

  /* "Open all / Close all" on the longer groups. */
  each(document.querySelectorAll(".accordion"), function (group) {
    var items = group.querySelectorAll(":scope > details");
    if (items.length < 4) return;
    var all = document.createElement("button");
    all.type = "button";
    all.className = "acc-all";
    var label = function () {
      var open = group.querySelectorAll(":scope > details[open]").length === items.length;
      all.textContent = open ? "Close all" : "Open all";
      all.setAttribute("aria-label", all.textContent + ": " + group.getAttribute("data-name"));
      return open;
    };
    all.addEventListener("click", function () { var open = label(); each(items, function (d) { d.open = !open; }); label(); });
    each(items, function (d) { d.addEventListener("toggle", label); });
    label();
    group.parentNode.insertBefore(all, group);
  });

  /* The hero wordmark is the logo on the first screen; the small masthead mark appears only once it has gone. */
  var mark = document.querySelector(".hero__mark");
  if (mark && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      document.body.classList.toggle("past-hero", !entries[0].isIntersecting);
    }, { rootMargin: "-64px 0px 0px 0px" }).observe(mark);
  }

  /* Print with every section open, then put them back as they were. */
  var closed = [];
  window.addEventListener("beforeprint", function () {
    closed = [];
    each(document.querySelectorAll("details:not([open])"), function (d) { closed.push(d); d.open = true; });
  });
  window.addEventListener("afterprint", function () { closed.forEach(function (d) { d.open = false; }); });
})();
