import { expect, test, type Page } from "@playwright/test";

/**
 * The broker demo company (broker edition, F0a): `/?tenant=sahra` is
 * Sahra Demo Insurance Brokers. Home opens for HR, the principal broker
 * (gm seat) and an employee, at desktop and phone width (the two
 * projects of playwright.config.ts), shows the company's own name and
 * people, never the bank's, and does not scroll sideways. The bank
 * stays the default company.
 */
const COMPANY = "Sahra Demo Insurance Brokers";
const BROKER = "/?tenant=sahra";

type Seat = "hr" | "gm" | "employee";
const SEAT_NAME: Record<Seat, RegExp> = { hr: /^HR manager/,
  gm: /^Principal broker/, employee: /^Account handler/ };
const SEATS: readonly Seat[] = ["hr", "gm", "employee"];

async function pickSeat(page: Page, seat: Seat): Promise<void> {
  if (seat === "hr") return;
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name: SEAT_NAME[seat] }).first()
    .click({ timeout: 5000 });
  await page.waitForTimeout(300);
}

/** The page's text, as the reader sees it. */
const text = (page: Page): Promise<string> =>
  page.evaluate(() => document.body.innerText);

async function widths(page: Page): Promise<{ doc: number; win: number }> {
  return page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: document.documentElement.clientWidth,
  }));
}

for (const seat of SEATS) {
  test(`broker Home as ${seat}: its own name, no bank, no sideways ` +
    "scroll", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message.slice(0, 160)));
    await page.goto(BROKER);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await pickSeat(page, seat);
    await page.evaluate(() => { location.hash = "#/home"; });
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    // The page settles (entrance motion) before it is measured.
    await page.waitForTimeout(600);
    const body = await text(page);
    expect(body, `${seat} Home names the company`).toContain(COMPANY);
    expect(body, `${seat} Home never names the bank`)
      .not.toMatch(/Zarqan/);
    expect(await page.title()).toContain(" · ");
    const w = await widths(page);
    expect(w.doc, `${seat} Home width`).toBeLessThanOrEqual(w.win);
    expect(errors).toEqual([]);
  });
}

test("broker people list: the broker's own staff and departments",
  async ({ page }) => {
    await page.goto(`${BROKER}#/people`);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await page.waitForTimeout(600);
    const body = await text(page);
    expect(body).toContain("Yousef Al Hammadi");
    expect(body).toMatch(/Motor sales/);
    expect(body).toMatch(/Medical accounts/);
    expect(body).not.toMatch(/Zarqan|Khalid Al Nuaimi|Retail and branches/);
    const w = await widths(page);
    expect(w.doc).toBeLessThanOrEqual(w.win);
  });

test("the bank stays the default company", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await page.waitForTimeout(400);
  const body = await text(page);
  expect(body).toContain("Zarqan Demo Bank");
  expect(body).not.toContain("Sahra");
});
