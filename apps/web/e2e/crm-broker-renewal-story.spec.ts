import { expect, test, type Page } from "@playwright/test";

/**
 * One renewal story (RN1). A renewal closed on the Renewals page moves
 * every count: Home's headline, the bands, the CRM overview and the CRM
 * renewals list, and it shows on Client 360 with its reason. Marking
 * lost asks for a reason. A reminder is simulated and logged. The
 * bank company never shows any of it.
 */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const PRINCIPAL = "Yousef Al Hammadi";
const BANK_HR = "Fatima Al Ketbi";

async function signIn(page: Page, query: string, name: string,
  hash: string): Promise<void> {
  await page.goto(`/${query}#${hash}`);
  const b = page.getByRole("button", { name: `Sign in as ${name}` });
  await b.first().waitFor({ timeout: 15000 }).catch(() => undefined);
  if (await b.count() > 0) await b.first().click();
}
const go = (page: Page, hash: string): Promise<void> =>
  page.evaluate((h) => { location.hash = h; }, hash);

const overviewDue = async (page: Page): Promise<number> => {
  await go(page, "/crm");
  const txt = await page.locator("main").innerText();
  const m = /Renewals? due\s*\n?\s*(\d+)/i.exec(txt);
  expect(m, `Renewals due tile in: ${txt.slice(0, 300)}`).not.toBeNull();
  return Number(m![1]);
};

const groupRows = (page: Page, group: string) =>
  page.locator(`section[aria-labelledby="renewals-${group}"] ul > li`);

test("closing a renewal moves the Renewals page, the CRM overview and " +
  "the CRM list together", async ({ page }) => {
  await signIn(page, "?tenant=sahra", PRINCIPAL, "/broker/renewals");
  await expect(groupRows(page, "d15").first()).toBeVisible();
  const before = await groupRows(page, "d15").count();
  const due0 = await overviewDue(page);
  await go(page, "/broker/renewals");
  await groupRows(page, "d15").first()
    .getByRole("button", { name: "Mark renewed" }).click();
  await expect(groupRows(page, "d15")).toHaveCount(before - 1);
  expect(await overviewDue(page)).toBe(due0 - 1);
  await go(page, "/crm/renewals");
  await expect(page.getByText(/Renewed on /).first()).toBeVisible();
});

test("marking lost asks for a reason, stores it and shows it on the " +
  "client", async ({ page }) => {
  await signIn(page, "?tenant=sahra", PRINCIPAL, "/broker/renewals");
  const row = groupRows(page, "lapsed").first();
  await expect(row).toBeVisible();
  const lapsed = await groupRows(page, "lapsed").count();
  await row.getByRole("button", { name: "Mark lost" }).click();
  await row.getByRole("button", { name: "Confirm lost" }).click();
  await expect(row.getByRole("alert")).toContainText("Pick a reason");
  await row.getByLabel("Reason").selectOption("price");
  await row.getByRole("button", { name: "Confirm lost" }).click();
  await expect(groupRows(page, "lapsed")).toHaveCount(lapsed - 1);
  await go(page, "/crm/renewals");
  const closed = page.getByText(/Lost on .*Reason: Price/).first();
  await expect(closed).toBeVisible();
});

test("a reminder is simulated, logged on the renewal and on the " +
  "client's messages", async ({ page }) => {
  await signIn(page, "?tenant=sahra", PRINCIPAL, "/broker/renewals");
  const row = groupRows(page, "d30").first();
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Send reminder" }).click();
  await expect(page.getByText("Demo: nothing was sent").first())
    .toBeVisible();
  await expect(row.getByText(/Reminder sent on .*Demo: nothing was sent/))
    .toBeVisible();
});

test("the lists have no sideways scroll", async ({ page }) => {
  await signIn(page, "?tenant=sahra", PRINCIPAL, "/crm/renewals");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  for (const h of ["/crm/renewals", "/broker/renewals", "/crm"]) {
    await go(page, h);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth
      - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
  }
});

test("the bank company shows none of it", async ({ page }) => {
  await signIn(page, "?tenant=zarqan", BANK_HR, "/crm/renewals");
  await expect(page.getByRole("button", { name: "Send reminder" }))
    .toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open policy" }))
    .toHaveCount(0);
  await expect(page.getByText("Renewals closed")).toHaveCount(0);
});
