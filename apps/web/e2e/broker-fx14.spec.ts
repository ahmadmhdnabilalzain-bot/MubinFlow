import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/**
 * FX14, the broker's October run, paid: once HR has added the
 * commission, fixed the IBANs, the principal broker has signed off, the
 * file is issued and marked paid, the trial balance clears 2110 in full
 * (944,350.95 against 944,350.95), the reconciliation expects the whole
 * run (1,136,478.22), and Home's tile and chart read the same October.
 */
const BROKER = "/?tenant=sahra";
const RUN = "944,350.95";

const signInAs = async (page: Page, who: string): Promise<void> => {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  const target = new RegExp(`Sign in as\\s*${who}`);
  await pastStart(page, target);
  await page.getByRole("button", { name: target }).first().click();
  await page.waitForLoadState("domcontentloaded");
};

/** Switch seat without a reload: the demo keeps its state in the page. */
const seat = async (page: Page, who: RegExp): Promise<void> => {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: who }).click();
};

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

/** The balance column of one account on the trial balance. */
const trialRow = (page: Page, code: string) =>
  page.getByRole("main").locator("tr", { hasText: new RegExp(`^\\s*${code}`) })
    .first();

test("HR adds, the principal broker signs off, the file is paid: " +
  "2110 is cleared in full", async ({ page }) => {
  await signInAs(page, "Maryam");
  await go(page, "#/pay-run");
  await page.getByTestId("bpc-add").click();
  await expect(page.getByTestId("bpc-undo")).toBeVisible();
  await go(page, "#/pay-run/fix");
  for (let i = 0; i < 2; i++) {
    await page.getByRole("button", { name: "Enter IBAN" }).first().click();
    await page.getByRole("button", { name: "Fill from bank letter" })
      .click();
    await page.getByRole("button", { name: "Save and check" }).click();
  }
  await seat(page, /Yousef/);
  await go(page, "#/pay-run/approve");
  await page.getByLabel(/I reviewed the changes/).check();
  await page.getByRole("button", { name: "Sign off pay run" }).click();
  const anyway = page.getByRole("button", { name: "Sign off anyway" });
  if (await anyway.count() > 0) await anyway.click();
  await expect(page.getByText("Sign-off recorded")).toBeVisible();
  // Signed off, not yet paid: 2110 owes the run once.
  await go(page, "#/ledger/trial");
  await expect(trialRow(page, "2110")).toContainText(RUN);
  await seat(page, /Maryam/);
  await go(page, "#/pay-run/pay");
  await page.getByRole("button", { name: /^Issue the .*file$/ }).click();
  await page.getByRole("button", { name: "Issue now" }).click();
  await page.getByLabel("Reference you were given").fill("PORTAL-1");
  await page.getByRole("button", { name: "Record where it went" }).click();
  await page.getByRole("button", { name: "Record the result" }).click();
  await page.getByRole("button", { name: /Mark as paid, uploaded to/ })
    .click();
  await expect(page.getByText(/Marked as paid by/)).toBeVisible();
  await go(page, "#/ledger/trial");
  const row = trialRow(page, "2110");
  // Debit and credit are the same figure: nothing is left.
  // Only the run's total (debit and credit) and a 0.00 balance.
  const figs = (((await row.textContent()) ?? "")
    .match(/\d[\d,]*\.\d\d/g) ?? []).filter((f) => f !== "0.00");
  expect([...new Set(figs)]).toEqual([RUN]);
  expect(figs.length).toBeGreaterThanOrEqual(2);
  await expect(trialRow(page, "1090")).toContainText(RUN);
  await expect(page.getByText("Debits equal credits, exactly").first())
    .toBeVisible();
  await go(page, "#/pay-run/recon");
  const main = page.getByRole("main");
  await expect(main).toContainText(
    /Salary file \(people: 31\)\s*AED\s*944,350\.95/);
  await expect(main).toContainText(/Payroll expected\s*AED\s*1,136,478\.22/);
});

test("Home: the tile and the chart agree after Add", async ({ page }) => {
  await signInAs(page, "Maryam");
  await go(page, "#/home");
  const main = page.getByRole("main");
  await expect(main).toContainText(/AED\s*936,803\.51/);
  await go(page, "#/pay-run");
  await page.getByTestId("bpc-add").click();
  await expect(page.getByTestId("bpc-undo")).toBeVisible();
  await go(page, "#/home");
  await expect(main).toContainText(/AED\s*944,350\.95/);
  await expect(main).not.toContainText(/AED\s*936,803\.51/);
  // September 956,500.00: 12,149.05 lower, from the same total.
  await expect(main).toContainText(/12,149\.05/);
  await expect(main).not.toContainText(/19,696\.49/);
});
