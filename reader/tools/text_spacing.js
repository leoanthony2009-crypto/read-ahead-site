#!/usr/bin/env node
/* WCAG 1.4.12 text-spacing check (v4.1, second-review finding N1). Applies the standard bookmarklet CSS
 * (line-height 1.5, letter-spacing 0.12em, word-spacing 0.16em, paragraph spacing 2em) and counts pairs of text
 * boxes from different elements that overlap by more than 4 px both ways, per page, in every reader view.
 * Adapted from the second accessibility audit's ts_overlap.js. Without spacing, tight display leading (line-height
 * under 1) gives a few line-box overlaps that are not glyph collisions; those are reported, not failed.
 * Exit 1 if any page has an overlapping pair WITH text spacing, or the reader footer ends up covered.
 * Usage: node tools/text_spacing.js */
"use strict";
const path = require("path");
const { launch, sleep } = require("./cdp");
const U = "file://" + path.resolve(__dirname, "..", "index.html");
const TS = `(()=>{const s=document.createElement('style');s.textContent='*{line-height:1.5!important;letter-spacing:.12em!important;word-spacing:.16em!important}p{margin-bottom:2em!important}';document.head.appendChild(s);return true})()`;
const OVL = `(()=>{const pgs=[...document.querySelectorAll('section.page')].filter(p=>p.getBoundingClientRect().width>0 && !p.closest('[inert]')); const res={};
 for (const pg of pgs) { const boxes=[]; const w=document.createTreeWalker(pg, NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ if(!n.textContent.trim()) continue; const el=n.parentElement; if(el.closest('.vh')) continue; const cs=getComputedStyle(el); if(cs.visibility==='hidden'||cs.opacity==='0') continue; const rg=document.createRange(); rg.selectNodeContents(n); for (const r of rg.getClientRects()) if(r.width>2&&r.height>2) boxes.push({r, el, t:n.textContent.trim().slice(0,24)}); }
   const hits=[]; for (let i=0;i<boxes.length;i++) for (let j=i+1;j<boxes.length;j++){ const a=boxes[i], b=boxes[j]; if(a.el===b.el||a.el.contains(b.el)||b.el.contains(a.el)) continue; const ox=Math.min(a.r.right,b.r.right)-Math.max(a.r.left,b.r.left), oy=Math.min(a.r.bottom,b.r.bottom)-Math.max(a.r.top,b.r.top); if(ox>4&&oy>4) hits.push(a.t+' <> '+b.t); }
   res[pg.id]={pairs:hits.length, ex:[...new Set(hits)].slice(0,6)}; }
 return res; })()`;
(async () => {
  const b = await launch(); let bad = 0;
  try {
    const views = [
      ["single 1440", p => [U + "?view=single&fit=0#page-" + p, 1440, 900], [1, 2, 3, 4, 5, 6, 7]],
      ["fit 1440", p => [U + "?view=single&fit=1#page-" + p, 1440, 900], [1, 2, 3, 4, 5, 6, 7]],
      ["spread 1440", p => [U + "?view=spread&fit=0#page-" + p, 1440, 900], [1, 2, 4, 6]],
      ["scroll 1024", () => [U + "?view=linear", 1024, 900], [0]],
      ["reflow 390", () => [U, 390, 844], [0]]];
    for (const [label, url, list] of views) {
      for (const ts of [false, true]) {
        const R = {};
        for (const p of list) { const [u, w, h] = url(p); await b.open(u, w, h); if (ts) { await b.evalJS(TS); await sleep(500); } Object.assign(R, await b.evalJS(OVL)); }
        const n = Object.values(R).reduce((a, v) => a + v.pairs, 0);
        console.log(`      ${label.padEnd(12)} ${ts ? "with spacing" : "as designed "}  ` + Object.entries(R).map(([id, v]) => id.replace("page-", "p") + ":" + v.pairs).join(" "));
        if (ts && n) { bad++; for (const [id, v] of Object.entries(R)) if (v.pairs) console.log("FAIL  " + label + " " + id + " " + JSON.stringify(v.ex)); }
      }
    }
    await b.open(U + "?view=single&fit=0#page-4", 1440, 900); await b.evalJS(TS); await sleep(500);
    const f = await b.evalJS(`(f=>{f.scrollIntoView({block:'center'}); const r=f.getBoundingClientRect(), h=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2); return h===f||f.contains(h)})(document.querySelector('.rfoot a'))`);
    console.log((f ? "PASS" : "FAIL") + "  reader footer reachable (not under the page) with text spacing"); if (!f) bad++;
  } finally { b.close(); }
  console.log(bad ? "text spacing: " + bad + " FAIL" : "text spacing (WCAG 1.4.12): PASS, 0 overlapping text pairs in every view");
  process.exitCode = bad ? 1 : 0;
})().catch(e => { console.error(e); process.exit(1); });
