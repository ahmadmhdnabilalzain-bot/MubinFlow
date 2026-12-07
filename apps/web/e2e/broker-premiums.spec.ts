import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Broker premiums (W9b), in the broker company (?tenant=sahra): every
 * page opens as a seat that may see it, shows its heading and one real
 * figure, does not scroll sideways, masks money under Hide amounts, a
 * payment link can be made and paid (a receipt is raised), the IT seat
 * is outside, and the bank never sees the link or the page.
 */
const BROKER = "/?tenant=sahra";
const PAGES: readonly [string, RegExp][] = [
  ["#/bkprem/premiums", /^Premiums$/],
  ["#/bkprem/past-due", /^Overdue premiums$/],
  ["#/bkprem/cash", /^Cash flow by line of business$/],
];

async function toggleAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" }).click();
  await page.keyboard.press("Escape");
}

async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth -
    document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(1);
};

test("the premium pages open, show a figure and fit the screen",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    for (const [hash, head] of PAGES) {
      await page.goto(`${BROKER}${hash}`);
      await expect(page.getByRole("heading", { level: 1, name: head }))
        .toBeVisible();
      expect(findMoney(await page.locator("main").innerText()).length,
        hash).toBeGreaterThan(0);
      await noSideways(page);
    }
    expect(errors).toEqual([]);
  });

test("Hide amounts masks every figure on every premium page",
  async ({ page }, info) => {
    await page.goto(BROKER);
    await toggleAmounts(page, info.project.name === "phone");
    for (const [hash, head] of PAGES) {
      await page.goto(`${BROKER}${hash}`);
      await expect(page.getByRole("heading", { level: 1, name: head }))
        .toBeVisible();
      expect(findMoney(await page.locator("main").innerText()), hash)
        .toEqual([]);
    }
  });

test("a payment link is made and paid, and a receipt is raised",
  async ({ page }) => {
    await page.goto(`${BROKER}#/bkprem/past-due`);
    await page.locator("main a[href*='#/bkprem/invoice/']").first().click();
    await expect(page.getByText("Demo: payment links").first())
      .toBeVisible();
    await expect(page.getByText(/card, wallet or instalments/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Make a payment link" }).click();
    await expect(page.getByText(/pay\.demo\.example/)).toBeVisible();
    await page.getByRole("button", { name: /Record payment on the link: Card/ })
      .click();
    await expect(page.getByText(/RC-L-0001/).first()).toBeVisible();
    await noSideways(page);
  });

test("the IT seat is outside the premium pages", async ({ page }) => {
  await page.goto(BROKER);
  await pickRole(page, /^IT/);
  await page.goto(`${BROKER}#/bkprem/premiums`);
  await expect(page.getByRole("heading", { level: 1,
    name: /^Premiums$/ })).toHaveCount(0);
});

test("the bank never sees a premium page", async ({ page }) => {
  for (const [hash, head] of PAGES) {
    await page.goto(`/?tenant=zarqan${hash}`);
    await expect(page.getByRole("heading", { level: 1, name: head }))
      .toHaveCount(0);
  }
  await page.goto("/?tenant=zarqan");
  await expect(page.locator("a[href*='#/bkprem']")).toHaveCount(0);
});
