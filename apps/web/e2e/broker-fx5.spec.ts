import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/* FX5: the company app fixes from the AW12 walk. A request the company
 * sends reaches the staff Fleets page; the quick actions open the
 * company's own request forms with its details filled in; documents and
 * certificates are SAMPLE PDFs; registrations that ended are tagged;
 * "Switch view" lands a staff seat on its own Home. Broker company
 * only. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const BROKER = "/?tenant=sahra";
const store = (word: string) => ({ storageState: { cookies: [],
  origins: [{ origin: ORIGIN, localStorage: [
    { name: "opening", value: "seen" },
    { name: "signedIn", value: word }] }] } });
const HR = "client:cli-001~ctc-001-hr";
const OPS = "client:cli-001~ctc-001-ops";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

async function signInAsStaff(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Switch view" }).click();
  await pastStart(page, /Yousef Al Hammadi/);
  await page.getByRole("button", { name: /Yousef Al Hammadi/ }).click();
}

test.describe("vehicle requests reach the staff Fleets page", () => {
  test.use(store(OPS));

  test("add and remove show with steps, then a task exists",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/fleet`);
      await page.getByRole("button", { name: "Request to add a vehicle" })
        .click();
      await page.getByLabel("Make").fill("Nissan");
      await page.getByLabel("Model").fill("Urvan");
      await page.getByLabel("Year").fill("2026");
      await page.getByLabel("Value (AED)").fill("90000");
      await page.getByLabel("Plate").fill("DX B 7721");
      await page.getByRole("button", { name: "Send the request" }).click();
      await expect(page.getByTestId("fleet-requests"))
        .toContainText("DX B 7721");
      await page.getByRole("button", { name: "Request to remove a vehicle" })
        .click();
      await page.getByLabel("Vehicle to remove").selectOption({ index: 1 });
      await page.getByRole("button", { name: "Send the request" }).click();
      await expect(page.getByTestId("fleet-requests").locator("li"))
        .toHaveCount(2);
      await signInAsStaff(page);
      await go(page, "#/broker-fleets/company:cli-001");
      const rows = page.getByTestId("fl-endorsement");
      await expect(rows).toHaveCount(2);
      await expect(page.getByTestId("fl-by-company").first())
        .toContainText("Requested by the company (Rashid Karim)");
      const add = rows.filter({ hasText: "DX B 7721" });
      await add.getByRole("button", { name: "Send to the insurer" }).click();
      await expect(add).toContainText("Sent to the insurer");
      await go(page, "#/crm/activities");
      await expect(page.getByText("Add vehicle DX B 7721").first())
        .toBeVisible();
    });
});

test.describe("quick actions open the company's own forms", () => {
  test.use(store(HR));

  test("Quote a new fleet and Quote group medical, filled in",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client`);
      await page.getByRole("link", { name: /Quote a new fleet/ }).click();
      await expect(h1(page)).toHaveText(
        "Get a quotation for your company vehicles");
      await expect(page.getByText("This page is not part of your account"))
        .toHaveCount(0);
      await expect(page.getByLabel("Company name"))
        .toHaveValue("Harbour Demo Logistics LLC");
      await expect(page.getByLabel("Contact name"))
        .toHaveValue("Noura Al Ketbi");
      await go(page, "#/client");
      await page.getByRole("link", { name: /Quote group medical/ }).click();
      await expect(page.getByLabel("Company name"))
        .toHaveValue("Harbour Demo Logistics LLC");
      await page.getByRole("button", { name: "Use the sample file" })
        .click();
      await page.getByRole("button", { name: "Send the request" }).click();
      await expect(page.getByTestId("quote-done")).toContainText(
        "Your request is with us");
    });
});

test.describe("documents and certificates are SAMPLE PDFs", () => {
  test.use(store(HR));

  test("the licence and each policy document download a PDF",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/documents`);
      const buttons = page.getByRole("button", { name: /Open the sample/ });
      await expect(buttons.first()).toBeVisible();
      expect(await buttons.count()).toBeGreaterThanOrEqual(3);
      const got = page.waitForEvent("download");
      await buttons.first().click();
      const file = await got;
      expect(file.suggestedFilename()).toMatch(/\.pdf$/);
    });

  test("a vehicle certificate downloads a SAMPLE PDF", async ({ page }) => {
    await page.goto(`${BROKER}#/client/fleet`);
    await page.getByRole("button", { name: "Certificate of DX I 5035" })
      .click();
    await expect(page.getByTestId("vehicle-certificate"))
      .toContainText("SAMPLE");
    const got = page.waitForEvent("download");
    await page.getByRole("button", { name: /Open the sample certificate/ })
      .click();
    expect((await got).suggestedFilename()).toMatch(/\.sample\.pdf$/);
  });
});

test.describe("registrations that have ended are tagged", () => {
  test.use(store(OPS));

  test("Expired and Renew registration show on the fleet list",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/fleet`);
      const tags = page.getByTestId("reg-tag");
      await expect(tags.first()).toBeVisible();
      expect(await tags.count()).toBeGreaterThan(0);
      await expect(page.locator('[data-reg="expired"]').first())
        .toContainText("Expired");
    });
});

test.describe("switching view", () => {
  test.use(store(HR));

  test("a staff seat lands on its Home, not on a refused page",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/fleet`);
      await signInAsStaff(page);
      await expect(page.getByText("This page is not part of your account"))
        .toHaveCount(0);
      expect(page.url()).not.toContain("#/client");
    });
});

test("the company door says both contacts see the whole company",
  async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("opening", "seen");
      localStorage.removeItem("signedIn");
    });
    await page.goto(BROKER);
    await page.getByRole("button", { name: /I am a company/ }).click();
    await expect(page.getByTestId("company-roles-note"))
      .toContainText("Both contacts");
    await expect(page.getByText(/Sees the whole company/).first())
      .toBeVisible();
  });
