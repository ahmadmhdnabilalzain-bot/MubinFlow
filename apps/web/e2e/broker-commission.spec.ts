import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Broker commission (W9a): the pages open for the principal broker and
 * the back office, read a real figure, never scroll sideways and mask
 * every amount under Hide amounts; the other seats and the bank get
 * nothing; a statement is resolved line by line and then signed off.
 */
const BROKER = "/?tenant=sahra";
const NAJMA = "statements/stm-najma-2026-10";

const signInAs = async (page: Page, who: RegExp): Promise<void> => {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await pastStart(page, who);
  await page.getByRole("button", { name: who }).first().click();
  await page.waitForLoadState("domcontentloaded");
};

const go = (page: Page, rest: string) =>
  page.evaluate((h) => { location.hash = h; },
    `#/broker-commissions/${rest}`);

const PAGES: [string, string][] = [
  ["overview", "Commission from insurers"],
  ["statements", "Insurer statements"],
  [NAJMA, "Najma Demo Insurance"],
  ["expected", "Expected commission"],
  ["splits", "Producer commission"],
  ["vat", "Brokerage income and VAT"],
];

test("the principal broker reads every page, with no sideways scroll",
  async ({ page }) => {
    await signInAs(page, /Sign in as\s*Yousef/);
    for (const [rest, title] of PAGES) {
      await go(page, rest);
      await expect(page.getByRole("heading", { level: 1, name: title })
        .first()).toBeVisible();
      const wide = await page.evaluate(() =>
        document.documentElement.scrollWidth > innerWidth + 1);
      expect([rest, wide]).toEqual([rest, false]);
    }
    await go(page, "overview");
    await expect(page.getByText("Commission received this month"))
      .toBeVisible();
    await expect(page.getByRole("main")).toContainText(/AED\s*12,315\.18/);
  });

/** Hide amounts: in the bar, or in the phone's account menu. */
async function hideAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" }).click();
  await page.keyboard.press("Escape");
}

test("Hide amounts masks every figure on every page", async ({ page },
  info) => {
  await signInAs(page, /Sign in as\s*Yousef/);
  await go(page, "overview");
  await hideAmounts(page, info.project.name === "phone");
  for (const [rest] of PAGES) {
    await go(page, rest);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    expect([rest, findMoney((await page.locator("main").textContent()) ??
      "")]).toEqual([rest, []]);
  }
});

test("the finance officer prepares a statement but cannot sign it off",
  async ({ page }) => {
  await signInAs(page, /Sign in as\s*George/);
  await go(page, NAJMA);
  await expect(page.getByRole("heading", { level: 1,
    name: "Najma Demo Insurance" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign off", exact: true }))
    .toHaveCount(0);
  await expect(page.getByText("Only the principal broker signs off a " +
    "statement.")).toBeVisible();
  await page.getByRole("button", { name:
    /Ask the insurer to pay|Dispute with the insurer/ }).first().click();
  await expect(page.getByText("1 line needs a step before sign-off."))
    .toBeVisible();
});

test("a statement is resolved line by line, then signed off", async ({
  page }) => {
  await signInAs(page, /Sign in as\s*Yousef/);
  await go(page, NAJMA);
  await expect(page.getByRole("heading", { level: 1,
    name: "Najma Demo Insurance" })).toBeVisible();
  const sign = page.getByRole("button", { name: "Sign off", exact: true });
  await expect(sign).toBeDisabled();
  for (let i = 0; i < 2; i += 1) {
    await page.getByRole("button", { name:
      /Ask the insurer to pay|Dispute with the insurer/ }).first().click();
  }
  await expect(sign).toBeEnabled();
  await sign.click();
  await expect(page.getByRole("button", { name: "Take back the sign-off" }))
    .toBeVisible();
  await expect(page.getByText("Signed off").first()).toBeVisible();
});

for (const who of [/Maryam/, /Anand/, /Jerome/, /Vikram/]) {
  test(`${String(who)} cannot open the pages`, async ({ page }) => {
    await signInAs(page, new RegExp(`Sign in as\\s*${who.source}`));
    for (const [rest, title] of PAGES.slice(0, 3)) {
      await go(page, rest);
      await expect(page.getByRole("heading", { level: 1 }).first())
        .toBeVisible();
      await expect(page.getByRole("heading", { level: 1, name: title }))
        .toHaveCount(0);
      expect(findMoney((await page.locator("main").textContent()) ?? ""))
        .toEqual([]);
    }
  });
}

test("the bank company has no broker page", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/broker-commissions/statements");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.getByRole("heading", { level: 1,
    name: "Insurer statements" })).toHaveCount(0);
  expect(findMoney((await page.locator("main").textContent()) ?? ""))
    .toEqual([]);
  await page.goto("/?tenant=zarqan#/pay");
  await expect(page.getByRole("link", { name:
    /Insurer statements|Commission from insurers/ })).toHaveCount(0);
});
