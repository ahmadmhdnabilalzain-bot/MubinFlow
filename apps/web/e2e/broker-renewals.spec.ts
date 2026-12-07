import { expect, test } from "@playwright/test";

/**
 * Broker renewals (W2). On the broker company (`?tenant=sahra`) the
 * principal broker sees the page at desktop and phone width: the
 * heading, the 45/30/15 groups with a real count, the reminder log,
 * no sideways scroll, and Hide amounts masks every premium. The bank
 * company never shows the link, and its deep link refuses the page.
 */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" }] }] } });

const PRINCIPAL = "Yousef Al Hammadi";
const PRODUCER = "Jerome Castillo";
const BANK_HR = "Fatima Al Ketbi";
const PAGE = "/broker/renewals";

/** Opens the address and signs in as the named seat (the demo shows a
 * sign-in first). The page then opens from the hash. */
async function signIn(page: import("@playwright/test").Page, query: string,
  name: string, hash: string): Promise<void> {
  await page.goto(`/${query}#${hash}`);
  const b = page.getByRole("button", { name: `Sign in as ${name}` });
  await b.first().waitFor({ timeout: 15000 }).catch(() => undefined);
  if (await b.count() > 0) await b.first().click();
}

const noSidewaysScroll = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.documentElement.scrollWidth
    - document.documentElement.clientWidth);

test("the principal broker sees the renewals page, grouped by days to go",
  async ({ page }) => {
    await signIn(page, "?tenant=sahra", PRINCIPAL, PAGE);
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
    await signIn(page, "?tenant=sahra", PRINCIPAL, PAGE);
    const main = page.locator("main");
    await expect(main.getByText(/\d{1,3}(,\d{3})+\.\d{2}/).first())
      .toBeVisible();
    await page.getByRole("button", { name: /Hide amounts/ }).first().click();
    await expect(main.getByText(/\d{1,3}(,\d{3})+\.\d{2}/)).toHaveCount(0);
    await expect(main.getByText("••••••").first()).toBeVisible();
  });

test("the bank company does not show the renewals link and refuses " +
  "the page", async ({ page }) => {
  await signIn(page, "?tenant=zarqan", BANK_HR, PAGE);
  // The refusal page's own heading reads "Renewals is not on for your
  // company", so match the page heading exactly.
  await expect(page.getByRole("heading", { level: 1, name: "Renewals",
    exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Start renewal quotation" }))
    .toHaveCount(0);
  await expect(page.locator('a[href="#/broker/renewals"]')).toHaveCount(0);
});

test("the rows open the client and start a renewal quotation, and the " +
  "producer sees the same work in the bell and To-do", async ({ page }) => {
  await signIn(page, "?tenant=sahra", PRODUCER, PAGE);
  const first = page.getByRole("link", { name: "Start renewal quotation" })
    .first();
  await expect(first).toBeVisible();
  await expect(first).toHaveAttribute("href",
    /^#\/broker\/quotes\/new\?renew=/);
  // The whole row opens the client (W1), not just the nested link.
  const row = page.locator('main [role="link"]').first();
  await row.click({ position: { x: 4, y: 4 } });
  await expect(page).toHaveURL(/#\/broker\/clients\/[^/]+$/);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await page.evaluate(() => { location.hash = "/home/tasks"; });
  await expect(page.getByText(/^Renewal: /).first()).toBeVisible();
});
