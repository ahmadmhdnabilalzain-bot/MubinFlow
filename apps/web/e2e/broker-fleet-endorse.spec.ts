import { expect, test, type Page } from "@playwright/test";

/**
 * Fleet endorsements (broker edition): add a vehicle, record the
 * insurer's confirmation, raise the charge, and the invoice shows in the
 * premium book. Also the discount rule line, the expired-registration
 * chip, a certificate per vehicle and the renewal quotation.
 */
const BROKER = "/?tenant=sahra";
const FLEET = `${BROKER}#/broker-fleets/company%3Acli-001`;

async function signInAs(page: Page, seat: string): Promise<void> {
  await page.goto(`${BROKER}#/`);
  await page.evaluate((s) => localStorage.setItem("signedIn", s), seat);
  await page.reload();
}

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth -
    document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(1);
};

test("add a vehicle, confirm, raise the charge: invoice in the book",
  async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await signInAs(page, "gm");
    await page.goto(FLEET);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/Discount rule: 2 vehicles: 5% off/))
      .toBeVisible();
    await expect(page.getByText(/Registration expired on/).first())
      .toBeVisible();
    await page.getByRole("button", { name: "Add a vehicle" }).click();
    await page.getByRole("button", { name: /SAMPLE registration card/ })
      .click();
    await expect(page.getByTestId("fl-preview")).toBeVisible();
    await page.getByRole("button", { name: "Record the endorsement" })
      .click();
    const row = page.getByTestId("fl-endorsement").first();
    await expect(row).toContainText("Requested");
    await row.getByRole("button", { name: "Why this figure" }).click();
    await expect(page.getByText(/Multi-car discount taken off/))
      .toBeVisible();
    await page.keyboard.press("Escape");
    await row.getByRole("button", { name: "Send to the insurer" }).click();
    await row.getByRole("button", { name: /insurer's confirmation/ })
      .click();
    await row.getByRole("button", { name: "Raise the charge" }).click();
    const invoice = row.locator('a[href^="#/bkprem/invoice/"]');
    await expect(invoice).toBeVisible();
    const no = (await invoice.innerText()).trim();
    expect(no).toMatch(/^INV-2026-\d+$/);
    await page.goto(`${BROKER}#/bkprem/premiums`);
    await expect(page.getByRole("heading", { level: 1,
      name: /^Premiums$/ })).toBeVisible();
    await expect(page.getByText(no).first()).toBeVisible();
    expect(errors).toEqual([]);
  });

test("remove a vehicle raises a credit note", async ({ page }) => {
  await signInAs(page, "gm");
  await page.goto(FLEET);
  await page.getByRole("button", { name: "Remove a vehicle" }).click();
  await page.getByLabel("Choose the vehicle to remove")
    .selectOption({ index: 1 });
  await expect(page.getByTestId("fl-credit")).toBeVisible();
  await page.getByRole("button", { name: "Record the endorsement" })
    .click();
  const row = page.getByTestId("fl-endorsement").first();
  await row.getByRole("button", { name: "Send to the insurer" }).click();
  await row.getByRole("button", { name: /insurer's confirmation/ })
    .click();
  await row.getByRole("button", { name: "Raise the credit note" }).click();
  await expect(row.locator('a[href^="#/bkprem/invoice/"]'))
    .toContainText(/^CN-2026-/);
});

test("a vehicle has a SAMPLE certificate; renewal opens a quotation",
  async ({ page }) => {
    await signInAs(page, "gm");
    await page.goto(FLEET);
    await page.getByRole("button", { name: "Certificate" }).first()
      .click();
    await expect(page.getByText("SAMPLE - fictional").first())
      .toBeVisible();
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Start fleet renewal" })
      .click();
    await expect(page.getByText(/is a draft with the multi-car/))
      .toBeVisible();
    await expect(page.getByText(/reviews the draft, issues it/))
      .toBeVisible();
    await noSideways(page);
  });
