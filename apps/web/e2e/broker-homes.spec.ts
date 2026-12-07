import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The broker Homes (J1): each seat of Sahra Demo Insurance Brokers opens
 * its own Home at desktop and phone width. The Home leads with one
 * sentence, shows a real figure in every group, opens a real page from
 * every tile, never scrolls sideways and masks money under Hide
 * amounts. The bank's Home is the bank's own.
 */
const BROKER = "/?tenant=sahra";

interface Seat {
  id: string;
  who: RegExp;
  name: string;
  /** What the first sentence reads. */
  lead: RegExp;
  /** The titles of the groups the Home shows. */
  groups: readonly string[];
}

const SEATS: readonly Seat[] = [
  { id: "gm", who: /Sign in as\s*Yousef/, name: "Principal broker",
    lead: /renewals? due in 15 days/,
    groups: ["Book of business", "Renewals due", "Needs your attention"] },
  { id: "manager", who: /Sign in as\s*Vikram/, name: "Sales team manager",
    lead: /quotations? waits? for clients/,
    groups: ["Team pipeline by stage", "Quotations and renewals"] },
  { id: "handler", who: /Sign in as\s*Jerome/, name: "Account handler",
    lead: /for your clients/, groups: ["My work", "Messages"] },
  { id: "finance", who: /Sign in as\s*George/, name: "Finance officer",
    lead: /overdue.*to reconcile/,
    groups: ["Premiums to collect", "Reconcile and invoice"] },
  { id: "accountant", who: /Sign in as\s*Khalfan/, name: "Accountant",
    lead: /overdue.*to reconcile/,
    groups: ["Premiums to collect", "Reconcile and invoice"] },
];

async function signIn(page: Page, who: RegExp): Promise<void> {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await pastStart(page, who);
  await page.getByRole("button", { name: who }).first().click();
  await page.waitForLoadState("domcontentloaded");
  await page.evaluate(() => { location.hash = "#/home"; });
  await expect(page.getByTestId("broker-home")).toBeVisible();
  // The entrance motion settles before anything is measured.
  await page.waitForTimeout(600);
}

const noSideways = (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollWidth <=
    document.documentElement.clientWidth + 1);

for (const seat of SEATS) {
  test(`${seat.name}: Home leads with one sentence and real figures`,
    async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
      await signIn(page, seat.who);
      await expect(page.getByTestId("broker-home").getByRole("heading",
        { level: 1 })).toContainText(seat.lead);
      for (const g of seat.groups) {
        const group = page.getByRole("region", { name: g });
        await expect(group, g).toBeVisible();
        // A real figure: a count or an amount, never a placeholder.
        expect(await group.innerText(), g).toMatch(/\d/);
      }
      expect(await noSideways(page), `${seat.name} width`).toBe(true);
      expect(await page.locator("body").innerText())
        .not.toMatch(/Zarqan/);
      expect(errors).toEqual([]);
    });

  test(`${seat.name}: every tile opens its page`, async ({ page }) => {
    await signIn(page, seat.who);
    const hrefs = await page.getByTestId("broker-home")
      .locator("a[data-link]").evaluateAll((els) =>
        els.map((e) => e.getAttribute("href") ?? ""));
    expect(hrefs.length, "tiles").toBeGreaterThan(2);
    for (const href of new Set(hrefs)) {
      await page.evaluate((h) => { location.hash = h; }, href);
      await expect(page.getByRole("heading", { level: 1 }).first())
        .toBeVisible();
      const main = (await page.locator("main").first().innerText()).trim();
      expect([href, /isn.t open to you|not on for your company/i
        .test(main)]).toEqual([href, false]);
      expect([href, await noSideways(page)]).toEqual([href, true]);
    }
  });
}

for (const seat of SEATS) {
  test(`${seat.name}: Hide amounts masks every money figure`, async ({
    page }, info) => {
    await signIn(page, seat.who);
    if (info.project.name === "phone") {
      await page.getByRole("button", { name: /Signed in as/ }).click();
      await page.getByRole("menuitemcheckbox", { name: "Hide amounts" })
        .click();
      await page.keyboard.press("Escape");
    } else {
      await page.getByRole("button", { name: /Hide amounts/ }).first()
        .click();
    }
    const text = (await page.getByTestId("broker-home").textContent()) ??
      "";
    expect(findMoney(text)).toEqual([]);
  });
}

/** Every page the Insurance word lists opens for the seat that sees
 * it: no refusal, no "not on for your company", no sideways scroll. */
for (const seat of SEATS) {
  test(`${seat.name}: every Insurance page opens, none refuses`,
    async ({ page }) => {
      await signIn(page, seat.who);
      await page.evaluate(() => { location.hash = "#/s/broker"; });
      await expect(page.getByRole("heading", { level: 1 }).first())
        .toBeVisible();
      const hrefs = await page.locator("main a[href^='#/']").evaluateAll(
        (els) => els.map((e) => e.getAttribute("href") ?? ""));
      const pages = [...new Set(hrefs)];
      expect(pages.length, "pages listed").toBeGreaterThan(5);
      for (const href of pages) {
        await page.evaluate((h) => { location.hash = h; }, href);
        await expect(page.getByRole("heading", { level: 1 }).first())
          .toBeVisible();
        const main = (await page.locator("main").first().innerText()).trim();
        expect([href, /This page is for|not on for your company/i
          .test(main)]).toEqual([href, false]);
        expect([href, await noSideways(page)]).toEqual([href, true]);
      }
    });
}

test("#/broker lands on the clients list, never a refusal", async ({
  page }) => {
  await signIn(page, SEATS[0]!.who);
  await page.evaluate(() => { location.hash = "#/broker"; });
  await expect(page).toHaveURL(/#\/broker\/clients/);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
});

test("a seat refused insights gets a page with a heading", async ({
  page }) => {
  await signIn(page, SEATS[2]!.who);
  await page.evaluate(() => { location.hash = "#/broker/insights"; });
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toHaveText("This page is for the principal broker and the sales " +
      "team manager");
});

test("the bank's Home is not a broker Home", async ({ page }) => {
  await page.goto("/?tenant=zarqan");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.getByTestId("broker-home")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Insurance" }))
    .toHaveCount(0);
});

test("seat names: the broker's, and the bank's unchanged", async ({
  page }) => {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await pastStart(page, /Sign in as/);
  const cards = page.getByRole("button", { name: /Sign in as/ });
  await expect(cards.filter({ hasText: "Principal broker" }).first())
    .toBeVisible();
  await expect(cards.filter({ hasText: "General manager" })).toHaveCount(0);
  await page.goto("/?tenant=zarqan");
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await expect(page.getByRole("button", { name: /Sign in as/ })
    .filter({ hasText: "General manager" }).first()).toBeVisible();
});
