#!/usr/bin/env node
/**
 * Raw-text crawler for the broker edition. Opens the broker pages as
 * the principal broker (gm) and the client pages as the client
 * cli-053, follows every in-app link (at most two pages per route
 * shape), and flags text a person should never read: ISO dates, raw
 * ids, branch codes and snake_case.
 *
 *   E2E_PORT=4561 node scripts/raw-text-crawl.mjs [--json]
 *
 * Needs the broker preview server (`E2E_COMPANY=broker node
 * scripts/e2e-shard.mjs serve`). Prints one line per hit and the
 * counts per page; exit code 1 when anything is flagged.
 */
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const BASE = `http://localhost:${process.env.E2E_PORT ?? "4561"}`;
const RULES = [
  ["iso-date", /\b\d{4}-\d{2}-\d{2}\b/],
  ["raw-id",
    /(?<![A-Za-z]{3}-)\b(cli|emp|pol|inv|doc|clm|opp)-\d+(?!\d|-\d)/i],
  ["staff-code", /\b(AH|PR)-\d{2}\b/],
  ["short-date", /\b\d{1,2} (Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\b/],
  ["snake-case", /\b[a-z]+_[a-z]+/],
];
/** The broker edition's own routes (and Home), not the bank's pages. */
const ALLOWED = /^#\/($|home|broker|bkprem|crm|client|get-quote)/;
const SEATS = [
  { who: "gm", signedIn: "gm", start: ["#/", "#/broker/clients"] },
  { who: "client", signedIn: "client:cli-053",
    start: ["#/client", "#/client/cover", "#/client/claims",
    "#/client/payments", "#/client/documents", "#/client/messages",
    "#/client/profile"] },
];

/** Route shape: ids and numbers collapsed, to cap the crawl. */
const shape = (h) => h.replace(/[a-z]{2,4}-\d+/gi, ":id").replace(/\d+/g, "n");

async function crawl(browser, seat, limit) {
  const ctx = await browser.newContext(
    { viewport: { width: 1280, height: 900 } });
  await ctx.addInitScript((r) => localStorage.setItem("signedIn", r),
    seat.signedIn);
  const page = await ctx.newPage();
  const seen = new Map();
  const queue = [...seat.start];
  const hits = [];
  while (queue.length > 0 && seen.size < limit) {
    const href = queue.shift();
    const key = shape(href);
    const n = seen.get(key) ?? 0;
    if (n >= 2) continue;
    seen.set(key, n + 1);
    await page.goto(`${BASE}/?tenant=sahra${href}`);
    await page.waitForTimeout(350);
    const text = await page.evaluate(() => document.body.innerText);
    const links = await page.evaluate(() => [...document.querySelectorAll(
      'a[href^="#/"]')].map((a) => a.getAttribute("href")));
    for (const l of links) if (!seen.has(l) && !queue.includes(l)
      && ALLOWED.test(l)) queue.push(l);
    const done = new Set(hits.map((h) => `${shape(h.page)}|${h.text}`));
    for (const line of text.split("\n")) {
      for (const [rule, re] of RULES) {
        const m = line.match(re);
        const t = line.trim().slice(0, 90);
        if (m && !done.has(`${key}|${t}`)) {
          hits.push({ seat: seat.who, page: href, rule, text: t });
        }
      }
    }
  }
  await ctx.close();
  return { pages: [...seen.values()].reduce((a, b) => a + b, 0), hits };
}

const browser = await chromium.launch();
let total = 0;
const perPage = new Map();
for (const seat of SEATS) {
  const { pages, hits } = await crawl(browser, seat, 400);
  console.log(`${seat.who}: ${pages} pages, ${hits.length} hits`);
  for (const h of hits) {
    const k = `${h.seat} ${h.page}`;
    perPage.set(k, (perPage.get(k) ?? 0) + 1);
    if (!process.argv.includes("--json")) console.log(
      `  ${h.page} [${h.rule}] ${h.text}`);
    total += 1;
  }
}
console.log("\nhits per page:");
for (const [k, v] of perPage) console.log(`  ${v}\t${k}`);
await browser.close();
process.exit(total > 0 ? 1 : 0);
