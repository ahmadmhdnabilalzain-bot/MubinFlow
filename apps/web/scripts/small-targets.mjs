#!/usr/bin/env node
/**
 * Lists what is pressed under 44 px on the phone (390 wide) on the
 * broker pages: links, buttons and fields. Prints one line per hit.
 *
 *   E2E_PORT=4561 node scripts/small-targets.mjs [extra routes...]
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");
const BASE = `http://localhost:${process.env.E2E_PORT ?? "4561"}`;
const PAGES = [...process.argv.slice(2), "#/", "#/broker/clients",
  "#/broker/clients/cli-001", "#/broker/clients/cli-021",
  "#/broker-fleets", "#/broker-group-medical",
  "#/broker-group-medical/cli-001", "#/broker/premiums"];
const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
await ctx.addInitScript(() => localStorage.setItem("signedIn", "gm"));
const page = await ctx.newPage();
let total = 0;
for (const h of PAGES) {
  await page.goto(`${BASE}/?tenant=sahra${h}`);
  await page.waitForTimeout(400);
  const small = await page.evaluate(() => [...document.querySelectorAll(
    "a[href], button, input, select, textarea, [role=button]")]
    .filter((e) => !e.closest("[inert]") && e.type !== "hidden")
    .map((e) => ({ r: e.getBoundingClientRect(), e }))
    .filter(({ r }) => r.width > 0 && r.height > 0 && r.height < 43.5
      && getComputedStyle(r ? document.body : document.body).display
      !== "none")
    .map(({ r, e }) => `${e.tagName.toLowerCase()} ${Math.round(r.width)}x`
      + `${Math.round(r.height)} "${(e.getAttribute("aria-label")
      ?? e.textContent ?? e.getAttribute("placeholder") ?? "").trim()
      .slice(0, 40)}"`));
  console.log(`${h}: ${small.length}`);
  for (const s of small) console.log(`  ${s}`);
  total += small.length;
}
await browser.close();
process.exit(total > 0 ? 1 : 0);
