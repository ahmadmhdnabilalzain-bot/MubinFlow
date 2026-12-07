import { expect, test, type Page } from "@playwright/test";

/**
 * Fleets for the broker edition (W8, `#/broker-fleets`). Runs on the
 * desktop and the phone project. The broker company is `?tenant=sahra`;
 * the bank is the default company. Every figure is the broker's sample
 * data and is marked as a demo.
 */
const BROKER = "/?tenant=sahra";

/** Sign in as a seat. The app reads `signedIn` on load, so set it and
 * reload. The seat is the only thing that changes. */
async function signInAs(page: Page, seat: string): Promise<void> {
  await page.goto(`${BROKER}#/`);
  await page.evaluate((s) => localStorage.setItem("signedIn", s), seat);
  await page.reload();
}

const noSidewaysScroll = async (page: Page): Promise<void> => {
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth >
    document.documentElement.clientWidth);
  expect(wide).toBe(false);
};

test.describe("broker fleets", () => {
  test("the principal broker sees every fleet, with a real figure",
    async ({ page }) => {
      await signInAs(page, "gm");
      await page.goto(`${BROKER}#/broker-fleets`);
      await expect(page.getByRole("heading", { level: 1,
        name: "Fleets" })).toBeVisible();
      const fleets = page.locator('a[href^="#/broker/fleets/"]');
      await expect(fleets.first()).toBeVisible();
      expect(await fleets.count()).toBeGreaterThanOrEqual(2);
      await expect(page.getByText(/\d[\d,]*\.\d{2}/).first())
        .toBeVisible();
      await noSidewaysScroll(page);
    });

  test("one fleet shows its vehicles and starts a renewal in one step",
    async ({ page }) => {
      await signInAs(page, "gm");
      await page.goto(`${BROKER}#/broker-fleets`);
      await page.locator('a[href^="#/broker/fleets/"]').first().click();
      // The list rows say the same words: wait for the one fleet's page
      // so the text below is that page's single line, not 18 rows.
      await expect(page).toHaveURL(/#\/broker\/fleets\/[^/]+$/);
      await expect(page.getByRole("heading", { level: 1 }))
        .toBeVisible();
      await expect(page.getByText(/multi-car discount at renewal/))
        .toBeVisible();
      await page.getByRole("button", { name: "Start fleet renewal" })
        .click();
      await expect(page.getByText(/Renewal started on/)).toBeVisible();
      await expect(page.getByRole("button", { name: "Take back" }))
        .toBeVisible();
      await page.getByRole("button", { name: "Take back" }).click();
      await expect(page.getByRole("button", { name: "Start fleet " +
        "renewal" })).toBeVisible();
      await noSidewaysScroll(page);
    });

  test("Hide amounts masks the money on the fleet list", async ({ page }) => {
    await signInAs(page, "gm");
    await page.goto(`${BROKER}#/broker-fleets`);
    await expect(page.getByRole("heading", { level: 1, name: "Fleets" }))
      .toBeVisible();
    // The desktop bar shows the switch; a phone keeps it in the person
    // menu as a checkbox.
    const bar = page.getByRole("button", { name: "Hide amounts" });
    if (await bar.isVisible()) {
      await bar.click();
    } else {
      await page.getByRole("button", { name: /^Signed in as/ }).click();
      await page.getByRole("menuitemcheckbox", { name: /Hide amounts/ })
        .click();
    }
    await expect(page.getByText(/\d[\d,]*\.\d{2}/)).toHaveCount(0);
  });

  test("a producer sees the fleets; the bank never does", async ({ page }) => {
    await signInAs(page, "employee");
    await page.goto(`${BROKER}#/broker-fleets`);
    await expect(page.getByRole("heading", { level: 1, name: "Fleets" }))
      .toBeVisible();
    // The bank: no broker link and no fleet page in its navigation.
    await signInAs(page, "hr");
    // The bank has its own fleet page; the broker's words never show.
    await page.goto("/?tenant=zarqan#/broker-fleets");
    await expect(page.getByText(/grouped under one company or family/))
      .toHaveCount(0);
    await expect(page.locator('a[href^="#/broker-fleets"]')).toHaveCount(0);
  });

  test("IT never sees pay on a fleet", async ({ page }) => {
    await signInAs(page, "it");
    await page.goto(`${BROKER}#/broker-fleets`);
    await expect(page.getByRole("heading", { level: 1, name: "Fleets" }))
      .toHaveCount(0);
    await expect(page.getByText(/\d[\d,]*\.\d{2}/)).toHaveCount(0);
  });
});
