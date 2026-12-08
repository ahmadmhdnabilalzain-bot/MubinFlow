import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";
import { SLOT_EMP } from "../src/broker-book/staff";
import { pastStart } from "./broker-start-helpers";

/**
 * The commission in the pay run, finished (BK4): once HR adds it,
 * every page that shows the October run reads the same run, Hide
 * amounts masks the reason lines, HR reads a person's split lines on
 * the card, the payslip's headline carries the commission, Commission
 * paid waits for the file to be marked paid, and the broker's pay run
 * says who issues the file.
 */
const BROKER = "/?tenant=sahra";

const signInAs = async (page: Page, who: string): Promise<void> => {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  const target = new RegExp(`Sign in as\\s*${who}`);
  await pastStart(page, target);
  await page.getByRole("button", { name: target }).first().click();
  await page.waitForLoadState("domcontentloaded");
};

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

const addCommission = async (page: Page): Promise<void> => {
  await go(page, "#/pay-run");
  await page.getByTestId("bpc-add").click();
  await expect(page.getByTestId("bpc-undo")).toBeVisible();
};

const hideAmounts = async (page: Page, info: { project: { name: string } })
  : Promise<void> => {
  if (info.project.name === "phone") {
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemcheckbox", { name: "Hide amounts" })
      .click();
    await page.keyboard.press("Escape");
  } else {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
  }
};

test("Reconciliation, Variance and Trend read the run with commission",
  async ({ page }) => {
    await signInAs(page, "Maryam");
    await addCommission(page);
    const main = page.getByRole("main");
    await go(page, "#/pay-run/recon");
    await expect(main).toContainText(/AED\s*918,950\.95/);
    await expect(main).not.toContainText(/AED\s*911,403\.51/);
    await go(page, "#/reports/variance");
    await expect(main).toContainText(/AED\s*949,350\.95/);
    await expect(main).not.toContainText(/AED\s*941,803\.51/);
    await go(page, "#/reports/trend");
    await expect(main).toContainText(/AED\s*949,350\.95/);
    await expect(main).not.toContainText(/AED\s*941,803\.51/);
  });

test("Sign-off says one net pay and does not contradict itself",
  async ({ page }) => {
    await signInAs(page, "Maryam");
    await addCommission(page);
    await go(page, "#/pay-run/approve");
    const main = page.getByRole("main");
    await expect(main).toContainText(/AED\s*944,350\.95/);
    await expect(main).not.toContainText(/AED\s*936,803\.51/);
    await expect(main).toContainText(/AED\s*12,149\.05/);
    // The old reading, 956,500.00 less 936,803.51, is gone.
    await expect(main).not.toContainText(/AED\s*19,696\.49/);
  });

test("Hide amounts masks the reason lines on Review and Sign-off",
  async ({ page }, info) => {
    await signInAs(page, "Maryam");
    await addCommission(page);
    await hideAmounts(page, info);
    for (const hash of ["#/pay-run/review", "#/pay-run/approve"]) {
      await go(page, hash);
      await expect(page.getByRole("main")).toContainText(/Commission from/);
      expect(findMoney((await page.locator("main").textContent()) ?? ""))
        .toEqual([]);
    }
  });

test("HR reads a person's split lines on the card, read only",
  async ({ page }) => {
    await signInAs(page, "Maryam");
    await go(page, "#/pay-run");
    await page.getByTestId("bpc-lines-PR-01").click();
    const table = page.getByTestId("bpc-lines-table-PR-01");
    await expect(table).toBeVisible();
    expect(await table.locator("tbody tr").count()).toBeGreaterThan(5);
    await expect(table.locator("tbody tr").first()).not.toBeEmpty();
    expect(await page.evaluate(() => location.hash)).toBe("#/pay-run");
    await expect(page.getByRole("main")).not.toContainText(
      "This page is for");
  });

test("the payslip and the person page carry the commission",
  async ({ page }) => {
    // The first producer slot's person, from the one slot table.
    const who = SLOT_EMP["PR-01"];
    const fils = (t: string | null): number => Math.round(Number(
      /AED\s*([\d,]+\.\d\d)/.exec(t ?? "")?.[1]?.replace(/,/g, "")) * 100);
    await signInAs(page, "Maryam");
    await go(page, `#/people/${who}/payslip`);
    const main = page.getByRole("main");
    const hero = main.getByText(/^Net pay$/).first();
    await expect(hero).toBeVisible();
    const before = fils(await main.textContent());
    await addCommission(page);
    await go(page, `#/people/${who}/payslip`);
    const slip = page.getByTestId("commission-slip");
    await expect(slip).toContainText(/AED\s*2,363\.64/);
    const after = fils(await main.textContent());
    // The headline, the gross and the month bar are the run's figures.
    expect(after - before).toBe(236_364);
    const net = `AED\\s*${(after / 100).toLocaleString("en-GB",
      { minimumFractionDigits: 2 })}`.replace(".", "\\.");
    await expect(main).toContainText(new RegExp(`Net pay\\s*${net}`));
    await expect(main).toContainText(new RegExp(`Gross pay\\s*${net}`));
    await expect(main).toContainText(new RegExp(`October 2026\\s*${net}`));
    await go(page, `#/people/${who}`);
    await expect(main).toContainText(
      new RegExp(`Net pay, October 2026\\s*${net}`));
  });

test("Commission paid waits for the file to be marked paid",
  async ({ page }) => {
    await signInAs(page, "Yousef");
    await go(page, "#/broker-performance");
    const main = page.getByRole("main");
    await expect(main).toContainText("Not in a pay run");
    await addCommission(page);
    await go(page, "#/broker-performance");
    await expect(main).toContainText("In the pay run");
    await expect(main).not.toContainText("Not in a pay run");
  });

test("the broker's pay run uses one meaning for held out",
  async ({ page }) => {
    await signInAs(page, "Maryam");
    await go(page, "#/pay-run/review");
    await expect(page.getByRole("main")).toContainText(
      "People whose payment account needs a fix");
    await go(page, "#/pay-run/approve");
    await expect(page.getByRole("main")).toContainText(
      /held out of the file: no valid payment account/);
    await expect(page.getByRole("main")).toContainText("Notes on the run");
  });
