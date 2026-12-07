import { chromium } from "@playwright/test";
const b = await chromium.launch();
for (const [n, w, h] of [["d", 1440, 900], ["m", 390, 844]]) {
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on("pageerror", (e) => errs.push(String(e)));
  await p.goto("http://localhost:4475/"); await p.waitForTimeout(1500);
  await p.screenshot({ path: `/tmp/claude-0/-home-user/55600167-2f81-585b-8597-bc047d967ec5/scratchpad/start-${n}.png`, fullPage: true });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  console.log(n, "overflow", sw, "errors", errs.length, (await p.locator("h1").first().textContent()));
  for (const door of ["customer", "company", "brokerage"]) {
    const btn = p.getByRole("button", { name: new RegExp(door, "i") }).first();
    if (await btn.count()) { await btn.click(); await p.waitForTimeout(600);
      await p.screenshot({ path: `/tmp/claude-0/-home-user/55600167-2f81-585b-8597-bc047d967ec5/scratchpad/start-${n}-${door}.png`, fullPage: true });
      const back = p.getByRole("button", { name: /back/i }).first(); if (await back.count()) { await back.click(); await p.waitForTimeout(300); } }
  }
  await p.close();
}
await b.close();
