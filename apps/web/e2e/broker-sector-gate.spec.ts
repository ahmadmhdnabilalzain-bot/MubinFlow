import { expect, test, type Page } from "@playwright/test";

/**
 * The sector gate, proved on pages (broker edition, F0c).
 *
 * One reader decides whether a module is on for a company: a module the
 * company's config names follows the config, otherwise the module's
 * `sectors` key against the company's sector (tenant/modules.ts
 * `enabled`, and from it `areaOn`, `sectionOn`, `itemKindOn`). Menus,
 * search, Home, the bell and the route guard all ask it. This spec
 * checks the three outcomes that matter on real pages:
 *
 *  - a module marked `sectors: ["broker"]` (broker client messages) is
 *    invisible and refused for the bank, and shown for the broker;
 *  - a module the broker does not get (sales commission, `["bank"]`;
 *    the bank channel; the bank records page of pay history) is
 *    invisible and refused for the broker, and shown for the bank.
 *
 * "Invisible" is the search palette and the area's own panel; "refused"
 * is the page for the address: "<module> is not on for your company".
 * The company is named with `?tenant=`, whatever the build's default.
 */

const BANK = "?tenant=zarqan";
const BROKER = "?tenant=sahra";

async function open(page: Page, company: string, hash: string,
  seat = "hr"): Promise<void> {
  await page.goto(`/${company}`);
  await page.evaluate((s) => localStorage.setItem("signedIn", s), seat);
  await page.goto(`/${company}#${hash}`);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
}

const h1 = (page: Page) => page.getByRole("heading", { level: 1 }).first();

/** The palette's options for a query (it lists only reachable areas). */
async function searchHits(page: Page, query: string, name: RegExp)
  : Promise<number> {
  await page.keyboard.press("Control+k");
  await page.getByRole("combobox").fill(query);
  await page.waitForTimeout(150);
  const n = await page.getByRole("option", { name }).count();
  await page.keyboard.press("Escape");
  return n;
}

const noSideScroll = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <=
    document.documentElement.clientWidth + 1);

interface Gate {
  /** What the case is called. */
  name: string;
  /** The seat that may open the page where the module is on. */
  seat: string;
  /** The page of the module. */
  hash: string;
  /** The heading of the page where the module is on. */
  on: RegExp;
  /** The palette query and option that must exist only where it is on. */
  query: string;
  hit: RegExp;
  /** The company where the module is on, and the one where it is off. */
  onFor: string;
  offFor: string;
}

const GATES: readonly Gate[] = [
  { name: "broker-only module (client messages)", seat: "gm",
    hash: "/broker-comms/client", on: /Client messages/,
    query: "client messages", hit: /^Client messages/,
    onFor: BROKER, offFor: BANK },
  { name: "bank-only module (sales commission)", seat: "hr",
    hash: "/pay-run/commission", on: /Sales commission/,
    query: "sales commission", hit: /^Sales commission/,
    onFor: BANK, offFor: BROKER },
  { name: "bank-only module (bank channel)", seat: "hr",
    hash: "/bankchan", on: /Bank channel/,
    query: "bank channel", hit: /^Bank channel/,
    onFor: BANK, offFor: BROKER },
  { name: "bank-only page (bank records of pay history)", seat: "hr",
    hash: "/payhist/banks", on: /bank/i,
    query: "swift", hit: /SWIFT bank records/,
    onFor: BANK, offFor: BROKER },
];

for (const g of GATES) {
  test.describe(g.name, () => {
    test("is shown, found by search and opens where it is on",
      async ({ page }) => {
        await open(page, g.onFor, g.hash, g.seat);
        await expect(h1(page)).toContainText(g.on);
        await expect(h1(page)).not.toContainText(/not on for your company/);
        expect(await searchHits(page, g.query, g.hit)).toBeGreaterThan(0);
        expect(await noSideScroll(page)).toBe(true);
      });

    test("is refused by address and not found by search where it is off",
      async ({ page }) => {
        await open(page, g.offFor, g.hash, g.seat);
        await expect(h1(page)).toContainText(/is not on for your company/);
        expect(await searchHits(page, g.query, g.hit)).toBe(0);
        expect(await noSideScroll(page)).toBe(true);
      });
  });
}

test("Home and the bell of the broker carry no bank-only entry",
  async ({ page }) => {
    await open(page, BROKER, "/", "hr");
    const text = await page.evaluate(() => document.body.innerText);
    for (const word of ["Bank channel", "SWIFT bank records",
      "Sales commission"]) {
      expect(text).not.toContain(word);
    }
  });
