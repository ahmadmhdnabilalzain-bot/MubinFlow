// V2 verifier walk for the broker edition. Walks one seat and writes
// a markdown section. Read-only: it never changes product code.
// Usage (from apps/web):
//   node scripts/broker-v2-walk.mjs <seat> <outDir> <namesJson>
// Seats: gm | manager | employee | back-office | client
import { chromium } from "@playwright/test";
import { writeFileSync, readFileSync } from "node:fs";
import { join } from "node:path";

const BASE = "http://localhost:4483";
const SEAT = process.argv[2];
const OUT = process.argv[3];
const NAMES = JSON.parse(readFileSync(process.argv[4], "utf8"));

const SEATS = {
  gm: { word: "gm" },
  manager: { word: "manager" },
  employee: { word: "employee" },
  "back-office": { george: true },
  client: { word: "client:cli-053" },
};
const cfg = SEATS[SEAT];
if (!cfg) throw new Error(`unknown seat ${SEAT}`);

const MONEY_1 = /AED\s*[\d,]{3,}/;
const MONEY_2 = /\d{1,3}(,\d{3})+\.\d{2}/;
const REFUSAL = /could not open|does not exist/i;
const CLIENT_BAD = /commission|producer split|brokerage income|insurer statement/i;
const SKIP_TEXT = /sign|submit|delete|reset|remove|save|send|pay|confirm|approve|cancel|log ?out|hide|show amounts|hide or show|close|issue|bind|accept|decline|place|generate|upload|download|print|export/i;
const OPEN_TEXT = /open|view|see|details|more|manage|review|expand|history|timeline|tab|list|read|go to|next|statement/i;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// One page's checks (including its dead-click pass) get this long.
const PAGE_LIMIT_MS = 240000;
const progress = (msg) => process.stderr.write(`[${new Date().toISOString()}] ${msg}\n`);

function withLimit(ms, fn) {
  let timer;
  const cap = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(`page walk over ${ms} ms`)), ms);
  });
  return Promise.race([fn(), cap]).finally(() => clearTimeout(timer));
}

async function signIn(page) {
  await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
  if (cfg.george) {
    await page.evaluate(() => localStorage.removeItem("signedIn"));
    await page.reload({ waitUntil: "domcontentloaded" });
    const btn = page.locator("button", { hasText: /Sign in as George/i }).first();
    await btn.waitFor({ timeout: 15000 });
    await btn.click();
  } else {
    await page.evaluate((w) => localStorage.setItem("signedIn", w), cfg.word);
    await page.reload({ waitUntil: "domcontentloaded" });
  }
  await sleep(1500);
  await skipOpening(page);
}

// The first load can play an opening film; any page move ends it.
async function skipOpening(page) {
  const skip = page.locator("button", { hasText: /^\s*Skip/i }).first();
  if (await skip.isVisible().catch(() => false)) await skip.click().catch(() => {});
  await sleep(300);
}

function attachLogs(page, log) {
  page.on("console", (m) => {
    if (m.type() === "error") log.consoleErrors.push(m.text().slice(0, 300));
  });
  page.on("pageerror", (e) => log.pageErrors.push(String(e.message).slice(0, 300)));
}

async function gotoHash(page, hash) {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await sleep(700);
}

async function pageState(page) {
  return page.evaluate(() => {
    const h1 = document.querySelector("h1");
    const main = document.querySelector("main");
    return {
      hash: location.hash,
      h1: h1 ? h1.innerText.trim() : null,
      mainLen: main ? main.innerText.trim().length : -1,
      body: document.body.innerText,
      dialogs: document.querySelectorAll("[role=dialog]").length,
    };
  });
}

function blankReason(st) {
  if (st.h1 === null) return "no h1";
  if (REFUSAL.test(st.h1)) return `refusal heading: "${st.h1}"`;
  if (st.mainLen === 0) return "empty main area";
  if (st.mainLen === -1) return "no main element";
  return null;
}

async function hideToggle(page, label) {
  return page.locator(`button[aria-label="${label}"]`).first();
}

async function moneyCheck(page) {
  const btn = await hideToggle(page, "Hide amounts");
  if ((await btn.count()) === 0) {
    const st = await pageState(page);
    const shown = (st.body.match(new RegExp(MONEY_1.source, "g")) || [])
      .concat(st.body.match(new RegExp(MONEY_2.source, "g")) || []);
    return { skipped: "no Hide amounts button on this seat", moneyShown: shown.slice(0, 5), moneyCount: shown.length };
  }
  await btn.click();
  await sleep(700);
  const hidden = await pageState(page);
  const leaks = [];
  const m1 = hidden.body.match(MONEY_1);
  const m2 = hidden.body.match(MONEY_2);
  if (m1) leaks.push(`AED pattern: "${m1[0]}"`);
  if (m2) leaks.push(`decimal pattern: "${m2[0]}"`);
  const back = await hideToggle(page, "Show amounts");
  if ((await back.count()) > 0) await back.click();
  await sleep(400);
  return { leaks };
}

// The seat's own client name is shared by a second client record in the
// book (cli-070 is also "Faisal Barakat"), so it cannot count as a leak.
function clientLeaks(body) {
  const out = [];
  const words = body.match(CLIENT_BAD);
  if (words) out.push(`word "${words[0]}"`);
  for (const n of NAMES.otherClientNames) {
    if (n === NAMES.ownName) continue;
    if (body.includes(n)) out.push(`other client name "${n}"`);
  }
  return out;
}

// Visible, enabled candidates, each with its index in the full selector
// list, so the click lands on the same element that was read.
const CAND_SEL = 'a[href^="#/"], button, [role="link"], [role="button"]';
async function candidates(page) {
  return page.evaluate((sel) => {
    const seen = new Set();
    const out = [];
    [...document.querySelectorAll(sel)].forEach((el, idx) => {
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) return;
      if (el.disabled || el.getAttribute("aria-disabled") === "true") return;
      const text = (el.getAttribute("aria-label") || el.innerText || "")
        .replace(/\s+/g, " ").trim();
      const href = el.tagName === "A" ? el.getAttribute("href") : null;
      const key = `${el.tagName}|${text}|${href}`;
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ idx, text: text.slice(0, 80), href, tag: el.tagName });
    });
    return out;
  }, CAND_SEL);
}

function pick(cands) {
  return cands.filter((c) => {
    if (c.text === "" && !c.href) return false;
    if (SKIP_TEXT.test(c.text)) return false;
    if (c.href) return true;
    return OPEN_TEXT.test(c.text);
  }).slice(0, 15);
}

function elementFor(page, c) {
  return page.locator(CAND_SEL).nth(c.idx);
}

async function deadClicks(page, originalHash) {
  const dead = [];
  const baseline = await pageState(page);
  const list = pick(await candidates(page));
  for (const c of list) {
    const before = await pageState(page);
    const el = elementFor(page, c);
    let clicked = true;
    try {
      // A link a person could not press (covered, inert) fails fast here
      // and is recorded as a finding.
      await el.click({ timeout: 2500 });
    } catch (e) {
      clicked = false;
      dead.push({ c, why: `not clickable: ${String(e.message).split("\n")[0]}` });
    }
    if (clicked) {
      await sleep(600);
      const after = await pageState(page);
      const changed = after.hash !== before.hash ||
        after.dialogs > before.dialogs || after.body !== before.body;
      const bad = blankReason(after);
      if (!changed) dead.push({ c, why: "no change (same hash, no dialog, same content)" });
      else if (bad && after.hash !== before.hash) dead.push({ c, why: `lands on: ${bad} at ${after.hash}` });
    }
    await page.keyboard.press("Escape").catch(() => {});
    // Restore only when something changed: a reload resets in-page state
    // (tabs, open panels), so it is the slow path and runs only then.
    const now = await pageState(page);
    if (now.hash !== originalHash || now.body !== baseline.body) {
      await page.evaluate((h) => { location.hash = h; }, originalHash);
      await page.reload({ waitUntil: "domcontentloaded" });
      await sleep(500);
      await skipOpening(page);
    }
  }
  return { tried: list.length, dead };
}

async function collectLinks(page) {
  await gotoHash(page, "#/home");
  const links = new Set();
  const grab = async () => {
    const hs = await page.evaluate(() =>
      [...document.querySelectorAll('a[href^="#/"]')].map((a) => a.getAttribute("href")));
    hs.forEach((h) => links.add(h.split("?")[0]));
  };
  await grab();
  // The navigation may sit behind a menu button; open the obvious ones too.
  const menus = page.locator('button[aria-label*="enu" i], button[aria-label*="all pages" i], button[aria-label*="navigation" i]');
  const n = await menus.count();
  for (let i = 0; i < Math.min(n, 3); i++) {
    await menus.nth(i).click({ timeout: 2000 }).catch(() => {});
    await sleep(400);
    await grab();
    await page.keyboard.press("Escape").catch(() => {});
  }
  return [...links].sort();
}

async function main() {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  let page = await ctx.newPage();
  page.setDefaultTimeout(8000);
  page.setDefaultNavigationTimeout(15000);
  const pages = [];

  await signIn(page);
  const links = await collectLinks(page);
  const hashes = ["#/home", ...links.filter((h) => h !== "#/home")];

  for (const hash of hashes) {
    const log = { consoleErrors: [], pageErrors: [] };
    attachLogs(page, log);
    progress(`${SEAT} ${hash}`);
    const row = { hash, h1: null, blank: null, log, money: {}, dead: { tried: 0, dead: [] } };
    try {
      await withLimit(PAGE_LIMIT_MS, async () => {
        await gotoHash(page, hash);
        const st = await pageState(page);
        row.h1 = st.h1;
        row.blank = blankReason(st);
        if (cfg.word && cfg.word.startsWith("client:")) {
          row.clientLeaks = clientLeaks(st.body);
        }
        row.money = await moneyCheck(page);
        row.dead = await deadClicks(page, hash);
      });
    } catch (e) {
      row.walkError = String(e.message).split("\n")[0].slice(0, 200);
      // A stuck page is dropped and a fresh one signs in again.
      await page.close().catch(() => {});
      page = await ctx.newPage();
      attachLogs(page, { consoleErrors: [], pageErrors: [] });
      await signIn(page);
    }
    pages.push(row);
    page.removeAllListeners("console");
    page.removeAllListeners("pageerror");
  }

  // Phone pass: sideways scroll at 390 px (client and gm only).
  const phone = [];
  if (SEAT === "client" || SEAT === "gm") {
    const pctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const pp = await pctx.newPage();
    await signIn(pp);
    for (const hash of hashes) {
      await gotoHash(pp, hash);
      await sleep(400);
      const w = await pp.evaluate(() => ({
        sw: document.documentElement.scrollWidth,
        cw: document.documentElement.clientWidth,
      }));
      phone.push({ hash, sw: w.sw, cw: w.cw, over: w.sw > w.cw });
    }
    await pctx.close();
  }

  await browser.close();
  writeFileSync(join(OUT, `${SEAT}.json`), JSON.stringify({ seat: SEAT, hashes, pages, phone }, null, 1));
  console.log(`seat ${SEAT}: ${hashes.length} pages walked`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
