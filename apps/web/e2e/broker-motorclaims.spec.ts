import { expect, test, type Page } from "@playwright/test";
import { findMoney } from "../src/ui/moneyScan";

/**
 * Broker motor claims, intake and garage repair (W13a): the claims
 * list, a claim's page with the policy rules banner, the guided intake
 * (sample police report read and confirmed, six photos), routing on
 * submit, the garage choice and the repair tracker with its simulated
 * WhatsApp updates. Opened as the broker seats that may see it, at
 * desktop and phone size; a seat that may not is refused, and the bank
 * company never shows the pages.
 */
test.use({ actionTimeout: 20_000 });

const HOME = "/?tenant=sahra";
const LIST = `${HOME}#/broker-motorclaims/claims`;

async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

/** Hide amounts: in the bar, or in the phone's account menu. */
async function hideAmounts(page: Page, phone: boolean): Promise<void> {
  if (!phone) {
    await page.getByRole("button", { name: "Hide amounts" }).first()
      .click();
    return;
  }
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemcheckbox", { name: "Hide amounts" }).click();
  await page.keyboard.press("Escape");
}

async function noSideways(page: Page): Promise<void> {
  const w = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    view: document.documentElement.clientWidth }));
  expect(w.scroll).toBeLessThanOrEqual(w.view);
}

test("the claims list opens as the principal broker, with a figure",
  async ({ page }, info) => {
    await page.goto(LIST);
    await pickRole(page, /^Principal broker/);
    await expect(page.getByRole("heading", { level: 1,
      name: "Motor claims" })).toBeVisible();
    await expect(page.getByText(/Demo: police report, garages/))
      .toBeVisible();
    await expect(page.getByText(/AED/).first()).toBeVisible();
    await noSideways(page);
    // Hide amounts masks every money figure on the page.
    await hideAmounts(page, info.project.name === "phone");
    expect(findMoney((await page.locator("main").textContent()) ?? ""))
      .toEqual([]);
  });

test("an open claim: banner, report, photos, submit, garage, tracker",
  async ({ page }, info) => {
    test.setTimeout(180_000);
    await page.goto(`${HOME}#/broker-motorclaims/intake`);
    await pickRole(page, /^Principal broker/);
    await page.getByRole("button", { name: /^[A-Z]{2,4}-\d{4}-/ }).first()
      .click();
    // The policy rules show before the claim is started.
    await expect(page.getByRole("heading", { level: 2,
      name: "What your policy says" })).toBeVisible();
    await page.getByRole("button", { name: "Start the claim" }).click();
    // Report: read, then confirm each of the four fields.
    await expect(page.getByRole("button", { name: "Submit the claim" }))
      .toBeDisabled();
    await page.getByRole("button", { name: "Read the sample report" })
      .click();
    await expect(page.getByLabel("Sample police report")).toBeVisible();
    for (const f of ["accident date", "report number", "plate",
      "fault slip colour"]) {
      await page.getByRole("button", { name: `Confirm ${f}` }).click();
    }
    await expect(page.getByText("Every field is confirmed.")).toBeVisible();
    // Photos: the form says which are still missing.
    await expect(page.getByText(/Still missing: /)).toBeVisible();
    for (let i = 0; i < 6; i++) {
      await page.getByRole("button", { name: "Add photo" }).first().click();
    }
    await expect(page.getByText("All six photos are in.")).toBeVisible();
    await page.getByLabel("Repair my car").check();
    await noSideways(page);
    await page.getByRole("button", { name: "Submit the claim" }).click();
    // Routed to the garage repair: the page, garages, tracker.
    await expect(page.getByRole("heading", { level: 2,
      name: "Where this claim goes" })).toBeVisible();
    await expect(page.getByText("Garage repair").first()).toBeVisible();
    await page.getByRole("button", { name: "Choose this garage" }).first()
      .click();
    await page.getByRole("button", { name: "Ask for a recovery truck" })
      .click();
    await expect(page.getByText(/Recovery truck asked for at/)).toBeVisible();
    await page.getByRole("button", { name: "Move to \"Surveyor inspection\"" })
      .click();
    await expect(page.getByText(/The surveyor is inspecting your car/)
      .first()).toBeVisible();
    await expect(page.getByRole("heading", { level: 2,
      name: "Messages sent" })).toBeVisible();
    await noSideways(page);
    // Every step left an audit line.
    await page.goto(`${HOME}#/reports/audit`);
    await expect(page.getByText(/moved claim MC-0001/).first())
      .toBeVisible();
    info.annotations.push({ type: "size", description: info.project.name });
  });

test("a claim of the data set opens with its tracker", async ({ page }) => {
  await page.goto(LIST);
  await pickRole(page, /^Principal broker/);
  await page.getByRole("link", { name: /CLM-2026-0001/ }).first().click();
  await expect(page.getByRole("heading", { level: 1,
    name: /Motor claim CLM-2026-0001/ })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2,
    name: "What your policy says" })).toBeVisible();
  await expect(page.getByRole("heading", { level: 2,
    name: "Repair progress" })).toBeVisible();
  await noSideways(page);
});

test("seats that may not: HR and IT are refused", async ({ page }) => {
  await page.goto(LIST);
  for (const seat of [/^HR/, /^IT/]) {
    await pickRole(page, seat);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByRole("heading", { level: 1,
      name: "Motor claims" })).toHaveCount(0);
    await page.goto(LIST);
    await expect(page.getByRole("heading", { level: 1,
      name: "Motor claims" })).toHaveCount(0);
    await expect(page.getByText(/Demo: police report, garages/))
      .toHaveCount(0);
  }
});

test("the bank company never shows the pages or the link", async ({
  page }) => {
  await page.goto("/?tenant=zarqan#/broker-motorclaims/claims");
  await expect(page.getByRole("heading", { level: 1,
    name: "Motor claims" })).toHaveCount(0);
  await page.goto("/?tenant=zarqan#/");
  await expect(page.getByRole("link", { name: "Motor claims" }))
    .toHaveCount(0);
});
