import { expect, test, type Page } from "@playwright/test";

/**
 * The broker's pipeline and bind-and-issue (W3), on the broker company
 * (`?tenant=sahra`): the six broker stages on the CRM pipeline, an
 * accepted quotation placed with an insurer, the policy number issued,
 * the premium recorded and the sample certificate and invoice offered.
 * Also: no sideways scroll, Hide amounts masks money, and the bank (the
 * default company) never shows the page or the broker's stages.
 */
const go = async (page: Page, hash: string): Promise<void> => {
  await page.evaluate((h) => { location.hash = h; }, hash);
};
const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name });
const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth -
    document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(1);
};

test("the broker pipeline has the six broker stages", async ({ page }) => {
  await page.goto("/?tenant=sahra");
  await go(page, "#/crm/pipeline");
  await expect(h1(page, /pipeline/i)).toBeVisible();
  for (const stage of ["Lead intake", "Risk assessment",
    "Insurer submission", "Quote comparison", "Binding", "Issued"]) {
    await expect(page.getByRole("region", { name: new RegExp(
      `^${stage}, \\d+$`) })).toBeVisible();
  }
  await noSideways(page);
});

test("bind and issue: place, issue, record premium, documents",
  async ({ page }) => {
    await page.goto("/?tenant=sahra");
    await go(page, "#/crm/issue");
    await expect(h1(page, "Bind and issue")).toBeVisible();
    await expect(page.getByText(/no insurer system is called/i))
      .toBeVisible();
    await noSideways(page);
    const place = page.getByRole("button", { name: "Place with insurer" });
    await expect(place.first()).toBeVisible();
    await place.first().click();
    await expect(page.getByText(/Sent to the insurer, waiting/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /cover note/ }).first().click();
    await page.getByRole("button", { name: "Issue policy number" })
      .first().click();
    await expect(page.getByText(/Policy PN-[A-Z]{3}-\d{4}-0001/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /Record premium paid/ })
      .first().click();
    await expect(page.getByText("Premium paid", { exact: true }).last())
      .toBeVisible();
    await expect(page.getByRole("button", { name: /Certificate \(sample\)/ })
      .first()).toBeVisible();
    await expect(page.getByRole("button", { name: /Invoice \(sample\)/ })
      .first()).toBeVisible();
    await noSideways(page);
  });

test("Hide amounts masks the money on the page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await page.goto("/?tenant=sahra");
  await go(page, "#/crm/issue");
  await expect(h1(page, "Bind and issue")).toBeVisible();
  await expect(page.locator("main")).toContainText(/AED\s?[\d,]+\.\d{2}/);
  await page.getByRole("button", { name: "Hide amounts" }).first().click();
  await expect(page.locator("main"))
    .not.toContainText(/AED\s?\d[\d,]*\.\d{2}/);
});

test("the bank never shows the page or the broker stages",
  async ({ page }) => {
    await page.goto("/");
    await go(page, "#/crm/pipeline");
    await expect(h1(page, /pipeline/i)).toBeVisible();
    await expect(page.locator("main")).not.toContainText("Insurer submission");
    await expect(page.locator("main")).not.toContainText("Quote comparison");
    await go(page, "#/crm/issue");
    await expect(page.locator("main"))
      .not.toContainText(/Place with insurer/);
    await expect(page.locator("a[href='#/crm/issue']")).toHaveCount(0);
  });
