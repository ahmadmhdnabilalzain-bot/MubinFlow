import { expect, test, type Page } from "@playwright/test";

/**
 * Broker motor claims, scenarios B (cash reimbursement) and C (total
 * loss): the claim goes through W13a's intake form, is routed, and the
 * scenario screen opens in the same claim page. The broker company is
 * opened with `?tenant=sahra`; the bank (the default fixture) never
 * sees these pages.
 */
const CLAIM_B = "clm-002";
const CLAIM_C = "clm-003";
const OPEN = (id: string): string =>
  `/?tenant=sahra#/broker-motorclaims/claims/${id}`;

/** No sideways scroll: the page is not wider than the window. */
const noSidewaysScroll = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
};

/** The guided form: read the report, confirm each field, add each
 * photo, say what the client needs, submit. */
async function intake(page: Page, id: string, ask: string): Promise<void> {
  await page.goto(OPEN(id));
  await page.getByRole("button", { name: "Read the sample report" })
    .click();
  for (const f of ["date", "report number", "plate", "fault"]) {
    await page.getByRole("button", { name: new RegExp(`^Confirm ${f}`,
      "i") }).click();
  }
  const add = page.getByRole("button", { name: "Add photo" });
  while (await add.count() > 0) await add.first().click();
  await page.getByLabel(ask).check();
  await page.getByRole("button", { name: "Submit the claim" }).click();
}

test("cash reimbursement: blocked until every document is in, then sent",
  async ({ page }) => {
    await intake(page, CLAIM_B, "I have paid for the repair");
    await expect(page.getByRole("heading", { level: 1,
      name: "Cash reimbursement: CLM-2026-0002" })).toBeVisible();
    await expect(page.getByText("Demo: the claims desk")).toBeVisible();
    const send = page.locator("[data-reimb-submit]");
    await expect(send).toBeDisabled();
    await page.getByRole("button", {
      name: "Yes, the insurer agreed first" }).click();
    await expect(page.getByText("6 of 6 documents still missing"))
      .toBeVisible();
    for (let i = 0; i < 6; i++) {
      await expect(send).toBeDisabled();
      await page.getByRole("button", { name: "Mark received" }).first()
        .click();
    }
    await expect(page.getByText("All 6 documents are in")).toBeVisible();
    await expect(send).toBeEnabled();
    await noSidewaysScroll(page);
    await send.click();
    await expect(page.locator("[data-reimb-ref]")).toContainText(
      /PKT-0002-01/);
    await expect(page.getByRole("button", {
      name: "Download the packet (PDF)" })).toBeVisible();
    await noSidewaysScroll(page);
  });

test("cash reimbursement: Hide amounts masks the claimed amount",
  async ({ page }) => {
    await intake(page, CLAIM_B, "I have paid for the repair");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      "Cash reimbursement");
    const page_ = page.locator("[data-broker-reimburse]");
    await expect(page_).toContainText(/AED\s?[\d,]+\.\d{2}/);
    await page.getByRole("button", { name: "Hide amounts" }).first()
      .click();
    await expect(page_).not.toContainText(/\d{1,3},\d{3}\.\d{2}/);
  });

test("total loss: every step of the payout, then settle makes the lead",
  async ({ page }) => {
    await intake(page, CLAIM_C, "My car is destroyed");
    await expect(page.getByRole("heading", { level: 1,
      name: "Total loss: CLM-2026-0003" })).toBeVisible();
    const steps = page.locator("[data-tl-steps] li");
    await expect(steps).toHaveCount(4);
    await expect(steps.first()).toContainText("Insured value");
    await expect(steps.last()).toContainText("Payout");
    await expect(steps.last()).toContainText(/AED\s?[\d,]+\.\d{2}/);
    const settle = page.locator("[data-tl-settle]");
    await expect(settle).toBeDisabled();
    await page.getByRole("button", { name: "Not financed" }).click();
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Mark done" }).first()
        .click();
    }
    await expect(settle).toBeEnabled();
    await noSidewaysScroll(page);
    await settle.click();
    await expect(page.locator("[data-tl-lead]")).toContainText(
      "high priority lead");
    await expect(page.getByText("Insure the replacement for"))
      .toBeVisible();
    await noSidewaysScroll(page);
  });

test("total loss: Hide amounts masks the payout steps", async ({ page }) => {
  await intake(page, CLAIM_C, "My car is destroyed");
  const calc = page.locator("[data-tl-steps]");
  await expect(calc).toContainText(/\d{1,3},\d{3}\.\d{2}/);
  await page.getByRole("button", { name: "Hide amounts" }).first().click();
  await expect(calc).not.toContainText(/\d{1,3},\d{3}\.\d{2}/);
});

test("the bank never shows these screens", async ({ page }) => {
  await page.goto(`/#/broker-motorclaims/claims/${CLAIM_B}`);
  await expect(page.locator("[data-broker-reimburse]")).toHaveCount(0);
  await expect(page.locator("[data-broker-total-loss]")).toHaveCount(0);
  await expect(page.getByRole("heading", {
    name: /Cash reimbursement|Total loss/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Motor claims/ }))
    .toHaveCount(0);
});
