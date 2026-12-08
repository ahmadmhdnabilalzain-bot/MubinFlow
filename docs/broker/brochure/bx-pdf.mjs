import { chromium } from "@playwright/test";
const dir = "/tmp/claude-0/-home-user/55600167-2f81-585b-8597-bc047d967ec5/scratchpad/brochure";
const file = "file://" + dir + "/brochure2.html";
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 794, height: 1123 }, deviceScaleFactor: 2 });
await p.emulateMedia({ media: "print" });
await p.goto(file, { waitUntil: "networkidle" }); await p.evaluate(() => document.fonts.ready);
await p.waitForTimeout(500);
console.log("Inter loaded:", await p.evaluate(() => [document.fonts.check("600 12px Montserrat"), [...document.fonts].filter(f=>f.status==="loaded").map(f=>f.family+" "+f.weight).join(",")]));
const rep = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll(".page").forEach((pg, i) => {
    const pr = pg.getBoundingClientRect();
    const foot = pg.querySelector(".foot").getBoundingClientRect();
    pg.querySelectorAll("*").forEach(el => {
      if (el.closest(".foot") || el.closest(".hero-bg") || el.closest(".screen") || el.closest(".browser img")) return;
      if (el.tagName === "IMG") return;
      const r = el.getBoundingClientRect(); if (!r.width || !r.height) return;
      if (el.closest(".col .shot") && !el.matches(".col .shot")) return;
      if (r.bottom > foot.top + 0.5 || r.right > pr.right + 0.5 || r.left < pr.left - 0.5) out.push(`p${i+1} ${el.tagName}.${el.className} bottom=${(r.bottom-pr.top).toFixed(0)} foot=${(foot.top-pr.top).toFixed(0)} right=${(r.right-pr.left).toFixed(0)}`);
      // text overflow inside element
      if (el.scrollHeight > el.clientHeight + 1 && getComputedStyle(el).overflow === "hidden" && !el.matches(".page,.shot,.screen,.browser,.doc,.cta")) out.push("clipped " + el.className);
    });
    // small text
    const walker = document.createTreeWalker(pg, NodeFilter.SHOW_TEXT);
    while (walker.nextNode()) { const t = walker.currentNode; if (!t.textContent.trim()) continue; const fs = parseFloat(getComputedStyle(t.parentElement).fontSize); if (fs < 12) out.push(`small ${fs.toFixed(1)}px: ${t.textContent.trim().slice(0,40)}`); }
  });
  // stacking checks within pages
  const g = s => { const e = document.querySelector(s); const r = e.getBoundingClientRect(); return `${s}: top ${(r.top % 1123).toFixed(0)} bottom ${(r.bottom % 1123).toFixed(0)}`; };
  out.push(...[".stage .phone",".three",".cols",".smart",".p2-head",".sales",".lines",".office",".benefits",".cta"].map(g));
  out.push("li count " + document.querySelectorAll("li").length);
  return out;
});
console.log(rep.join("\n"));
await p.pdf({ path: dir + "/MubinFlow-Broker-Capabilities-v2.pdf", format: "A4", printBackground: true, preferCSSPageSize: true });
for (const i of [0, 1]) await p.screenshot({ path: `${dir}/v2-p${i+1}.png`, clip: { x: 0, y: i * 1122.52, width: 793.7, height: 1122.52 }, fullPage: true });
await b.close();
