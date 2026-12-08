import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";
import { pastStart } from "./broker-start-helpers";

/**
 * Commission in pay and producer performance (BK2). HR adds the
 * month's producer and account handler commission to the October pay
 * run and takes it back; a producer's payslip shows the line; the
 * principal broker and the sales team manager read the performance
 * page. The bank's pay run has no such card and no such page.
 */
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

const noSideways = async (page: Page): Promise<boolean> =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1);

test("HR adds the commission to the pay run, the payslip shows it, undo " +
  "takes it back", async ({ page }) => {
  await signInAs(page, "Maryam");
  await go(page, "#/pay-run");
  const card = page.getByTestId("broker-paycom");
  await expect(card).toContainText("5 people");
  await expect(card).toContainText(/AED\s*7,547\.44/);
  await expect(card).toContainText("Saeed Al Ketbi");
  const main = page.getByRole("main");
  await expect(main).toContainText(/AED\s*936,803\.51/);
  await page.getByTestId("bpc-add").click();
  await expect(page.getByTestId("bpc-undo")).toBeVisible();
  // The run's totals moved by exactly the commission.
  await expect(main).toContainText(/AED\s*944,350\.95/);
  expect(await noSideways(page)).toBe(true);
  await go(page, "#/people/emp-008/payslip");
  const slip = page.getByTestId("commission-slip");
  await expect(slip).toContainText("Commission");
  await expect(slip).toContainText(/AED\s*2,363\.64/);
  await expect(slip.getByRole("link", { name: "Their split lines" }))
    .toBeVisible();
  // A person with no commission has no such line.
  await go(page, "#/people/emp-001/payslip");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.getByTestId("commission-slip")).toHaveCount(0);
  await go(page, "#/pay-run");
  await page.getByTestId("bpc-undo").click();
  await expect(page.getByTestId("bpc-add")).toBeVisible();
  await expect(main).toContainText(/AED\s*936,803\.51/);
});

// FX6: Noura is the Office manager, not the sales team manager, so the
// page is Vikram's (the sales team manager) and Yousef's.
for (const who of ["Yousef", "Vikram"]) {
  test(`${who} reads the producer performance page`, async ({ page }) => {
    await signInAs(page, who);
    await go(page, "#/broker-performance");
    await expect(page.getByRole("heading", { level: 1,
      name: "Producer performance" })).toBeVisible();
    await expect(page.getByRole("main")).toContainText(/AED\s*305,214\.00/);
    await expect(page.getByRole("main")).toContainText("Saeed Al Ketbi");
    expect(await noSideways(page)).toBe(true);
  });
}

test("Hide amounts masks the performance figures", async ({ page },
  info) => {
  await signInAs(page, "Yousef");
  await go(page, "#/broker-performance");
  await expect(page.getByRole("heading", { level: 1,
    name: "Producer performance" })).toBeVisible();
  if (info.project.name === "phone") {
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemcheckbox", { name: "Hide amounts" })
      .click();
    await page.keyboard.press("Escape");
  } else {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
  }
  expect(findMoney((await page.locator("main").textContent()) ?? ""))
    .toEqual([]);
});

for (const who of ["Jerome", "Maryam"]) {
  test(`${who} cannot open the performance page`, async ({ page }) => {
    await signInAs(page, who);
    await go(page, "#/broker-performance");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await expect(page.getByRole("heading", { level: 1,
      name: "Producer performance" })).toHaveCount(0);
    expect(findMoney((await page.locator("main").textContent()) ?? ""))
      .toEqual([]);
  });
}

test("the bank's pay run has no commission card and no performance page",
  async ({ page }) => {
    await page.goto("/?tenant=zarqan#/pay-run");
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await expect(page.getByTestId("broker-paycom")).toHaveCount(0);
    await page.goto("/?tenant=zarqan#/broker-performance");
    await expect(page.getByRole("heading", { level: 1,
      name: "Producer performance" })).toHaveCount(0);
  });
