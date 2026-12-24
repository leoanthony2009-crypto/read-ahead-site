/* One-file reviewer page only (put in by build_reviewer_page.py): turns the answers into plain text that a reviewer can
   copy or save and send back, for when the online form cannot be reached. Nothing here uses the network. */
(function () {
  "use strict";
  var form = document.querySelector(".fb__form"), box = document.getElementById("fb-text"), said = document.getElementById("fb-said");
  var clean = function (el) { return el.textContent.replace(/\s+/g, " ").trim(); };
  function answers() {
    var out = ["READ AHEAD. reviewer feedback"], data = new FormData(form);
    var add = function (q, a) { out.push("", q, a || "(no answer)"); };
    add("Role", data.get("role"));
    add("What I read", Array.prototype.map.call(form.querySelectorAll('input[type="checkbox"]:checked'), function (c) { return clean(c.parentNode); }).join(", "));
    form.querySelectorAll(".fb__rate").forEach(function (f) { add(clean(f.querySelector("legend")), data.get(f.querySelector("input").name)); });
    form.querySelectorAll("textarea[name]").forEach(function (t) { add(clean(form.querySelector('label[for="' + t.id + '"]')), t.value.trim()); });
    add("Name", data.get("name")); add("Email", data.get("email"));
    return out.join("\n") + "\n";
  }
  function ready() {
    if (!form.reportValidity()) return false;
    box.value = answers();
    document.getElementById("fb-out").hidden = false;
    return true;
  }
  document.getElementById("fb-copy").addEventListener("click", function () {
    if (!ready()) return;
    box.focus(); box.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) { /* the text stays selected for the reader to copy */ }
    said.textContent = ok ? "Copied. Paste it into a message to the person who shared this file." : "Your answers are selected below. Copy them into a message to the person who shared this file.";
  });
  document.getElementById("fb-save").addEventListener("click", function () {
    if (!ready()) return;
    var a = document.createElement("a"), url = URL.createObjectURL(new Blob([box.value], { type: "text/plain;charset=utf-8" }));
    a.href = url; a.download = "READ_AHEAD_feedback.txt";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    said.textContent = "Look for READ_AHEAD_feedback.txt in your downloads and send it to the person who shared this file. If it is not there, copy the text below.";
  });
})();
