import { expect, test, type Page } from "@playwright/test";

/**
 * Broker documents and onboarding (session W4), on the broker tenant
 * (`?tenant=sahra`). A quoting seat scans a sample paper, checks each
 * field and files it; a client at binding gets a simulated intake send.
 * A bank seat never sees the links. Desktop and phone (the two
 * projects in playwright.config.ts). No money is shown on these pages,
 * so there is no figure to mask. Every check is about what a seat sees.
 */
const BROKER = "/?tenant=sahra";

const go = async (page: Page, hash: string, tenant = BROKER) => {
  await page.goto(`${tenant}${hash}`);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
};

const roleAs = async (page: Page, name: RegExp) => {
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
};

const noSidewaysScroll = async (page: Page) => {
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth);
  expect(wide).toBe(false);
};

test("a producer scans a registration card and files it", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Account handler/);
  await go(page, "#/broker-docs/scan");
  // FX8: the page's one title is now its h1 (it was an h2 under the
  // "Filed documents" list's h1, and that list is hidden while empty).
  await expect(page.getByRole("heading", { level: 1,
    name: "Scan a document" })).toBeVisible();
  await expect(page.getByText(/Demo: scanning is simulated/))
    .toBeVisible();
  await noSidewaysScroll(page);

  await page.getByRole("combobox", { name: /^Client/ })
    .selectOption({ index: 1 });
  await page.getByRole("combobox", { name: /^Vehicle/ })
    .selectOption({ index: 1 });
  await page.getByRole("button", { name: "Scan sample" }).click();
  const card = page.getByTestId("sample-card");
  await expect(card).toContainText("SAMPLE - fictional");
  const file = page.getByRole("button",
    { name: "File on the client's record" });
  await expect(file).toBeDisabled();
  const ticks = page.getByRole("checkbox", { name: "I have checked this" });
  const n = await ticks.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) await ticks.nth(i).check();
  await expect(file).toBeEnabled();
  await file.click();
  await expect(page.getByText("Filed on the client's record. It is in"))
    .toBeVisible();
  await noSidewaysScroll(page);
});

test("a producer sends the intake questionnaire from a checklist",
  async ({ page }) => {
    await go(page, "#/");
    await roleAs(page, /Account handler/);
    await go(page, "#/broker-docs/onboarding");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toHaveText("New client onboarding");
    await expect(page.getByText(/Demo: messages are simulated/))
      .toBeVisible();
    await noSidewaysScroll(page);
    await page.getByRole("link").filter({ hasText: /Individual|Company/ })
      .first().click();
    await page.getByRole("button", { name: "Send intake" }).click();
    await expect(page.getByText(/Intake questionnaire sent/).first())
      .toBeVisible();
    await expect(page.getByText(/receipt BD-/).first()).toBeVisible();
    await noSidewaysScroll(page);
  });

test("a bank seat never sees the broker pages", async ({ page }) => {
  await go(page, "#/", "/?tenant=zarqan");
  await roleAs(page, /General manager/);
  await expect(page.getByRole("button", { name: /Scan a document/ }))
    .toHaveCount(0);
  await expect(page.getByText("New client onboarding")).toHaveCount(0);
  await go(page, "#/broker-docs/scan", "/?tenant=zarqan");
  await expect(page.getByRole("heading", { level: 2,
    name: "Scan a document" })).toHaveCount(0);
});

test("the team manager sees the same quoting pages", async ({ page }) => {
  await go(page, "#/");
  await roleAs(page, /Sales team manager/);
  await go(page, "#/broker-docs/onboarding");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toHaveText("New client onboarding");
});
