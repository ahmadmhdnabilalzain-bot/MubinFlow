import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/* FX6: the finance and HR walk fixes of the broker edition, one check
 * each (the numbers are AW10's). Runs on the broker company. */
const BROKER = "/?tenant=sahra";

const signInAs = async (page: Page, who: string): Promise<void> => {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await pastStart(page, new RegExp(`Sign in as\\s*${who}`));
  await page.getByRole("button", { name: new RegExp(`Sign in as\\s*${who}`) })
    .first().click();
  await page.waitForLoadState("domcontentloaded");
};
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);
const text = async (page: Page): Promise<string> =>
  (await page.getByRole("main").innerText()).replace(/\s+/g, " ");

test("aged receivables read the premium invoices and bridge to 1310",
  async ({ page }) => {
    await signInAs(page, "Yousef");
    await go(page, "#/sales/aging");
    const main = page.getByRole("main");
    await expect(main).toContainText("Premium owed by clients");
    await expect(main).toContainText(/AED\s*115,810\.93/);
    await expect(main).toContainText(/AED\s*45,659\.25/);
    await expect(main).toContainText("6 invoices");
    await expect(main).toContainText("From the premium book to account 1310");
    await expect(main).toContainText(/AED\s*45,956\.59/);
    await expect(main).toContainText(/AED\s*12,919\.60/);
    await expect(main).toContainText(/AED\s*32,375\.00/);
    await expect(main).toContainText(/AED\s*115,148\.94/);
    // The old sales ledger's customer is not a debtor of the premium book.
    expect(await text(page)).not.toMatch(/Dunes Demo Facilities/);
    await go(page, "#/bkprem/cash");
    await expect(page.getByRole("main")).toContainText(/115,810\.93/);
  });

test("the insurer accounts name the Demo history", async ({ page }) => {
  await signInAs(page, "Yousef");
  await go(page, "#/broker-insurers/overview");
  const main = page.getByRole("main");
  await expect(main).toContainText("Remitted before October: Demo history," +
    " not in these books");
  await expect(main).toContainText("Remitted in these books");
  await go(page, "#/broker-insurers/insurer/ins-najma");
  await expect(page.getByRole("main")).toContainText("Remitted before " +
    "October: Demo history, not in these books");
  expect(await text(page)).not.toMatch(/kept/i);
});

test("commission on the statements is not received cash", async ({ page }) => {
  await signInAs(page, "Yousef");
  await go(page, "#/broker-commissions/overview");
  const main = page.getByRole("main");
  await expect(main).toContainText("Commission on the statements");
  await expect(main).toContainText(/AED\s*12,315\.18/);
  await expect(main).toContainText("Statements signed off: 0 of 6");
  await expect(main).toContainText("Commission received in cash: 0 of 6");
  expect(await text(page)).not.toContain("received this month");
  await go(page, "#/ledger/trial");
  await expect(page.getByRole("main"))
    .toContainText("4010 Commission and fee income");
});

test("the outside agents are labelled Demo and kept apart",
  async ({ page }) => {
  await signInAs(page, "Maryam");
  await go(page, "#/commissions/statements");
  const main = page.getByRole("main");
  await expect(main).toContainText("Outside agents (Demo)");
  await expect(main).toContainText("separate from the insurer statements");
  const t = await text(page);
  expect(t).toContain("Gulf Shield Brokers (Demo)");
  expect(t).toContain("Falcon Cover Brokerage (Demo)");
  expect(t).not.toMatch(/Agent commission/);
});

test("one title per person; only the right seats open performance",
  async ({ page }) => {
    await signInAs(page, "Vikram");
    await go(page, "#/broker-performance");
    await expect(page.getByRole("main")).toContainText("Producer performance");
    await signInAs(page, "Noura");
    await go(page, "#/broker-performance");
    await expect(page.getByRole("main")).not.toContainText(
      "Producer performance");
    await signInAs(page, "Maryam");
    const title = async (id: string): Promise<string> => {
      await go(page, `#/people/${id}`);
      await page.waitForTimeout(700);
      return text(page);
    };
    const vikram = await title("emp-016");
    expect(vikram).toContain("Sales team manager");
    expect(vikram).not.toContain("Operations manager");
    for (const id of ["emp-003", "emp-004"]) {
      const t = await title(id);
      expect(t).toContain("Office manager");
      expect(t).not.toContain("Sales team manager");
    }
    await go(page, "#/time-off");
    const leave = await text(page);
    expect(leave).not.toContain("Operations manager");
    expect(leave).not.toContain("Branch manager");
  });

test.describe("phone: 44 px targets on the finance pages", () => {
  test.use({ viewport: { width: 390, height: 844 } });
  for (const hash of ["#/sales/aging", "#/broker-insurers/overview",
    "#/broker-insurers/insurer/ins-najma", "#/ledger/trial",
    "#/ledger/journals", "#/broker-commissions/overview",
    "#/broker-commissions/vat", "#/broker-insights"]) {
    test(hash, async ({ page }) => {
      await signInAs(page, "Yousef");
      await go(page, hash);
      await page.waitForTimeout(800);
      const small = await page.evaluate(() => [...document.querySelectorAll(
        "main a[href], main button")].flatMap((e) => {
        const r = e.getBoundingClientRect();
        return r.height > 0 && (r.height < 43.5 || r.width < 43.5)
          ? [`${(e.textContent ?? "").trim().slice(0, 30)} ${
            Math.round(r.width)}x${Math.round(r.height)}`] : [];
      }));
      expect(small).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth
        <= innerWidth + 1)).toBe(true);
    });
  }
});
