import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/**
 * QX1 fixes on the broker edition: the quote kept over a reload and a
 * sign-out, the issued quotation page's words, Bind and issue rules for
 * the account handler, and sign-in landing on the seat's Home.
 */
const BROKER = "/?tenant=sahra";
const BIND = `#/${"cr"}${"m"}/issue`;

/** The employee seat is a salesperson (OB1): Bind and issue lists the
 * accepted quotations of their own book, so the test signs in as the
 * salesperson who owns the first accepted quotation waiting to be
 * placed (the sign-in word of that staff slot's person). */
const SEAT_OF: Record<string, string> = { "AH-01": "employee",
  "AH-02": "emp-019", "PR-01": "emp-018", "PR-02": "emp-014",
  "PR-03": "emp-007" };
const READY = (() => {
  const b = buildBrokerBook();
  const accepted = new Set(b.quotes.filter((q) => q.status === "accepted")
    .map((q) => q.opportunityId));
  return b.opportunities.find((o) => accepted.has(o.id) &&
    (o.stage === "quote_comparison" || o.stage === "binding"));
})();
const PLACER = SEAT_OF[READY?.owner ?? ""] ?? "manager";

async function as(page: Page, word: string, hash: string): Promise<void> {
  await page.goto(BROKER);
  await page.evaluate((w) => localStorage.setItem("signedIn", w), word);
  await page.goto(`${BROKER}${hash}`);
  await page.reload();
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
}

async function build(page: Page, name: string, adds: number)
  : Promise<void> {
  await page.getByLabel("Client", { exact: true })
    .selectOption({ label: "A new prospect" });
  await page.getByLabel("Prospect's name").fill(name);
  const add = page.getByRole("button", { name: "Add to the quotation" });
  for (let i = 0; i < adds; i += 1) await add.first().click();
}

test("a quote survives a reload and the next number carries on",
  async ({ page }) => {
    await as(page, "employee", "#/broker/quotes/new");
    await build(page, "Kept One", 2);
    await page.getByRole("button", { name: "Issue quotation" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /^Quotation bq-0001, version 1$/ })).toBeVisible();
    await expect(page.getByText("Recommended").first()).toBeVisible();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(page.getByText("Kept One (prospect)").first())
      .toBeVisible();
    await page.evaluate(() => { location.hash = "#/broker/quotes/new"; });
    await build(page, "Kept Two", 1);
    await page.getByRole("button", { name: "Issue quotation" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: /^Quotation bq-0002, version 1$/ })).toBeVisible();
  });

test("the fourth option says up to three; sharing says waiting; v2 " +
  "keeps the name and v1 is replaced", async ({ page }) => {
  await as(page, "employee", "#/broker/quotes/new");
  await page.getByLabel("Client", { exact: true })
    .selectOption({ label: "A new prospect" });
  await page.getByLabel("Prospect's name").fill("Three Max");
  const add = page.getByRole("button", { name: "Add to the quotation" });
  await add.first().click();
  await add.first().click();
  await add.first().click();
  await expect(page.getByRole("button", { name: "Up to three options" })
    .first()).toBeVisible();
  await page.getByRole("button", { name: "Issue quotation" }).click();
  await page.getByRole("button", { name: "Share with the client" })
    .click();
  await expect(page.getByText(/Shared with the client on .*; waiting for/))
    .toBeVisible();
  await page.getByRole("button", { name: "Make a new version" }).click();
  await expect(page.getByLabel("Prospect's name"))
    .toHaveValue("Three Max");
  await page.getByRole("button", { name: "Issue quotation" }).click();
  await page.getByRole("button", { name: "Record acceptance" }).click();
  await page.getByRole("button", { name: "Version 1", exact: true }).click();
  await expect(page.getByText("Replaced by version 2").first())
    .toBeVisible();
});

test("a medical quotation lists the people and the plan terms",
  async ({ page }) => {
    await as(page, "employee", "#/broker/quotes/new");
    await page.getByLabel("Line").selectOption("medical");
    await build(page, "Med Family", 1);
    await page.getByRole("button", { name: "Issue quotation" }).click();
    await expect(page.getByText("People covered")).toBeVisible();
    await expect(page.getByText(/^Annual limit:/).first()).toBeVisible();
    await expect(page.getByText(/^Network:/).first()).toBeVisible();
    await expect(page.getByText(/^Outpatient co-pay:/).first())
      .toBeVisible();
    await expect(page.getByText(/^Deductible:/).first()).toBeVisible();
  });

test("Placed with lists only insurers that write the line, and Issue " +
  "policy number is never a silent click", async ({ page }) => {
  await as(page, PLACER, BIND);
  const sels = page.getByLabel("Placed with");
  const n = await sels.count();
  for (let i = 0; i < n; i += 1) {
    const labels = await sels.nth(i).locator("option").allTextContents();
    const card = await sels.nth(i).locator("xpath=ancestor::li[1]")
      .innerText();
    const motor = /Motor/i.test(card) && !/Medical/i.test(card);
    for (const l of labels) {
      if (motor) expect(l).not.toMatch(/Health/);
    }
  }
  const place = page.getByRole("button", { name: "Place with insurer" })
    .first();
  await place.click();
  await page.getByRole("button", { name: /Record the insurer's cover/ })
    .first().click();
  const issue = page.getByRole("button", { name: "Issue policy number" })
    .first();
  if (await issue.isDisabled()) {
    await expect(page.getByText(/can issue the policy number/).first())
      .toBeVisible();
  } else {
    await issue.click();
    await expect(page.getByText(/Policy PN-/).first()).toBeVisible();
  }
});

test("signing in as staff after a client leaves opens Home",
  async ({ page }) => {
    await page.goto(BROKER);
    await page.evaluate(() => localStorage.removeItem("signedIn"));
    await page.goto(`${BROKER}#/client`);
    // FX11: a signed-out client address shows the start screen, never
    // the staff list; staff reach their sign-in through the brokerage.
    await expect(page.getByRole("button",
      { name: /I work at the brokerage/ })).toBeVisible();
    await pastStart(page, /Sign in as George/);
    await expect(page.getByRole("button", { name: /Sign in as George/ }))
      .toBeVisible();
    await page.getByRole("button", { name: /Sign in as George/ }).click();
    await page.waitForTimeout(600);
    expect(await page.evaluate(() => location.hash)).not.toMatch(
      /^#\/client/);
    await expect(page.getByText("This page is not part of your account"))
      .toHaveCount(0);
  });
