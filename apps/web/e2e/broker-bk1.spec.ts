import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";
import { pastStart } from "./broker-start-helpers";

/**
 * Broker back office, BK1: insurer accounts and premium remittance
 * (the back office prepares, the principal broker releases), policy
 * cancellation (pro-rata refund, credit note, Cancelled status, undo
 * before it is sent) and documents expiring. Broker company only.
 */
const BROKER = "/?tenant=sahra";
const GM = /Sign in as\s*Yousef/;
const OFFICE = /Sign in as\s*George/;
const HANDLER = /Sign in as\s*Jerome/;

const signInAs = async (page: Page, who: RegExp): Promise<void> => {
  await page.goto(BROKER);
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.reload();
  await pastStart(page, who);
  await page.getByRole("button", { name: who }).first().click();
  await page.waitForLoadState("domcontentloaded");
};

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

const h1 = (page: Page, name: string | RegExp) =>
  page.getByRole("heading", { level: 1, name }).first();

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth -
    document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(1);
};

test("insurer accounts show collected, remitted and to remit",
  async ({ page }) => {
    await signInAs(page, GM);
    await go(page, "#/broker-insurers/overview");
    await expect(h1(page, "Insurer accounts")).toBeVisible();
    const text = await page.locator("main").innerText();
    expect(findMoney(text).length).toBeGreaterThan(6);
    await expect(page.getByText("Najma Demo Insurance").first())
      .toBeVisible();
    await noSideways(page);
    await go(page, "#/broker-insurers/insurer/ins-najma");
    await expect(h1(page, "Najma Demo Insurance")).toBeVisible();
    await expect(page.getByRole("tab", { name: /Receipts/ }))
      .toBeVisible();
    await noSideways(page);
  });

test("the back office prepares a remittance, the principal broker " +
  "releases it", async ({ page }) => {
  await signInAs(page, OFFICE);
  await go(page, "#/broker-insurers/insurer/ins-najma");
  await page.getByRole("link", { name: "Prepare a remittance" }).click();
  await expect(h1(page, "Prepare a remittance")).toBeVisible();
  await page.getByRole("button", { name: /^Prepare remittance \(back /})
    .click();
  await page.getByRole("tab", { name: /Remittances/ }).click();
  await expect(page.getByRole("link", { name: "REM-001" })).toBeVisible();
  await page.getByRole("link", { name: "REM-001" }).click();
  // The back office may not release: the button says who may, and why.
  const release = page.getByRole("button", { name:
    "Release (principal broker only)" });
  await expect(release).toBeDisabled();
  await expect(page.getByText("Only the principal broker releases a " +
    "remittance.")).toBeVisible();
  await page.getByRole("tab", { name: /Payment file/ }).click();
  await expect(page.getByText("DEMO PAYMENT FILE. NOT SENT TO ANY BANK."))
    .toBeVisible();
  // The principal broker releases it (same story: switch seat in place).
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: /General manager|Principal/ })
    .first().click();
  await expect(page.getByRole("button", { name:
    "Release (principal broker only)" })).toBeEnabled();
  await page.getByRole("button", { name:
    "Release (principal broker only)" }).click();
  await expect(page.getByText("Released").first()).toBeVisible();
  await page.getByRole("tab", { name: /Journal/ }).click();
  // BK1F: the premium is remitted in full, nothing to income or VAT.
  await expect(page.getByText("Dr 2010, Premium payable to the insurer"))
    .toBeVisible();
  await expect(page.getByText("Cr 1010, Bank")).toBeVisible();
  await expect(page.getByText(/4010|Commission income kept/)).toHaveCount(0);
  await go(page, "#/broker-insurers/statement/ins-najma");
  await expect(page.getByRole("button", { name: /Print or save as PDF/ }))
    .toBeVisible();
  await expect(page.getByText("Remitted: REM-001")).toBeVisible();
});

test("a policy is cancelled: refund, credit note, status, undo",
  async ({ page }) => {
    await signInAs(page, GM);
    await go(page, "#/broker/clients");
    await expect(h1(page, /Clients|People|Client/)).toBeVisible();
    // Open the first client that has an in-force policy.
    await page.locator("main a[href*='#/broker/clients/']").first().click();
    await page.locator("main a[href*='/policy/']").first().click();
    await expect(page.getByRole("heading", { name: "Cancel this policy",
      level: 3 })).toBeVisible();
    await page.getByRole("button", { name: "Cancel this policy" }).click();
    await expect(page.getByRole("heading", { name: "Policy cancelled" }))
      .toBeVisible();
    await expect(page.getByText(/Credit note CN-2026-/)).toBeVisible();
    await expect(page.getByText("Cancelled", { exact: true }).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Send to the insurer (Demo)" })
      .click();
    await expect(page.getByRole("button", { name:
      "Undo the cancellation" })).toHaveCount(0);
  });

test("documents expiring lists the window and makes a task and a " +
  "reminder", async ({ page }) => {
  await signInAs(page, HANDLER);
  await go(page, "#/broker-expiry/list");
  await expect(h1(page, "Client documents expiring")).toBeVisible();
  await expect(page.getByRole("button", { name: /Expiring in 30 days/ }))
    .toBeVisible();
  await page.getByRole("button", { name: "Make a task for the handler" })
    .first().click();
  await expect(page.getByText("Task made").first()).toBeVisible();
  await page.getByRole("button", { name: "Draft a reminder (Demo)" })
    .first().click();
  await expect(page.getByText("Reminder drafted").first()).toBeVisible();
  await noSideways(page);
});

test("the back office and the bank have no insurer account or expiry " +
  "page for the wrong seat", async ({ page }) => {
  await signInAs(page, HANDLER);
  await go(page, "#/broker-insurers/overview");
  await expect(h1(page, "Insurer accounts")).toHaveCount(0);
  await page.goto("/?tenant=zarqan#/broker-insurers/overview");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(h1(page, "Insurer accounts")).toHaveCount(0);
  await page.goto("/?tenant=zarqan#/broker-expiry/list");
  await expect(h1(page, "Client documents expiring")).toHaveCount(0);
});

test("Hide amounts masks the insurer pages", async ({ page }, info) => {
  await signInAs(page, GM);
  await go(page, "#/broker-insurers/overview");
  if (info.project.name === "phone") {
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitemcheckbox", { name: "Hide amounts" })
      .click();
    await page.keyboard.press("Escape");
  } else {
    await page.getByRole("button", { name: /Hide amounts|Show amounts/ })
      .first().click();
  }
  for (const hash of ["#/broker-insurers/overview",
    "#/broker-insurers/insurer/ins-najma"]) {
    await go(page, hash);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    expect(findMoney(await page.locator("main").innerText()), hash)
      .toEqual([]);
  }
});
