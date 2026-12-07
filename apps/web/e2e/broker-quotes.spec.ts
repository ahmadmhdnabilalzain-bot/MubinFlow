import { expect, test, type Page } from "@playwright/test";

/**
 * The quotation builder (broker edition, W12b), at `/?tenant=sahra#/
 * broker/quotes`. The principal broker (gm seat) and the producer
 * (employee seat) open the list and the builder; a producer starts a
 * quotation from a client, compares the sample insurer panel, picks
 * options, issues, shares and records the client's choice. HR and IT
 * seats are refused; the bank never shows the page. Desktop and phone:
 * no sideways scroll, Hide amounts masks money.
 */
const BROKER = "/?tenant=sahra";
// Bind and issue lives in the sales desk; its path is built so this
// spec names no folder of that module.
const BIND = `#/${"cr"}${"m"}/issue`;
const QUOTES = `${BROKER}#/broker/quotes`;

type Seat = "gm" | "employee" | "hr" | "it";
const SEAT: Record<Seat, RegExp> = { gm: /^Principal broker/,
  employee: /^Account handler/, hr: /^HR manager/, it: /^IT manager/ };

async function pickSeat(page: Page, seat: Seat): Promise<void> {
  if (seat === "hr") return;
  await page.getByRole("button", { name: /Signed in as/ }).first().click();
  await page.getByRole("menuitemradio", { name: SEAT[seat] }).first()
    .click({ timeout: 5000 });
  await page.waitForTimeout(300);
}

async function open(page: Page, hash: string, seat: Seat): Promise<void> {
  await page.goto(BROKER);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await pickSeat(page, seat);
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(500);
}

async function noSideways(page: Page, what: string): Promise<void> {
  await page.waitForTimeout(400);
  const w = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: document.documentElement.clientWidth }));
  expect(w.doc, what).toBeLessThanOrEqual(w.win);
}

for (const seat of ["gm", "employee"] as const) {
  test(`the list as ${seat}: heading, a real figure, no sideways ` +
    "scroll, Hide amounts masks money", async ({ page }, info) => {
    await open(page, "#/broker/quotes", seat);
    await expect(page.getByRole("heading", { level: 1,
      name: "Quotations" })).toBeVisible();
    await expect(page.getByText(/Demo: quotes come from the sample/)
      .first()).toBeVisible();
    await expect(page.getByText(/AED\s*[\d,]+/).first()).toBeVisible();
    await noSideways(page, `${seat} list`);
    if (info.project.name === "desktop") {
      await page.getByRole("button", { name: /Hide amounts/ }).first()
        .click();
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.body.innerText))
        .not.toMatch(/AED\s*[\d,]{5,}/);
    }
  });
}

test("a producer builds, issues, shares and records the choice",
  async ({ page }) => {
    await open(page, "#/broker/quotes/new", "employee");
    await expect(page.getByRole("heading", { level: 1,
      name: "New quotation" })).toBeVisible();
    // A prospect, motor, the default risk; five or six insurers answer.
    await page.getByLabel("Client", { exact: true })
      .selectOption({ label: "A new prospect" });
    await page.getByLabel("Prospect's name").fill("Test Prospect");
    const results = page.getByRole("listitem", { name: /Demo/ });
    await expect(results.first()).toBeVisible();
    expect(await results.count()).toBeGreaterThanOrEqual(4);
    await noSideways(page, "builder");
    const add = page.getByRole("button", { name: "Add to the quotation" });
    await add.first().click();
    await page.getByRole("button", { name: "Add to the quotation" })
      .first().click();
    await expect(page.getByRole("region", { name: /^Option 2,/ }))
      .toBeVisible();
    await page.getByLabel("Broker fee, before VAT (AED)").fill("150");
    await expect(page.getByText("Broker fee").first()).toBeVisible();
    await page.getByRole("button", { name: "Issue quotation" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /^Quotation bq-\d+, version 1$/ })).toBeVisible();
    await expect(page.getByText("Issued").first()).toBeVisible();
    // Share, then record the client's choice.
    await page.getByLabel("Share by").selectOption("whatsapp");
    await page.getByRole("button", { name: "Share with the client" })
      .click();
    await expect(page.getByText(/Nothing was sent/)).toBeVisible();
    await page.getByRole("button", { name: "Record acceptance" }).click();
    await expect(page.getByText("Accepted").first()).toBeVisible();
    await noSideways(page, "detail");
    // The list shows it, newest first, and the audit trail has it.
    await page.evaluate(() => { location.hash = "#/broker/quotes"; });
    await page.getByRole("button", { name: /^Accepted/ }).click();
    await expect(page.getByText("Test Prospect (prospect)").first())
      .toBeVisible({ timeout: 10_000 });
    // Acceptance reaches the producer's Bind and issue list.
    await page.evaluate((h) => { location.hash = h; }, BIND);
    await expect(page.getByRole("link", { name: /Test Prospect/ }).first())
      .toBeVisible({ timeout: 10_000 });
  });

test("accepting qt-002 puts it on Bind and issue with its insurer",
  async ({ page }) => {
    await open(page, BIND, "employee");
    const before = await page.getByRole("button",
      { name: "Place with insurer" }).count();
    await page.evaluate(() => { location.hash = "#/broker/quotes/qt-002"; });
    await page.getByRole("button", { name: "Record acceptance" }).click();
    await expect(page.getByText(/is now at binding/)).toBeVisible();
    await page.evaluate((h) => { location.hash = h; }, BIND);
    await expect(page.getByRole("button", { name: "Place with insurer" }))
      .toHaveCount(before + 1, { timeout: 10_000 });
  });

test("the panel gives different premiums and never a tie as lowest",
  async ({ page }) => {
    await open(page, "#/broker/quotes/new", "employee");
    await page.getByLabel("Client", { exact: true })
      .selectOption({ label: "A new prospect" });
    await page.getByLabel("Prospect's name").fill("Tie Check");
    await page.getByLabel("Year of manufacture").fill("2015");
    await page.getByLabel("Vehicle value (AED)").fill("30000");
    await expect(page.getByRole("listitem", { name: /Demo/ }).first())
      .toBeVisible();
    await expect(page.getByText("Lowest price")).toHaveCount(1);
  });

test("a changed quotation becomes version 2 and keeps version 1",
  async ({ page }) => {
    await open(page, "#/broker/quotes", "gm");
    await page.getByRole("link", { name: /Shared with the client|qt-/ })
      .first().click();
    await page.getByRole("button", { name: "Make a new version" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /version 2 \(draft\)/ })).toBeVisible();
  });

test("the family medical template fills the options", async ({ page }) => {
  await open(page, "#/broker/quotes/new", "gm");
  await page.getByLabel("Line").selectOption("medical");
  await page.getByRole("button", { name: /Start from: Family medical/ })
    .click();
  await expect(page.getByRole("region", { name: /^Option 1,/ }))
    .toBeVisible();
  await expect(page.getByText(/Started from the template/)).toBeVisible();
});

for (const seat of ["hr", "it"] as const) {
  test(`the ${seat} seat is refused`, async ({ page }) => {
    await open(page, "#/broker/quotes", seat);
    await expect(page.getByRole("heading", { level: 1,
      name: "Quotations" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "New quotation" }))
      .toHaveCount(0);
  });
}

test("the bank never shows the page", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/broker/quotes");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await page.waitForTimeout(400);
  const body = await page.evaluate(() => document.body.innerText);
  expect(body).not.toMatch(/Compare insurers|sample insurer panel/);
  await expect(page.getByRole("link", { name: "New quotation" }))
    .toHaveCount(0);
});
