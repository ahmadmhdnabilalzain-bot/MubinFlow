import { expect, test, type Page } from "@playwright/test";

/**
 * FX8: the staff pages' layout. The five record pages sit inside the
 * page frame (a gutter at both widths), the medical claim reads like the
 * claims desk's page with a real handler, the producer performance chart
 * has bars on a phone, and the Online quotes page is not empty.
 */
const BROKER = "sahra";

async function open(page: Page, hash: string): Promise<void> {
  await page.goto(`/?tenant=${BROKER}`);
  await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
  await page.goto(`/?tenant=${BROKER}${hash}`);
}

const PAGES = ["#/broker/comms/templates", "#/broker/comms/client/cli-001",
  "#/broker-medical-claims/clm-027", "#/bkprem/premiums"];

for (const hash of PAGES) {
  test(`the title has a gutter: ${hash}`, async ({ page }) => {
    await open(page, hash);
    const h1 = page.locator("main h1").first();
    await expect(h1).toBeVisible();
    const left = await h1.evaluate((e) => e.getBoundingClientRect().left);
    const main = await page.locator("main").evaluate((e) =>
      e.getBoundingClientRect().left);
    expect(left - main).toBeGreaterThanOrEqual(15);
  });
}

test("the medical claim names its handler, not a slot", async ({ page }) => {
  await open(page, "#/broker-medical-claims/clm-027");
  const main = page.locator("main");
  await expect(main).toContainText("What happens next");
  await expect(main).not.toContainText(/Account handler 0\d/);
});

test("producer performance has bars and people's names", async ({ page }) => {
  await open(page, "#/broker/performance");
  const bars = page.locator("rect[data-mark]");
  await expect(bars).toHaveCount(5);
  // The bars grow in once; wait for the entrance to end, then measure.
  await expect.poll(() => bars.evaluateAll((els) => Math.min(...els.map(
    (e) => e.getBoundingClientRect().height)))).toBeGreaterThan(20);
  await expect(page.locator("main")).toContainText(
    "Dark bars: month target reached.");
  await expect(page.locator("svg text").filter({ hasText: /^PR-0/ }))
    .toHaveCount(0);
});

test("online quotes lists unfinished quotes", async ({ page }) => {
  await open(page, "#/broker/online-quotes");
  await expect(page.locator("main")).not.toContainText(
    "No unfinished quotes.");
  await expect(page.locator("main")).toContainText("Demo");
});
