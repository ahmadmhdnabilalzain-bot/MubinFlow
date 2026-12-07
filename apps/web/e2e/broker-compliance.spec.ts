import { expect, test, type Page } from "@playwright/test";

/* Audit and consent (broker edition, W11), in the broker company
 * (?tenant=sahra). The principal broker and the sales manager see the
 * four tabs; a producer is refused; the bank never sees the page or its
 * link. Desktop and phone. Pages change through the hash so the demo
 * state is kept. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const PRINCIPAL = "Yousef Al Hammadi";
const MANAGER = "Noura Al Kaabi";
const PRODUCER = "Jerome Castillo";
const BANK_HR = "Fatima Al Ketbi";

const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);
const noSideways = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth + 1);

/** Opens the company's address and signs in as the named seat. */
async function signIn(page: Page, query: string, name: string,
  hash: string): Promise<void> {
  await page.goto(`/${query}#${hash}`);
  const b = page.getByRole("button", { name: `Sign in as ${name}` });
  await b.first().waitFor({ timeout: 15000 }).catch(() => undefined);
  if (await b.count() > 0) await b.first().click();
}

test("the principal sees the four tabs, with no sideways scroll",
  async ({ page }) => {
    await signIn(page, "?tenant=sahra", PRINCIPAL,
      "/broker/compliance/activity");
    await expect(h1(page)).toHaveText("Activity");
    for (const tab of ["Activity", "Consent", "Documents", "Sign-in"]) {
      await expect(page.getByRole("link", { name: tab, exact: true }))
        .toBeVisible();
    }
    await expect(page.getByText(/Demo: consent answers, documents/).first())
      .toBeVisible();
    expect(await noSideways(page)).toBe(true);
  });

test("a consent answer is recorded and shows in the activity log",
  async ({ page }) => {
    await signIn(page, "?tenant=sahra", MANAGER,
      "/broker/compliance/consent");
    await expect(h1(page)).toHaveText("Consent");
    await page.getByRole("button", { name: "Record answer" }).click();
    await expect(page.getByRole("status").filter({ hasText:
      /Recorded: marketing given/ })).toBeVisible();
    await go(page, "#/broker/compliance/activity");
    await expect(page.getByText(/marketing consent, taken by/).first())
      .toBeVisible();
    expect(await noSideways(page)).toBe(true);
  });

test("documents show a count, and the sign-in rule per seat",
  async ({ page }) => {
    await signIn(page, "?tenant=sahra", PRINCIPAL,
      "/broker/compliance/documents");
    await expect(h1(page)).toHaveText("Documents");
    await expect(page.getByText(/Counted against 2026-10-27/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /^Expired/ }).click();
    expect(await noSideways(page)).toBe(true);
    await go(page, "#/broker/compliance/signin");
    await expect(h1(page)).toHaveText("Sign-in");
    await expect(page.getByRole("listitem")
      .filter({ hasText: "Principal broker" })).toContainText("On");
    await expect(page.getByRole("listitem").filter({ hasText: "HR" }))
      .toContainText("Off");
  });

test("a producer is refused the page", async ({ page }) => {
  await signIn(page, "?tenant=sahra", PRODUCER,
    "/broker/compliance/activity");
  await expect(page.getByText(/This page is/).first()).toBeVisible();
  await expect(page.getByRole("heading", { level: 1, name: "Activity" }))
    .toHaveCount(0);
});

test("the bank never shows the broker page or its link",
  async ({ page }) => {
    await signIn(page, "?tenant=zarqan", BANK_HR, "/");
    await go(page, "#/broker/compliance");
    await expect(page.getByText(/not on for your company/i).first())
      .toBeVisible();
    await expect(page.getByRole("link", { name: "Audit and consent" }))
      .toHaveCount(0);
  });
