/* READ AHEAD. landing page: runs in <head> before first paint, so styles that depend on JavaScript (the mobile menu)
   apply without a flash. A same-origin file, not an inline script, so the Content-Security-Policy needs no hash (v4.4). */
document.documentElement.classList.add("js");
