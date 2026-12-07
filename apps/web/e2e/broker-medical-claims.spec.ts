import { expect, test, type Page } from "@playwright/test";

/**
 * Medical claims (broker edition, W6), desktop and phone. The broker
 * company (`?tenant=sahra`) shows the list and a claim to the principal
 * broker, the sales manager and the producer. The IT seat and the bank
 * company (`zarqan`) never see the page or its link. Each page shows its
 * heading, a real figure, no sideways scroll; Hide amounts masks money.
 */
const BROKER = "sahra";
const BANK = "zarqan";
const LIST = "#/broker-medical-claims";
const AMOUNT = /AED\s*\d/;
const OUTSIDE = /This page is (outside your view|for )/;
const NOT_ON = /is not on for your company|This page is/;

/** Opens the company's page as the given seat (the role key). */
async function open(page: Page, tenant: string, role: string,
  hash: string): Promise<void> {
  await page.goto(`/?tenant=${tenant}`);
  await page.evaluate((r) => localStorage.setItem("signedIn", r), role);
  await page.goto(`/?tenant=${tenant}${hash}`);
}

async function noSideways(page: Page): Promise<void> {
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth);
  expect(wide).toBe(false);
}

test("the principal broker sees the list, a figure, no sideways scroll",
  async ({ page }) => {
    await open(page, BROKER, "gm", LIST);
    await expect(page.getByRole("heading", { name: "Medical claims" }))
      .toBeVisible();
    await expect(page.locator("main")).toContainText(AMOUNT);
    await expect(page.locator("main")).not.toContainText(OUTSIDE);
    await noSideways(page);
  });

test("a producer opens a claim: status, history and follow-ups",
  async ({ page }) => {
    await open(page, BROKER, "employee", LIST);
    const first = page.locator('a[href^="#/broker-medical-claims/"]')
      .first();
    await first.click();
    await expect(page.getByRole("heading", { name: /CLM-2026-/ }))
      .toBeVisible();
    const main = page.locator("main");
    await expect(main).toContainText("Status for the client");
    await expect(main).toContainText("Status history");
    await expect(main).toContainText("Follow-up log");
    await expect(main).toContainText(AMOUNT);
    await noSideways(page);
  });

test("Hide amounts masks the money on the list", async ({ page },
  info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await open(page, BROKER, "gm", LIST);
  await expect(page.locator("main")).toContainText(AMOUNT);
  await page.getByRole("button", { name: "Hide amounts" }).first().click();
  await expect(page.locator("main")).not.toContainText(AMOUNT);
});

test("the IT seat never sees the page or its link", async ({ page }) => {
  await open(page, BROKER, "it", LIST);
  await expect(page.locator("main")).toContainText(OUTSIDE);
  await expect(page.getByRole("link", { name: "Medical claims" }))
    .toHaveCount(0);
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await expect(page.getByRole("menuitemradio").first()).toBeVisible();
});

test("a bank company seat is refused and sees no link", async ({ page }) => {
  await open(page, BANK, "gm", LIST);
  // The bank has the module off: the shared "not on for your company"
  // notice (or the outside page), and no broker word, amount or link.
  const main = page.locator("main");
  await expect(main).toContainText(NOT_ON);
  await expect(main).not.toContainText(/broker/i);
  await expect(main).not.toContainText(AMOUNT);
  await expect(page.getByRole("link", { name: "Medical claims" }))
    .toHaveCount(0);
});
