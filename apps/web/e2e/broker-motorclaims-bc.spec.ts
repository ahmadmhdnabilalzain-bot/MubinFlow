import { expect, test, type Page } from "@playwright/test";

/**
 * Broker motor claims, scenarios B (cash reimbursement) and C (total
 * loss): the data set's own claims on those two routes open their
 * screen inside W13a's claim page. The broker company is opened with
 * `?tenant=sahra`; the bank (the default fixture) never sees these
 * pages.
 */
const NEEDS_DOCS = "clm-018"; // reimbursement, documents needed (2 left)
const SENT = "clm-016"; // reimbursement, packet sent
const VALUATION = "clm-023"; // total loss, valuation
const OPEN = (id: string): string =>
  `/?tenant=sahra#/broker-motorclaims/claims/${id}`;

/** No sideways scroll: the page is not wider than the window. */
const noSidewaysScroll = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - window.innerWidth);
  expect(over).toBeLessThanOrEqual(1);
};

/** Opens the claim page as the principal broker (the specs start as HR,
 * who has no motor claims page). */
async function openAsBroker(page: Page, id: string): Promise<void> {
  await page.goto(OPEN(id));
  await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
  await page.reload();
}

/** Hide amounts: a button in the top bar on a laptop, a menu item under
 * the avatar on a phone. */
async function hideAmounts(page: Page): Promise<void> {
  const bar = page.getByRole("button", { name: "Hide amounts" });
  if (await bar.first().isVisible()) {
    await bar.first().click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: /Hide amounts/ }).click();
}

const MONEY = /\d{1,3},\d{3}\.\d{2}/;

test("cash reimbursement: blocked until every document is in, then sent",
  async ({ page }) => {
    await openAsBroker(page, NEEDS_DOCS);
    await expect(page.getByRole("heading", { level: 2,
      name: "Cash reimbursement" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.getByText("Demo: the claims desk")).toBeVisible();
    await expect(page.locator("[data-reimb-state]")).toHaveText(
      "Documents needed");
    await expect(page.locator("[data-reimb-next]")).toContainText(
      "claims officer collects the missing documents");
    const send = page.locator("[data-reimb-submit]");
    await expect(send).toBeDisabled();
    await expect(page.getByText("2 of 6 documents still missing"))
      .toBeVisible();
    await page.getByRole("button", {
      name: "Yes, the insurer agreed first" }).click();
    for (let i = 0; i < 2; i++) {
      await expect(send).toBeDisabled();
      await page.getByRole("button", { name: "Mark received" }).first()
        .click();
    }
    await expect(page.getByText("All 6 documents are in")).toBeVisible();
    await expect(page.locator("[data-reimb-state]")).toHaveText(
      "Documents complete");
    await expect(send).toBeEnabled();
    await noSidewaysScroll(page);
    await send.click();
    await expect(page.locator("[data-reimb-state]")).toHaveText(
      "Packet sent");
    await expect(page.locator("[data-reimb-ref]")).toContainText(
      "PKT-0018-01");
    await expect(page.locator("[data-reimb-next]")).toContainText(
      "Waiting for the insurer");
    await expect(page.getByRole("button", {
      name: "Download the packet (PDF)" })).toBeVisible();
    // The insurer's answer is its own step.
    await page.getByRole("button", { name: "Insurer paid" }).click();
    await expect(page.locator("[data-reimb-state]")).toHaveText("Paid");
    await noSidewaysScroll(page);
  });

test("cash reimbursement: a claim already sent opens at packet sent",
  async ({ page }) => {
    await openAsBroker(page, SENT);
    await expect(page.locator("[data-reimb-state]")).toHaveText(
      "Packet sent");
    await expect(page.locator("[data-reimb-ref]")).toContainText(/PKT-/);
    await noSidewaysScroll(page);
  });

test("cash reimbursement: Hide amounts masks the claimed amount",
  async ({ page }) => {
    await openAsBroker(page, NEEDS_DOCS);
    const screen = page.locator("[data-broker-reimburse]");
    await expect(screen).toContainText(/AED\s?[\d,]+\.\d{2}/);
    await hideAmounts(page);
    await expect(screen).not.toContainText(MONEY);
  });

test("total loss: every step of the payout, then settle makes the lead",
  async ({ page }) => {
    await openAsBroker(page, VALUATION);
    await expect(page.getByRole("heading", { level: 2,
      name: "Total loss" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
    await expect(page.locator("[data-tl-state]")).toHaveText("Valuation");
    const steps = page.locator("[data-tl-steps] li");
    await expect(steps).toHaveCount(4);
    await expect(steps.first()).toContainText("Insured value");
    await expect(steps.last()).toContainText("Payout");
    await expect(steps.last()).toContainText(/AED\s?[\d,]+\.\d{2}/);
    const settle = page.locator("[data-tl-settle]");
    await expect(settle).toBeDisabled();
    for (let i = 0; i < 2; i++) {
      await page.getByRole("button", { name: "Mark done" }).first()
        .click();
    }
    await expect(page.locator("[data-tl-state]")).toHaveText("Checklist");
    await expect(settle).toBeEnabled();
    await noSidewaysScroll(page);
    await settle.click();
    await expect(page.locator("[data-tl-state]")).toHaveText("Settled");
    await expect(page.locator("[data-tl-lead]")).toContainText(
      "high priority lead");
    await expect(page.getByText("Insure the replacement for"))
      .toBeVisible();
    await page.getByRole("button", { name: "Close the claim" }).click();
    await expect(page.locator("[data-tl-state]")).toHaveText("Closed");
    await noSidewaysScroll(page);
  });

test("total loss: Hide amounts masks the payout steps", async ({ page }) => {
  await openAsBroker(page, VALUATION);
  const calc = page.locator("[data-tl-steps]");
  await expect(calc).toContainText(MONEY);
  await hideAmounts(page);
  await expect(calc).not.toContainText(MONEY);
});

test("the bank never shows these screens", async ({ page }) => {
  await page.goto(`/?tenant=zarqan#/broker-motorclaims/claims/${NEEDS_DOCS}`);
  await expect(page.locator("[data-broker-reimburse]")).toHaveCount(0);
  await expect(page.locator("[data-broker-total-loss]")).toHaveCount(0);
  await expect(page.getByRole("heading", {
    name: /Cash reimbursement|Total loss/ })).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Motor claims/ }))
    .toHaveCount(0);
});
