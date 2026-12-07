import { expect, test } from "@playwright/test";

/**
 * The company a page opens when the address names none (F0c).
 *
 * The deployed app opens the insurance broker. The existing suite was
 * written against the bank, so the e2e build pins the bank in one place
 * (scripts/e2e-company.mjs) unless E2E_COMPANY=broker. This spec checks
 * the build is what the run says it is: pinned to the bank, `/` opens
 * Zarqan Demo Bank; as deployed (E2E_COMPANY=broker), `/` opens Sahra
 * Demo Insurance Brokers and never the bank. Either way the other
 * company is one `?tenant=` away.
 */
const AS_DEPLOYED = process.env["E2E_COMPANY"] === "broker";
const BROKER = "Sahra Demo Insurance Brokers";
const BANK = "Zarqan Demo Bank";

const body = (page: import("@playwright/test").Page) =>
  page.evaluate(() => document.body.innerText);

test(`a page with no ?tenant opens ${
  AS_DEPLOYED ? "the broker" : "the pinned bank"}`, async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("main")).toBeVisible();
  const text = await body(page);
  expect(text).toContain(AS_DEPLOYED ? BROKER : BANK);
  expect(text).not.toContain(AS_DEPLOYED ? BANK : BROKER);
});

test("each company stays one link away", async ({ page }) => {
  for (const [id, name, other] of [["sahra", BROKER, BANK],
    ["zarqan", BANK, BROKER]] as const) {
    await page.goto(`/?tenant=${id}`);
    await expect(page.locator("main")).toBeVisible();
    const text = await body(page);
    expect(text).toContain(name);
    expect(text).not.toContain(other);
  }
});
