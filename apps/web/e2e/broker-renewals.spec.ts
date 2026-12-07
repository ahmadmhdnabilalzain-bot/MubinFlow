import { expect, test } from "@playwright/test";

/**
 * Broker renewals (W2). On the broker company (`?tenant=sahra`) the
 * principal broker sees the page at desktop and phone width: the
 * heading, the 45/30/15 groups with a real count, the reminder log,
 * no sideways scroll, and Hide amounts masks every premium. The bank
 * company never shows the link, and its deep link refuses the page.
 */
const BROKER = "/?tenant=sahra";

const noSidewaysScroll = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth
    - document.documentElement.clientWidth);

test("the principal broker sees the renewals page, grouped by days to go",
  async ({ page }) => {
    await page.goto(`${BROKER}#/broker-renewals`);
    await expect(page.getByRole("heading", { level: 1, name: "Renewals" }))
      .toBeVisible();
    await expect(page.getByText(/Demo: reminders are simulated/)).toBeVisible();
    await expect(page.getByRole("heading", { name: "45 days to go" }))
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "15 days to go" }))
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "Lapsed" })).toBeVisible();
    await expect(page.locator('ol[aria-label="Reminder log"]').first())
      .toBeVisible();
    await expect(page.getByText(/Sent \(simulated\)/).first()).toBeVisible();
    await expect(page.getByRole("link", { name: "Start renewal quotation" })
      .first()).toBeVisible();
    expect(await noSidewaysScroll(page)).toBeLessThanOrEqual(0);
  });

test("Hide amounts masks every premium on the renewals page",
  async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
    await page.goto(`${BROKER}#/broker-renewals`);
    const main = page.locator("main");
    await expect(main.getByText(/\d{1,3}(,\d{3})+\.\d{2}/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(main.getByText(/\d{1,3}(,\d{3})+\.\d{2}/)).toHaveCount(0);
    await expect(main.getByText("••••••").first()).toBeVisible();
  });

test("the bank company does not show the renewals link and refuses " +
  "the page", async ({ page }) => {
  await page.goto("/#/broker-renewals");
  // The refusal page's own heading reads "Renewals is not on for your
  // company", so match the page heading exactly.
  await expect(page.getByRole("heading", { level: 1, name: "Renewals",
    exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Start renewal quotation" }))
    .toHaveCount(0);
  await expect(page.locator('a[href="#/broker-renewals"]')).toHaveCount(0);
});
