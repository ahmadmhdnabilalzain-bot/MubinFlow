import { expect, test, type Page } from "@playwright/test";

/**
 * Broker book and scores (`#/broker-insights`), desktop and phone: the
 * principal broker and the sales manager see the figures; the other
 * seats and a bank company never do; no sideways scroll; Hide amounts
 * masks every money figure; a score opens its working.
 */
const BROKER = "/?tenant=sahra#/broker-insights";

async function openAs(page: Page, seat: string, url: string): Promise<void> {
  await page.addInitScript((w) => localStorage.setItem("signedIn", w),
    seat);
  await page.goto("about:blank");
  await page.goto(url);
}

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth -
    document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(1);
};

for (const seat of ["gm", "manager"]) {
  test(`${seat}: the book, a real figure, no sideways scroll`,
    async ({ page }) => {
      await openAs(page, seat, BROKER);
      await expect(page.getByRole("heading", { level: 1,
        name: "Book and scores" })).toBeVisible();
      const tile = page.getByRole("button", { name: /In-force premium/ })
        .first();
      await expect(tile).toBeVisible();
      await expect(tile).toContainText(/AED\s?[\d,]+/);
      await expect(page.getByTestId("bi-row").first()).toBeVisible();
      await noSideways(page);
    });
}

test("every view opens, and a score opens its working", async ({ page }) => {
  await openAs(page, "gm", BROKER);
  await expect(page.getByRole("heading", { level: 1,
    name: "Book and scores" })).toBeVisible();
  for (const name of ["Insurers", "Retention", "Cash flow", "Lead scores",
    "Renewal risk", "Cross-sell"]) {
    await page.getByRole("radio", { name }).click();
    await expect(page.getByRole("region", { name })).toBeVisible();
    await expect(page.getByTestId("bi-row").first()).toBeVisible();
    await noSideways(page);
  }
  await page.getByRole("radio", { name: "Lead scores" }).click();
  await page.getByRole("button", { name: "Why this figure" }).first()
    .click();
  await expect(page.getByRole("dialog")).toContainText("sample rule");
});

test("Hide amounts masks the money on the page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await openAs(page, "gm", BROKER);
  await expect(page.getByRole("heading", { level: 1,
    name: "Book and scores" })).toBeVisible();
  await expect(page.locator("main")).toContainText(/AED\s?[\d,]+/);
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.locator("main")).not.toContainText(/AED\s?[\d,]+/);
  await page.getByRole("radio", { name: "Cash flow" }).click();
  await expect(page.getByRole("region", { name: "Cash flow" }))
    .toBeVisible();
  await expect(page.locator("main")).not.toContainText(/AED\s?[\d,]+/);
});

for (const seat of ["employee", "it", "hr"]) {
  test(`${seat}: the page is refused`, async ({ page }) => {
    await openAs(page, seat, BROKER);
    await expect(page.locator("main")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1,
      name: "Book and scores" })).toHaveCount(0);
    await expect(page.getByText("In-force premium")).toHaveCount(0);
  });
}

test("a bank company has no such page and no link to it", async ({ page }) => {
  await openAs(page, "gm",
    "/?tenant=zarqan#/broker-insights");
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByRole("heading", { level: 1,
    name: "Book and scores", exact: true })).toHaveCount(0);
  await expect(page.getByText("In-force premium")).toHaveCount(0);
  await page.goto("/?tenant=zarqan#/home");
  await expect(page.getByRole("link", { name: "Book and scores" }))
    .toHaveCount(0);
});
