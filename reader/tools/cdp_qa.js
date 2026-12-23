#!/usr/bin/env node
/* Browser QA for the READ AHEAD. Board prospectus reader (index.html) and register (sources.html),
 * via the Chrome DevTools Protocol (tools/cdp.js; Node 22+, no npm packages).
 * Usage: node tools/cdp_qa.js        exit code 1 on any failure */
"use strict";
const path = require("path"), fs = require("fs");
const { launch } = require("./cdp");
const ROOT = path.resolve(__dirname, "..");
const U = "file://" + path.join(ROOT, "index.html");
const SRC = "file://" + path.join(ROOT, "sources.html");
const results = [];
function rec(name, ok, detail) { results.push(ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail !== undefined ? "  — " + (typeof detail === "string" ? detail : JSON.stringify(detail)) : ""}`); }
const ind = b => b.evalJS('document.getElementById("indicator").textContent');
const vis = b => b.evalJS('[...document.querySelectorAll(".frame")].filter(f=>!f.hidden).map(f=>+f.dataset.frame).join(",")');
const hash = b => b.evalJS("location.hash");

(async () => {
  const b = await launch();
  const errors = [];
  await b.send("Log.enable");
  b.on(m => {
    if (m.method === "Runtime.exceptionThrown") errors.push(m.params.exceptionDetails.text + " " + ((m.params.exceptionDetails.exception || {}).description || ""));
    if (m.method === "Runtime.consoleAPICalled" && m.params.type === "error") errors.push(m.params.args.map(a => a.value).join(" "));
    // Font preloads (crossorigin) cannot load from file:// (no CORS origin); over http(s) they are same-origin. Ignore only that case.
    const fontFile = /^file:.*\.woff2/.test(m.params.entry ? (m.params.entry.url || "") : "") || /Access to font at 'file:/.test(m.params.entry ? m.params.entry.text : "");
    if (m.method === "Log.entryAdded" && m.params.entry.level === "error" && !fontFile && !/favicon/.test(m.params.entry.url || "")) errors.push(m.params.entry.text + " " + (m.params.entry.url || ""));
  });
  try {
    /* ---------- single-page navigation, 1440 ---------- */
    await b.open(U + "?view=single", 1440, 900, { wait: 400 });
    rec("Opens on page 1; indicator 'Page 1 of 7'", (await ind(b)) === "Page 1 of 7" && (await vis(b)) === "1");
    rec("Previous marked aria-disabled on page 1 (stays focusable, O7)", await b.evalJS('(e=>e.getAttribute("aria-disabled")==="true" && !e.disabled)(document.getElementById("prev"))'));
    rec("Status region: role=status, aria-live=polite", await b.evalJS('(s=>s.getAttribute("role")==="status"&&s.getAttribute("aria-live")==="polite")(document.getElementById("status"))'));
    await b.evalJS('document.body.focus()');
    const seq = [];
    for (let i = 0; i < 7; i++) { await b.key("ArrowRight", "ArrowRight", 39); seq.push(await vis(b)); }
    rec("ArrowRight steps 1→7 one page at a time, no wrap", seq.join("|") === "2|3|4|5|6|7|7", seq.join("|"));
    rec("Next marked aria-disabled on page 7; URL #page-7", (await b.evalJS('document.getElementById("next").getAttribute("aria-disabled")==="true"')) && (await hash(b)) === "#page-7");
    await b.evalJS('document.getElementById("next").focus(); document.getElementById("next").click()'); await b.sleep(60);
    rec("O7: Next at the last page keeps focus and stays on page 7", (await b.evalJS('document.activeElement.id')) === "next" && (await vis(b)) === "7");
    for (let i = 0; i < 6; i++) await b.key("ArrowLeft", "ArrowLeft", 37);
    rec("ArrowLeft returns to page 1", (await vis(b)) === "1");
    await b.key("End", "End", 35); const e1 = await vis(b); await b.key("Home", "Home", 36);
    rec("End → page 7, Home → page 1", e1 === "7" && (await vis(b)) === "1");
    await b.key("PageDown", "PageDown", 34);
    rec("PageDown → next page", (await vis(b)) === "2");
    await b.key("ArrowRight", "ArrowRight", 39); await b.sleep(50);
    const st = await b.evalJS('document.getElementById("status").textContent');
    rec("Live region announces page number and title", st === "Page 3 of 7: Reading as a right, not a privilege.", st);
    rec("Hidden pages are hidden AND inert", await b.evalJS('[...document.querySelectorAll(".frame")].every(f=>f.hidden===f.inert)'));
    rec("No focusable element inside hidden pages is reachable", await b.evalJS('[...document.querySelectorAll(".frame[hidden] a, .frame[hidden] [tabindex]")].every(e=>e.closest("[inert]"))'));
    await b.evalJS('history.back()'); await b.sleep(250);
    rec("Browser Back returns to the previous page (history)", (await vis(b)) === "2" && (await hash(b)) === "#page-2", await hash(b));
    await b.evalJS('history.forward()'); await b.sleep(250);
    rec("Browser Forward goes to page 3 again", (await vis(b)) === "3");
    await b.evalJS('document.getElementById("next").click()'); await b.sleep(50);
    rec("Next button click → page 4", (await vis(b)) === "4");
    await b.evalJS('document.getElementById("prev").click()'); await b.sleep(50);
    rec("Previous button click → page 3", (await vis(b)) === "3");
    await b.evalJS('(j=>{j.focus(); j.value="6"; j.dispatchEvent(new Event("change",{bubbles:true}))})(document.getElementById("jump"))'); await b.sleep(50);
    rec("'Go to' select jumps to page 6", (await vis(b)) === "6");
    await b.evalJS('document.getElementById("jump").dispatchEvent(new KeyboardEvent("keydown",{key:"ArrowRight",bubbles:true}))');
    rec("The reader ignores ←/→ while focus is in a form control (select)", (await vis(b)) === "6");
    await b.evalJS('document.getElementById("contentsBtn").click()'); await b.sleep(50);
    const cOpen = await b.evalJS('!document.getElementById("contents").hidden && document.getElementById("contentsBtn").getAttribute("aria-expanded")==="true" && document.activeElement.closest("#contents")!==null');
    rec("Contents opens (aria-expanded=true) and moves focus into the list", cOpen);
    rec("Contents marks the current page (aria-current)", await b.evalJS('document.querySelector("#contents [aria-current=page]").dataset.go==="6"'));
    await b.key("ArrowDown", "ArrowDown", 40);
    rec("Arrow keys in the contents list move focus, not pages", (await vis(b)) === "6" && await b.evalJS('document.activeElement.dataset.go==="7"'));
    await b.key("Escape", "Escape", 27);
    rec("Escape closes contents and returns focus to the button", await b.evalJS('document.getElementById("contents").hidden && document.activeElement.id==="contentsBtn"'));
    await b.evalJS('document.getElementById("contentsBtn").click(); document.querySelector("#contents a[data-go=\'2\']").click()'); await b.sleep(80);
    rec("Contents link jumps to page 2 and focuses the page", (await vis(b)) === "2" && await b.evalJS('document.activeElement.id==="page-2"'));
    rec("Every contents entry has a text label; thumbnails are decorative (alt='')", await b.evalJS('[...document.querySelectorAll("#contents a[data-go]")].every(a=>a.textContent.trim().length>5&&a.querySelector("img").getAttribute("alt")==="")'));
    rec("Thumbnail images exist", [1,2,3,4,5,6,7].every(n => fs.existsSync(path.join(ROOT, "assets", "thumbs", `page-${n}.jpg`))));
    /* ---------- deep links ---------- */
    await b.open(U + "?view=single#page-5", 1440, 900, { wait: 300 });
    rec("Deep link #page-5 opens page 5", (await vis(b)) === "5" && (await ind(b)) === "Page 5 of 7");
    await b.open(U + "?view=single#p4", 1440, 900, { wait: 300 });
    rec("Legacy deep link #p4 opens page 4", (await vis(b)) === "4");
    /* ---------- spreads ---------- */
    await b.open(U + "?view=spread#page-1", 1440, 900, { wait: 300 });
    const sp = [await vis(b)];
    for (let i = 0; i < 3; i++) { await b.evalJS('document.getElementById("next").click()'); sp.push(await vis(b)); }
    rec("Spreads at 1440: 1 | 2,3 | 4,5 | 6,7", sp.join(" | ") === "1 | 2,3 | 4,5 | 6,7", sp.join(" | "));
    rec("Spread indicator 'Pages 6–7 of 7'", (await ind(b)) === "Pages 6–7 of 7");
    const back = [];
    for (let i = 0; i < 3; i++) { await b.evalJS('document.getElementById("prev").click()'); back.push(await vis(b)); }
    rec("Spread back navigation 4,5 → 2,3 → 1", back.join(" | ") === "4,5 | 2,3 | 1", back.join(" | "));
    const sc = await b.evalJS('+getComputedStyle(document.querySelector(".frame")).getPropertyValue("--s")');
    rec("Spread scale at 1440 keeps print text ≥ 0.8 of A4 size", sc >= 0.8, sc);
    await b.open(U + "?view=spread#page-2", 1024, 768, { wait: 300 });
    rec("1024: spreads unavailable (button disabled), single page shown", (await b.evalJS('document.getElementById("viewSpread").disabled')) && (await vis(b)) === "2");
    /* ---------- linear ---------- */
    await b.open(U + "?view=linear#page-1", 1440, 900, { wait: 300 });
    rec("'Scroll all pages' shows all 7 pages, none inert, aria-pressed", (await vis(b)) === "1,2,3,4,5,6,7" && await b.evalJS('!document.querySelector(".frame[inert]") && document.getElementById("viewLinear").getAttribute("aria-pressed")==="true"'));
    /* ---------- motion ---------- */
    await b.open(U + "?view=single", 1440, 900, { wait: 300, motion: "reduce" });
    await b.evalJS('document.getElementById("next").click()');
    rec("prefers-reduced-motion: no page-turn animation", await b.evalJS('!document.querySelector(".turn-next,.turn-prev") && getComputedStyle(document.querySelector("[data-frame=\'2\']")).animationName==="none"'));
    await b.open(U + "?view=single", 1440, 900, { wait: 300, motion: "no-preference" });
    await b.evalJS('document.getElementById("next").click()');
    const anim = await b.evalJS('(f=>[getComputedStyle(f).animationName, getComputedStyle(f).animationDuration])(document.querySelector("[data-frame=\'2\']"))');
    const dur = parseFloat(anim[1]) * (/ms/.test(anim[1]) ? 1 : 1000);
    rec("Motion allowed: restrained turn between 180 and 350 ms", anim[0] === "turnNext" && dur >= 180 && dur <= 350, anim);
    await b.sleep(400);
    rec("Navigation does not depend on the animation (page 2 shown)", (await vis(b)) === "2");
    /* ---------- responsive ---------- */
    for (const [w, h] of [[320, 720], [390, 844], [768, 1024], [1024, 768], [1440, 900]]) {
      await b.open(U, w, h, { wait: 400 });
      const r = await b.evalJS(`({sw: document.documentElement.scrollWidth, narrow: document.documentElement.classList.contains("is-narrow"), body: parseFloat(getComputedStyle(document.querySelector("#page-2 .body-copy")).fontSize)})`);
      rec(`${w}px: no horizontal scrolling`, r.sw <= w, r.sw);
      if (w < 760) rec(`${w}px: reflowed reading mode (all pages, body ${r.body}px ≥ 16px, not scaled pages)`, r.narrow && r.body >= 16 && (await vis(b)) === "1,2,3,4,5,6,7" && await b.evalJS('getComputedStyle(document.querySelector(".frame > .page")).transform==="none"'));
    }
    await b.open(U + "#page-6", 390, 844, { wait: 500 });
    rec("390px deep link #page-6 scrolls to page 6", await b.evalJS('Math.abs(document.getElementById("page-6").getBoundingClientRect().top) < 40'), await b.evalJS('document.getElementById("page-6").getBoundingClientRect().top'));
    await b.open(U, 390, 844, { wait: 300 });
    rec("390px: tap targets in the reader bar ≥ 44px tall", await b.evalJS('[...document.querySelectorAll(".rbar a, .rbar button")].filter(e=>e.offsetParent).every(e=>e.getBoundingClientRect().height>=44)'));
    await b.open(U + "?view=single", 720, 450, { wait: 300 });
    rec("1440 at 200% zoom (720 CSS px): reflow layout", await b.evalJS('document.documentElement.classList.contains("is-narrow")'));
    /* ---------- semantics ---------- */
    await b.open(U, 1440, 900, { wait: 300 });
    rec("Exactly seven .page sections, each with an h2", await b.evalJS('document.querySelectorAll("section.page").length===7 && [...document.querySelectorAll("section.page")].every(s=>s.querySelector("h2"))'));
    rec("One h1; reader bar nav is a landmark", await b.evalJS('document.querySelectorAll("h1").length===1 && !!document.querySelector("nav.rbar-nav[aria-label]")'));
    rec("<html lang=en-GB>, document title set, robots noindex", await b.evalJS('document.documentElement.lang==="en-GB" && /Bloom Reading Futures 2030/.test(document.title) && /noindex/.test(document.querySelector("meta[name=robots]").content)'));
    rec("Visible label 'Board discussion draft'", await b.evalJS('(e=>e && e.offsetParent!==null && e.textContent.includes("Board discussion draft"))(document.querySelector(".draft-flag"))'));
    rec("Links to ../index.html, sources.html and the PDF; PDF file exists", (await b.evalJS('!!document.querySelector("a[href=\'../index.html\']") && !!document.querySelector("a[href=\'sources.html\']") && !!document.querySelector("a[href=\'Bloom_Reading_Futures_2030_Prospectus.pdf\']")')) && fs.existsSync(path.join(ROOT, "Bloom_Reading_Futures_2030_Prospectus.pdf")));
    rec("Running header: section on pages 2–7, document line on pages 2, 4 and 6", await b.evalJS('document.querySelectorAll(".runhead .rh-sec").length===6 && [...document.querySelectorAll(".runhead .rh-doc")].map(s=>s.closest(".page").dataset.page).join()==="2,4,6" && [...document.querySelectorAll(".runhead .rh-doc")].every(s=>s.textContent==="READ AHEAD. · Bloom Reading Futures 2030 · Board discussion draft")'));
    rec("Every image has alt; logos are the supplied SVGs", await b.evalJS('[...document.images].every(i=>i.hasAttribute("alt")) && [...document.querySelectorAll("img.cv-logo, img.close-logo, .rbar-home img")].every(i=>/assets\\/brand\\/read-ahead-(primary|reverse)\\.svg$/.test(i.src))'));
    rec("All images load (naturalWidth > 0; lazy Contents thumbnails excepted)", await b.evalJS('Promise.all([...document.images].filter(i=>i.loading!=="lazy").map(i=>i.complete?1:new Promise(r=>{i.onload=i.onerror=r}))).then(()=>[...document.images].filter(i=>i.loading!=="lazy").every(i=>i.naturalWidth>0))'));
    rec("Charts: SVG charts have title+desc; budget table rendered (9 lines + total; one combined staffing line)", await b.evalJS('[...document.querySelectorAll("svg[role=img]")].every(s=>s.querySelector("title")&&s.querySelector("desc")) && document.querySelectorAll("#budgetTable tbody tr").length===10'));
    rec("Old working name 'Trinidad & Tobago Reads' absent from the page", await b.evalJS('!document.body.textContent.includes("Tobago Reads")'));
    await b.evalJS('document.activeElement.blur()'); await b.key("Tab", "Tab", 9); await b.key("Tab", "Tab", 9);
    rec("Visible focus (keyboard): 3px outline on reader controls", await b.evalJS('(s=>s.outlineStyle!=="none"&&parseFloat(s.outlineWidth)>=3)(getComputedStyle(document.activeElement))'));

    /* ---------- council fixes (advocate R-1…R-4, minors) ---------- */
    for (const q of ["", "?view=linear"]) {
      await b.open(U + q, 1440, 900, { wait: 500 });
      const pre = await b.evalJS('({hash: location.hash, active: document.activeElement.id || document.activeElement.tagName})');
      await b.key("Tab", "Tab", 9);
      const first = await b.evalJS('(e=>e.className+"|"+e.textContent.trim())(document.activeElement)');
      rec(`Fresh load${q || " (no hash)"}: no hash written, nothing focused, first Tab = skip link`, pre.hash === "" && pre.active === "BODY" && first === "skip|Skip to the publication", { pre, first });
    }
    await b.open(U + "?view=single#page-4", 1440, 900, { wait: 400 });
    rec("Deep link #page-4 still opens page 4 with the hash kept", (await vis(b)) === "4" && (await hash(b)) === "#page-4");
    for (const [q, h] of [["?view=single#page-3", 700], ["?view=linear#page-3", 800]]) {
      await b.open(U + q, 1440, h, { wait: 400 });
      const hid = await b.evalJS(`(async () => {
        const bar = document.getElementById("rbar"), bad = [];
        const els = [...document.querySelectorAll(".frame:not([hidden]) a.src")].slice(0, 40);
        for (const el of els) {
          const y = el.getBoundingClientRect().top + scrollY;
          scrollTo(0, Math.max(0, y - 40)); await new Promise(r => setTimeout(r, 20));
          document.body.focus(); el.focus({ focusVisible: true }); await new Promise(r => setTimeout(r, 30));
          const r = el.getBoundingClientRect(), bb = bar.getBoundingClientRect().bottom;
          if (r.top < bb) bad.push(el.textContent + "@" + Math.round(r.top) + "<" + Math.round(bb));
        }
        return { n: els.length, bad };
      })()`);
      rec(`Focus not obscured by the sticky bar (${q.split("#")[0]}, 1440×${h}): ${hid.n} source tags`, hid.n > 0 && hid.bad.length === 0, hid.bad.slice(0, 5));
    }
    await b.open(U + "?view=single", 1440, 900, { wait: 1500 });
    const cls = await b.evalJS('new Promise(r=>{let s=0;new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) s+=e.value}).observe({type:"layout-shift",buffered:true}); setTimeout(()=>r(+s.toFixed(4)),200)})');
    rec("CLS on load at 1440×900 < 0.1 (was 0.98)", cls < 0.1, cls);
    await b.open(U + "?view=single", 390, 844, { wait: 1200 });
    const cls390 = await b.evalJS('new Promise(r=>{let s=0;new PerformanceObserver(l=>{for(const e of l.getEntries()) if(!e.hadRecentInput) s+=e.value}).observe({type:"layout-shift",buffered:true}); setTimeout(()=>r(+s.toFixed(4)),200)})');
    rec("CLS on load at 390×844 < 0.1", cls390 < 0.1, cls390);
    await b.open(U + "?view=single#page-7", 1440, 900, { wait: 400 });
    await b.evalJS('document.getElementById("page-7").focus()'); await b.key("Tab", "Tab", 9);
    const fol = await b.evalJS(`(() => { const a = document.activeElement;
      const cs = getComputedStyle(a); return { name: a.textContent.trim(), href: a.getAttribute("href"), fv: a.matches(":focus-visible"), color: cs.outlineColor, w: cs.outlineWidth }; })()`);
    rec("Page 7 folio link: named 'Source register', href kept, lime focus ring on forest", fol.name === "Source register" && fol.href === "sources.html" && fol.color === "rgb(217, 246, 83)" && parseFloat(fol.w) >= 3, fol);
    await b.open(U + "?view=single#page-2", 1440, 900, { wait: 400 });
    const hl0 = await b.evalJS("history.length");
    // v4.1 (S4): "Go to" moved from the toolbar into the Contents panel, so the panel is opened first.
    await b.evalJS('document.getElementById("contentsBtn").click()'); await b.sleep(60);
    await b.evalJS('document.getElementById("jump").focus()');
    await b.key("ArrowDown", "ArrowDown", 40); await b.key("ArrowDown", "ArrowDown", 40);
    const afterArrows = { vis: await vis(b), val: await b.evalJS('document.getElementById("jump").value'), hl: await b.evalJS("history.length") };
    await b.key("Enter", "Enter", 13);
    const afterEnter = await vis(b);
    rec("'Go to': arrow keys only choose (no page change, no history entries); Enter goes", afterArrows.vis === "2" && afterArrows.val === "4" && afterArrows.hl === hl0 && afterEnter === "4", { afterArrows, afterEnter });
    await b.evalJS('(j=>{j.value="6"})(document.getElementById("jump")); document.getElementById("jumpGo").click()');
    rec("'Go' button goes to the chosen page", (await vis(b)) === "6");
    rec("Board notes: landmark labels are distinct", await b.evalJS('(l=>new Set(l).size===l.length && l.every(x=>/page \\d/.test(x)))([...document.querySelectorAll("aside.board-note")].map(a=>a.getAttribute("aria-label")))'));
    rec("Contents thumbnails: accessible name '1. Together, a Nation of Readers' (spaced)", await b.evalJS('[...document.querySelectorAll("#contents a[data-go]")].every((a,i)=>a.textContent.replace(/\\s+/g," ").trim().startsWith((i+1)+". ")) && document.querySelector("#contents a[data-go]").textContent.replace(/\\s+/g," ").trim()==="1. Together, a Nation of Readers"'));
    await b.open(U + "?view=single", 1440, 900, { wait: 800 });
    const th0 = await b.evalJS('[...document.querySelectorAll("#contents img")].filter(i=>i.naturalWidth>0).length');
    await b.evalJS('document.getElementById("contentsBtn").click()'); await b.sleep(600);
    const th1 = await b.evalJS('[...document.querySelectorAll("#contents img")].filter(i=>i.naturalWidth>0).length');
    const thOk = await b.evalJS('[...document.querySelectorAll("#contents img")].every(i=>i.complete&&i.naturalWidth>0)');
    rec("Thumbnails load only when Contents opens (0 before, 7 after)", th0 === 0 && th1 === 7 && thOk, { th0, th1, thOk });
    rec("Header line has no access-restriction wording", await b.evalJS('(e=>e.offsetParent!==null && !/invitation|members only/.test(e.textContent))(document.querySelector(".draft-flag"))'));
    rec("Reader footer links ≥ 24 px tall (target size)", await b.evalJS('[...document.querySelectorAll(".rfoot a")].every(a=>a.getBoundingClientRect().height>=24)'));
    await b.open(U + "?view=spread#page-2", 1440, 900, { wait: 400 });
    await b.evalJS('document.getElementById("next").click()'); await b.sleep(50);
    const spa = await b.evalJS('document.getElementById("status").textContent');
    rec("Spread announcement punctuation", spa === "Pages 4 and 5 of 7. Page 4: The child at the centre. Page 5: Start small. Grow sustainably.", spa);
    await b.open(U + "?view=single", 1024, 768, { wait: 400 });
    rec("1024: Spreads button not offered; visible text explains why", await b.evalJS('(n=>document.getElementById("viewSpread").hidden && !n.hidden && n.offsetParent!==null && /wider window/.test(n.textContent))(document.getElementById("spreadNote"))'));
    for (const [w, h] of [[320, 720], [390, 844]]) {
      await b.open(U, w, h, { wait: 400 });
      const top = await b.evalJS('Math.round(document.getElementById("page-1").getBoundingClientRect().top)');
      // O9 keeps the PDF and sources links visible on narrow screens, so the bar is allowed one more row than in v3.
      rec(`${w}px: reader controls take < 160 px before the content`, top < 160, top);
      const nclip = await b.evalJS('[...document.querySelectorAll(".page > .notes")].map(n=>{const p=n.parentElement.getBoundingClientRect(),r=n.getBoundingClientRect();return {id:n.parentElement.id,over:Math.round(r.bottom-p.bottom)}}).filter(x=>x.over>0)');
      rec(`${w}px: every Notes strip stays inside its page (no clipped caveat)`, nclip.length === 0, nclip);
    }
    await b.open(U, 390, 844, { wait: 300 });
    await b.evalJS('document.getElementById("contentsBtn").click()'); await b.sleep(100);
    rec("390px: Sources, PDF and campaign links available in Contents (≥ 44 px)", await b.evalJS('[...document.querySelectorAll(".contents-links a")].filter(a=>a.offsetParent).length===3 && [...document.querySelectorAll(".contents-links a")].every(a=>a.getBoundingClientRect().height>=44)'));
    /* ---------- v4 additions ---------- */
    await b.open(U + "?view=single&fit=0#page-3", 1440, 900, { wait: 400 });
    await b.evalJS('document.getElementById("fitBtn").click()'); await b.sleep(150);
    rec("Fit page: whole A4 page in view at 1440×900, button pressed", await b.evalJS('(p=>{const r=p.getBoundingClientRect();return document.documentElement.classList.contains("is-fit") && r.top>=0 && r.bottom<=innerHeight+1 && document.getElementById("fitBtn").getAttribute("aria-pressed")==="true"})(document.getElementById("page-3"))'));
    await b.evalJS('document.getElementById("fitBtn").click()'); await b.sleep(80);
    rec("Fit page off again: fit to width, button not pressed", await b.evalJS('!document.documentElement.classList.contains("is-fit") && document.getElementById("fitBtn").getAttribute("aria-pressed")==="false"'));
    await b.evalJS('document.getElementById("next").click()'); await b.sleep(80);
    const st4 = await b.evalJS('document.getElementById("status").textContent');
    rec("S3: live region names the page title in plain text", st4 === "Page 4 of 7: The child at the centre", st4);
    rec("S4: every source tag's accessible name contains its visible text", await b.evalJS('[...document.querySelectorAll("a.src")].every(a=>(a.getAttribute("aria-label")||a.textContent).includes(a.textContent.trim()))'));
    const raw = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    rec("S2: budget rows (10 lines + total) and funding mix are static HTML", (raw.split("<!--bake:budget-->")[1] || "").split("<!--/bake:budget-->")[0].split("<tr").length - 1 >= 10 && />Total</.test(raw) && raw.includes('<!--bake:mix--><div class="mix-wrap"><svg'));
    await b.send("Emulation.setScriptExecutionDisabled", { value: true });
    await b.open(U, 390, 844, { wait: 400 });
    const nj = await b.send("Runtime.evaluate", { expression: 'JSON.stringify({sw: document.documentElement.scrollWidth, pages: [...document.querySelectorAll(".page")].filter(p => p.getBoundingClientRect().height > 300).length, rows: document.querySelectorAll("#budgetTable tbody tr").length})', returnByValue: true });
    await b.send("Emulation.setScriptExecutionDisabled", { value: false });
    const njv = JSON.parse(nj.result.value);
    rec("S2: without JavaScript at 390px all 7 pages reflow, no sideways scroll, budget rows present", njv.sw <= 390 && njv.pages === 7 && njv.rows >= 10, njv);
    await b.open(U + "?view=single", 1440, 900, { wait: 400, motion: "no-preference" });
    await b.evalJS('document.getElementById("next").click()');
    const an = await b.evalJS('(f=>({n:getComputedStyle(f).animationName,d:parseFloat(getComputedStyle(f).animationDuration)*1000}))(document.querySelector(".frame:not([hidden]).turn-next")||document.querySelector(".frame.turn-next")||document.body)');
    rec("Page turn: one restrained transition of 180–350 ms", an.n !== "none" && an.d >= 180 && an.d <= 350, an);
    await b.open(U + "?view=single", 1440, 900, { wait: 400, motion: "reduce" });
    await b.evalJS('document.getElementById("next").click()');
    rec("Page turn animation is off under reduced motion", await b.evalJS('[...document.querySelectorAll(".frame")].every(f=>getComputedStyle(f).animationName==="none")'));
    /* ---------- v4.1 second-review fixes ---------- */
    await b.open(U + "?view=single&fit=1#page-4", 1440, 900, { wait: 400 });
    const fit41 = await b.evalJS('(p=>({s:+getComputedStyle(p.parentNode).getPropertyValue("--s"), body:parseFloat(getComputedStyle(document.querySelector("#page-4 .lead")).fontSize)*p.getBoundingClientRect().width/793.7, fit:document.documentElement.classList.contains("is-fit"), bottom:p.getBoundingClientRect().bottom}))(document.getElementById("page-4"))');
    rec("S5: Fit page at 1440×900 shows the whole page with body text ≥ 11 px", fit41.fit && fit41.body >= 10.99 && fit41.bottom <= 901, fit41);
    await b.open(U + "?view=single&fit=0#page-4", 1440, 700, { wait: 400 });
    await b.evalJS('document.getElementById("fitBtn").click()'); await b.sleep(150);
    const fit41b = await b.evalJS('({fit:document.documentElement.classList.contains("is-fit"), pressed:document.getElementById("fitBtn").getAttribute("aria-pressed"), s:+getComputedStyle(document.querySelector("[data-frame=\'4\']")).getPropertyValue("--s"), msg:document.getElementById("status").textContent})');
    rec("S5: Fit page in a short window (1440×700) falls back to fit width and says so", !fit41b.fit && fit41b.s >= 1 && /smaller than 11 pixels/.test(fit41b.msg), fit41b);
    await b.evalJS('document.getElementById("fitBtn").click()');
    await b.open(U + "?view=single#page-7", 1440, 900, { wait: 300 });
    await b.evalJS('document.getElementById("next").click()'); await b.sleep(120);
    const endN = await b.evalJS('document.getElementById("status").textContent');
    await b.open(U + "?view=single#page-1", 1440, 900, { wait: 300 });
    await b.evalJS('document.getElementById("prev").click()'); await b.sleep(120);
    const endP = await b.evalJS('document.getElementById("status").textContent');
    rec("O5: pressing Next on the last page / Previous on the first is announced", endN === "Last page." && endP === "First page.", { endN, endP });
    const bar41 = await b.evalJS('(r=>({h:Math.round(r.getBoundingClientRect().height), boxed:[...r.querySelectorAll("button, a")].filter(e=>{const c=getComputedStyle(e); return e.offsetParent && ["Top","Right","Bottom","Left"].every(k=>parseFloat(c["border"+k+"Width"])>0)}).map(e=>e.id||e.className)}))(document.getElementById("rbar"))');
    rec("S4: reader bar is one row at 1440 (≤ 48 px) with no boxed controls", bar41.h <= 48 && bar41.boxed.length === 0, bar41);
    await b.open(U + "?view=single#page-3", 1440, 900, { wait: 300 });
    await b.evalJS('(()=>{const f=[...document.querySelectorAll("#page-3 a")], i=f.indexOf(document.querySelector(".rights-band a.src")); f[i-1].focus(); return true})()');
    await b.key("Tab", "Tab", 9);
    const ring = await b.evalJS('(a=>({inBand:!!a.closest(".rights-band"), fv:a.matches(":focus-visible"), c:getComputedStyle(a).outlineColor}))(document.activeElement)');
    rec("N2: source tags on the page 3 forest band take the lime focus ring", ring.inBand && ring.fv && ring.c === "rgb(217, 246, 83)", ring);
    await b.open(U, 390, 844, { wait: 400 });
    const px = await b.evalJS('(()=>{const s=document.querySelector(".pirls-plot svg"), k=s.getBoundingClientRect().width/s.viewBox.baseVal.width; return Math.min(...[...s.querySelectorAll("text")].map(t=>parseFloat(getComputedStyle(t).fontSize)*k))})()');
    rec("C2: 390 px: every PIRLS chart label renders at ≥ 12 px", px >= 12, +px.toFixed(2));
    const dec = await b.evalJS('(h=>{const i=document.querySelector(".dec-intro"); return {h:getComputedStyle(h).display, i:getComputedStyle(i).display, below:i.getBoundingClientRect().top>=h.getBoundingClientRect().bottom-1}})(document.getElementById("dec-t"))');
    rec("C3: 390 px: 'Decision required now' and its intro are on separate lines", dec.h === "block" && dec.i === "block" && dec.below, dec);
    await b.open(U + "?view=single&fit=0#page-4", 1440, 900, { wait: 400 });
    await b.evalJS(`(()=>{const s=document.createElement("style");s.textContent="*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}";document.head.appendChild(s);return true})()`); await b.sleep(500);
    const foot = await b.evalJS('(f=>{f.scrollIntoView({block:"center"}); const r=f.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2, r.top+r.height/2); return {ok:h===f||f.contains(h), hit:h&&h.tagName+"."+h.className}})(document.querySelector(".rfoot a"))');
    rec("N1: with WCAG 1.4.12 text spacing the frame follows the page; the footer is not covered", foot.ok, foot);
    /* ---------- v4.2 owner-approved changes ---------- */
    for (const [w, h] of [[390, 844], [320, 720]]) {
      await b.open(U, w, h, { wait: 400 });
      const pb = await b.evalJS('(()=>{const c=[...document.querySelectorAll(".rbar a, .rbar button")].filter(e=>e.offsetParent && !e.closest(".contents")); const rows=[...new Set(c.map(e=>Math.round(e.getBoundingClientRect().top/12)))]; const id=e=>e.id||e.className; const r1=["contentsBtn","prev","next"].map(i=>document.getElementById(i).getBoundingClientRect().top); return {rows:rows.length, ctrls:c.map(id), row1:Math.max(...r1)-Math.min(...r1)<2, pdfBelow:document.querySelector(".rbar-pdf").getBoundingClientRect().top>r1[0]+20, minH:Math.min(...c.map(e=>e.getBoundingClientRect().height)), sw:document.documentElement.scrollWidth}})()');
      rec(`O-e: ${w}px reader bar is two rows (Contents · ← n/7 →, then Download PDF), Sources not in the bar, targets ≥ 44 px`, pb.rows === 2 && pb.row1 && pb.pdfBelow && pb.ctrls.join() === "contentsBtn,prev,next,rbar-pdf" && pb.minH >= 44 && pb.sw <= w, pb);
    }
    await b.evalJS('document.getElementById("contentsBtn").click()'); await b.sleep(100);
    rec("O-e: 320px: Sources reachable inside the Contents panel ('Source register', ≥ 44 px)", await b.evalJS('(a=>!!a && a.offsetParent!==null && a.textContent.trim()==="Source register" && a.getBoundingClientRect().height>=44)(document.querySelector(".contents-links a[href=\'sources.html\']"))'));
    await b.open(U + "?view=spread&fit=1#page-6", 1440, 900, { wait: 500 });
    const sp42 = await b.evalJS('(()=>{const a=document.getElementById("page-6").getBoundingClientRect(), c=document.getElementById("page-7").getBoundingClientRect(), s=+getComputedStyle(document.querySelector("[data-frame=\'6\']")).getPropertyValue("--s"), bar=document.getElementById("rbar").getBoundingClientRect().height, wfit=Math.min((Math.min(innerWidth,document.documentElement.clientWidth)-50)/(793.7*2),1.1), hfit=(innerHeight-bar-12)/1122.5; return {s, wfit:+wfit.toFixed(4), hfit:+hfit.toFixed(4), spread:document.documentElement.classList.contains("is-spread"), fit:document.documentElement.classList.contains("is-fit"), bottom:Math.max(a.bottom,c.bottom), sameRow:Math.abs(a.top-c.top)<1}})()');
    rec("O-d: Spreads with Fit page at 1440×900: scale = min(width fit, height fit) ≥ 0.75, both pages wholly in view", sp42.spread && sp42.fit && sp42.sameRow && Math.abs(sp42.s - Math.min(sp42.wfit, sp42.hfit)) < 0.002 && sp42.s >= 0.7498 && sp42.bottom <= 901, sp42);
    await b.open(U + "?view=spread&fit=1#page-6", 1440, 700, { wait: 500 });
    const sp42b = await b.evalJS('({fit:document.documentElement.classList.contains("is-fit"), spread:document.documentElement.classList.contains("is-spread"), s:+getComputedStyle(document.querySelector("[data-frame=\'6\']")).getPropertyValue("--s")})');
    rec("O-d: Spreads with Fit page in a short window (1440×700) keep the 0.75 floor and fit the width", sp42b.spread && !sp42b.fit && sp42b.s > 0.85, sp42b);
    await b.open(U, 1440, 900, { wait: 300 });
    rec("O-g: no '01 Vision' kicker on the cover; the cover title is the first heading on page 1", await b.evalJS('!document.querySelector("#page-1 .cv-kicker") && !/01\\s*Vision/.test(document.getElementById("page-1").textContent) && document.querySelector("#page-1 h2, #page-1 h3").id==="p1-title"'));
    rec("v4.2: p6 Notes strip carries the rounding note; the p6 Leadership paragraph is gone", await b.evalJS('/Shares are rounded to one decimal place, so they may not add to exactly 100%\\./.test(document.querySelector("#page-6 > .notes").textContent) && !document.querySelector("#page-6 .coi") && !/Paid professional leadership/.test(document.getElementById("page-6").textContent)'));
    /* ---------- v4.5 highlight system (sharpened tables and diagrams) ---------- */
    await b.open(U + "?print", 1000, 1200, { wait: 500, media: "print" });
    const hs = await b.evalJS(`(() => {
      const LIME = "rgb(217, 246, 83)";
      const lime = el => { const all = [el, ...el.querySelectorAll("*")]; return all.some(e => { const c = getComputedStyle(e), b4 = getComputedStyle(e, "::before");
        return c.backgroundColor === LIME || c.fill === LIME || c.borderLeftColor === LIME && parseFloat(c.borderLeftWidth) >= 3 || b4.backgroundColor === LIME; }); };
      const figs = [...document.querySelectorAll(".hl-fig")];
      const rows = figs.map(f => ({ page: f.closest(".page").dataset.page, no: [...f.querySelectorAll(".fig-no")].map(n => n.textContent.trim()), hl: f.querySelectorAll(".hl").length, lime: [...f.querySelectorAll(".hl")].every(lime) }));
      const seq = rows.map(r => r.no[0] || "?");
      const nth = k => seq.filter(t => t.startsWith(k)).map(t => +t.split(" ")[1]);
      const inOrder = a => a.every((n, i) => n === i + 1);
      const stray = [...document.querySelectorAll(".page .hl")].filter(h => !h.closest(".hl-fig")).length;
      const amts = [...document.querySelectorAll("#budgetTable tbody .amt")].map(a => Math.round(a.getBoundingClientRect().right * 2) / 2);
      const tot = getComputedStyle(document.querySelector("#budgetTable .total th"));
      const head = getComputedStyle(document.querySelector("#budgetTable thead th"));
      const os = document.querySelector("#page-4 .osx");
      return { n: figs.length, rows, seq, figs: nth("Figure"), tables: nth("Table"), inOrder: inOrder(nth("Figure")) && inOrder(nth("Table")), stray,
        amtAligned: Math.max(...amts) - Math.min(...amts) <= 1, total: tot.borderTopStyle + " " + tot.fontWeight, head: head.backgroundColor + " / " + head.color + " / " + head.position,
        os: os ? { label: /Proposed digital infrastructure\. Not yet built, funded or endorsed\./.test(os.textContent), money: /TT\$|\d{2},\d{3}/.test(os.textContent), engines: [...os.querySelectorAll(".osx-row li")].map(l => l.textContent.trim()).join(" | "), stages: os.querySelectorAll(".osx-cycle > span:not(.vh):not(.osx-back)").length } : null };
    })()`);
    rec("v4.5: every numbered table and chart has exactly one lime highlight (class hl), and no highlight sits outside them", hs.rows.every(r => r.hl === 1 && r.lime) && hs.stray === 0 && hs.n === 14, hs.rows.filter(r => r.hl !== 1 || !r.lime).concat([{ stray: hs.stray, n: hs.n }]));
    rec("v4.5: every numbered table and chart carries one number chip; Figures 1–9 and Tables 1–5 run in reading order", hs.rows.every(r => r.no.length === 1) && hs.inOrder && hs.figs.length === 9 && hs.tables.length === 5, hs.seq.join(", "));
    rec("v4.5: p6 budget table: visible forest header band, amounts right-aligned in one column, total bold over a double rule", hs.amtAligned && /^double (700|bold)$/.test(hs.total) && hs.head.startsWith("rgb(24, 63, 50) / rgb(244, 238, 226)") && !/absolute/.test(hs.head), { amt: hs.amtAligned, total: hs.total, head: hs.head });
    rec("v4.5: p4 Figure 5 Bloom OS: labelled proposed and not built, funded or endorsed; no money; three engines on Bloom Core; six-stage cycle", !!hs.os && hs.os.label && !hs.os.money && hs.os.stages === 6 && /^Bloom Read delivers \| EduTrend informs \| Bloom BSC directs \| All on Bloom Core$/.test(hs.os.engines), hs.os);
    await b.open(U, 390, 844, { wait: 400 });
    const os390 = await b.evalJS('(o=>{const r=o.getBoundingClientRect(); return {w:Math.round(r.width), sw:document.documentElement.scrollWidth, cells:[...o.querySelectorAll(".osx-row li")].every(l=>l.scrollWidth<=l.clientWidth+1), px:parseFloat(getComputedStyle(o.querySelector(".osx-row li")).fontSize)}})(document.querySelector("#page-4 .osx"))');
    rec("v4.5: 390 px: Bloom OS figure reflows (2 × 2 cells, 16 px text, no sideways scroll)", os390.sw <= 390 && os390.cells && os390.px >= 16, os390);
    /* ---------- print ---------- */
    await b.open(U, 1200, 900, { wait: 300, media: "print" });
    const pr = await b.evalJS('({bar: getComputedStyle(document.querySelector(".rbar")).display, frames: [...document.querySelectorAll(".frame")].filter(f=>getComputedStyle(f).display!=="none").length, h: [...document.querySelectorAll(".page")].map(p=>Math.round(p.getBoundingClientRect().height))})');
    rec("Print media: controls hidden, all 7 pages at 297 mm (1123 px)", pr.bar === "none" && pr.frames === 7 && pr.h.every(h => Math.abs(h - 1123) <= 1), pr);
    /* ---------- sources.html ---------- */
    await b.open(SRC, 390, 844, { wait: 300 });
    rec("sources.html 390px: no page-level horizontal scroll; tables in focusable named regions", await b.evalJS('document.documentElement.scrollWidth<=390 && [...document.querySelectorAll(".tw")].every(t=>t.tabIndex===0&&t.getAttribute("aria-label"))'));
    rec("sources.html: noindex, back link to the reader, link to campaign page", await b.evalJS('/noindex/.test(document.querySelector("meta[name=robots]").content) && document.getElementById("backLink").getAttribute("href").startsWith("index.html") && document.getElementById("siteLink").getAttribute("href")==="../index.html"'));
    const tags = await b.evalJS('[...new Set([...document.querySelectorAll("tbody tr[id]")].map(r=>r.id))]');
    const html = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
    const used = [...html.matchAll(/href="sources\.html#([A-Z]+\d+)"/g)].map(m => m[1]);
    rec("Every source tag in the reader resolves to a register row", used.every(t => tags.includes(t)), used.filter(t => !tags.includes(t)));
    rec("No JavaScript errors or failed loads in any run", errors.length === 0, errors.slice(0, 5));
  } finally { b.close(); }
  const fails = results.filter(x => !x).length;
  console.log(`\n${results.length - fails}/${results.length} browser checks passed`);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
