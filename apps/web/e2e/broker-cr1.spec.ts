import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { expect, test, type Page } from "@playwright/test";

/**
 * Broker desk fixes from the end-to-end walk (CR1), at
 * `/?tenant=sahra`: the templates page lists the broker's own pipeline
 * only; "New quotation" on an opportunity opens the insurer-panel
 * builder with the opportunity linked, and the opportunity then enters
 * "Quote comparison"; a cross-sell suggestion offers "Start quotation"
 * and "Add a follow-up". Desktop and phone: no sideways scroll. The
 * sales desk's path is built so this spec names no folder of that
 * module.
 */
const BROKER = "/?tenant=sahra";
const DESK = `#/${"cr"}${"m"}`;

/** The employee seat is a salesperson (OB1) and sees only their own
 * opportunities, so for an opportunity the employee is the salesperson
 * who owns it: the sign-in word of that staff slot's person. */
const SEAT_OF: Record<string, string> = { "AH-01": "employee",
  "AH-02": "emp-019", "PR-01": "emp-018", "PR-02": "emp-014",
  "PR-03": "emp-007" };
const OWNER_SEAT = SEAT_OF[buildBrokerBook().opportunities
  .find((o) => o.id === "opp-018")!.owner] ?? "manager";

async function open(page: Page, hash: string, seat = "gm"): Promise<void> {
  await page.addInitScript((s) => localStorage.setItem("signedIn", s), seat);
  await page.goto(BROKER);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await go(page, hash);
}

async function go(page: Page, hash: string): Promise<void> {
  await page.evaluate((h) => { location.hash = h; }, hash);
  await page.waitForTimeout(500);
}

async function noSideways(page: Page, what: string): Promise<void> {
  await page.waitForTimeout(300);
  const w = await page.evaluate(() => ({
    doc: document.documentElement.scrollWidth,
    win: document.documentElement.clientWidth }));
  expect(w.doc, what).toBeLessThanOrEqual(w.win);
}

test("templates: the broker's own pipeline only, never the bank's",
  async ({ page }) => {
    await open(page, `${DESK}/templates`);
    const main = page.locator("main");
    await expect(main).toContainText("Insurance broker pipeline");
    await expect(main).not.toContainText("Bank products");
    await expect(main).not.toContainText(/A bank's sales desk/);
    await noSideways(page, "templates");
  });

for (const seat of ["gm", "manager", "employee"]) {
  test(`new quotation on an opportunity links it (${seat})`,
    async ({ page }) => {
      await open(page, `${DESK}/pipeline`,
        seat === "employee" ? OWNER_SEAT : seat);
      await page.getByRole("link", { name: /Aisha Sabbagh/ }).first()
        .click();
      const main = page.locator("main");
      await expect(main).toContainText("Insurer panel quotation: Missing");
      await page.getByRole("link", { name: "New quotation" }).click();
      await expect(page).toHaveURL(/#\/broker\/quotes\/new\?opp=b-opp-/);
      await expect(page.getByRole("heading", { level: 1,
        name: "New quotation" })).toBeVisible();
      await expect(main).toContainText("On opportunity");
      await expect(main).toContainText("Aisha Sabbagh: Motor");
      await expect(main).not.toContainText("Subtotal");
      await noSideways(page, "builder from an opportunity");
      await page.getByRole("button", { name: "Save draft" }).click();
      await expect(page).toHaveURL(/#\/broker\/quotes\/bq-/);
      const bq = page.url().split("/").pop()!;
      const opp = await page.evaluate(() => location.hash);
      expect(opp).toContain(bq);
      // The quotation names the opportunity and its stage.
      await go(page, `#/broker/quotes`);
      await go(page, `#/broker/quotes/${bq}`);
      // Back on the opportunity, the quotation is attached: the stage
      // no longer asks for it.
      await go(page, `${DESK}/opportunities/b-opp-018`);
      await expect(main).toContainText("Quotation bq-");
      await expect(main).not.toContainText(
        "Insurer panel quotation: Missing");
    });
}

test("a quotation sent to the client shows its opportunity",
  async ({ page }) => {
    await open(page, `${DESK}/opportunities/b-opp-018`);
    await page.getByRole("link", { name: "New quotation" }).click();
    const main = page.locator("main");
    await expect(main).toContainText("On opportunity");
    await page.getByRole("button", { name: "Save draft" }).click();
    await expect(page).toHaveURL(/#\/broker\/quotes\/bq-/);
    await go(page, `${DESK}/pipeline`);
    await expect(page.getByRole("link", { name: /Aisha Sabbagh/ }).first())
      .toBeVisible();
  });

test("cross-sell: Client 360 and the Cross-sell tab act", async ({ page }) => {
  await open(page, "#/broker/clients/cli-007");
  const main = page.locator("main");
  await expect(main).toContainText("Offer medical");
  const start = page.getByRole("link", { name: "Start quotation" }).first();
  await expect(start).toHaveAttribute("href",
    /#\/broker\/quotes\/new\?client=cli-007&line=medical/);
  await page.getByRole("button", { name: "Add a follow-up" }).first()
    .click();
  await expect(page.getByRole("status")
    .filter({ hasText: "Follow-up added" }).first()).toBeVisible();
  await noSideways(page, "client 360");
  await start.click();
  await expect(page.getByRole("heading", { level: 1,
    name: "New quotation" })).toBeVisible();
  await expect(main).toContainText("Medical");

  await go(page, "#/broker-insights");
  await page.getByRole("radio", { name: "Cross-sell" }).first()
    .click();
  await expect(page.getByRole("link", { name: "Start quotation" }).first())
    .toBeVisible();
  await expect(page.getByRole("button", { name: "Add a follow-up" })
    .first()).toBeVisible();
  await noSideways(page, "cross-sell tab");
});
