/* READ AHEAD. landing page: mobile menu and the masthead logo hand-off. No tracking, no network requests.
   The preview notes are native <details>, so they work without JavaScript. */
(function () {
  "use strict";
  var btn = document.querySelector(".menu-btn");
  var nav = document.getElementById("site-nav");
  if (btn && nav) {
    var setOpen = function (open) {
      btn.setAttribute("aria-expanded", String(open));
      nav.classList.toggle("is-open", open);
    };
    btn.addEventListener("click", function () { setOpen(btn.getAttribute("aria-expanded") !== "true"); });
    nav.addEventListener("click", function (e) { if (e.target.closest("a") && getComputedStyle(btn).display !== "none") setOpen(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && btn.getAttribute("aria-expanded") === "true") { setOpen(false); btn.focus(); }
    });
  }

  /* The hero wordmark is the logo on the first screen; the small masthead mark appears only once it has gone. */
  var mark = document.querySelector(".hero__mark");
  if (mark && "IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      document.body.classList.toggle("past-hero", !entries[0].isIntersecting);
    }, { rootMargin: "-80px 0px 0px 0px" }).observe(mark);
  }

  /* Print every preview note. */
  window.addEventListener("beforeprint", function () {
    document.querySelectorAll("details").forEach(function (d) { d.open = true; });
  });
})();
