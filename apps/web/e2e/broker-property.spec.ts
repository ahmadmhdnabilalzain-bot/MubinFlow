import { expect, test, type Page } from "@playwright/test";

/* PL2: company property. A company asks for a property quotation, the
 * manager builds it across Demo insurers, shares it, the company
 * accepts, the broker binds and issues, and the premium is invoiced.
 * The company starts a claim and sees its seeded policy first. Broker
 * company only; desktop and phone. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const BROKER = "/?tenant=sahra";
const store = (word: string) => ({ storageState: { cookies: [],
  origins: [{ origin: ORIGIN, localStorage: [
    { name: "opening", value: "seen" },
    { name: "signedIn", value: word }] }] } });
const CO = "client:cli-001~ctc-001-hr";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });

/** Another seat in the same tab: the story is kept in the session. */
async function as(page: Page, word: string, hash: string): Promise<void> {
  if (page.url() === "about:blank") await page.goto(BROKER);
  await page.evaluate((w) => localStorage.setItem("signedIn", w), word);
  await page.goto(`${BROKER}${hash}`);
  await page.reload();
}

test.use(store(CO));

test("the company sees its property, asks, accepts, pays and claims",
  async ({ page }) => {
    await page.goto(`${BROKER}#/client/property`);
    await expect(h1(page)).toHaveText("Property");
    await expect(page.getByTestId("company-property-policy").first())
      .toContainText("Warehouse A");
    // Ask for a quotation inside the company's app.
    await page.goto(`${BROKER}#/client/request/property`);
    await page.getByTestId("line").selectOption("factory");
    await page.getByTestId("detail").fill("Warehouse for general goods");
    await page.getByRole("button", { name: new RegExp("Use this sample: " +
      "Sample: location and asset schedule") }).click();
    await expect(page.getByTestId("location")).toHaveCount(3);
    await expect(page.getByText(/Warehouse 14 has no sum insured/))
      .toBeVisible();
    await page.getByTestId("cover-mb").uncheck();
    await page.getByTestId("gross").fill("2000000");
    await page.getByTestId("send-request").click();
    await expect(page.getByTestId("quote-done")).toBeVisible();
    // The manager sees the request and builds the quotation.
    await as(page, "manager", "#/broker-property");
    await expect(page.getByTestId("property-requests")).toContainText(
      "Harbour Demo Logistics LLC");
    await page.getByRole("button", { name: "Prepare the quotation" })
      .first().click();
    const add = page.getByRole("button", { name: "Add to the quotation" });
    for (let i = 0; i < 3; i++) await add.first().click();
    await expect(page.getByTestId("chosen").locator("tbody tr"))
      .toHaveCount(3);
    await expect(page.getByTestId("survey")).toContainText(
      "Survey required");
    await page.getByRole("button", { name: "Issue the quotation" }).click();
    await page.getByTestId("share").click();
    const hash = new URL(page.url()).hash;
    // The company accepts (never "approve").
    await as(page, CO, "#/client/property");
    await page.getByTestId("accept").first().click();
    await expect(page.getByText(/You accepted on/).first()).toBeVisible();
    // Bind and issue; the invoice is in the premium book.
    await as(page, "manager", hash);
    await page.getByTestId("place").click();
    await page.getByRole("button", { name: /cover note/ }).click();
    await page.getByTestId("issue-policy").click();
    await expect(page.getByTestId("bind")).toContainText("PN-PRP-2026-");
    await expect(page.getByTestId("bind")).toContainText("INV-2026-");
    await expect(page.getByTestId("bind")).toContainText(
      "Commission on the insurer's statement");
    await page.goto(`${BROKER}#/bkprem/premiums`);
    await expect(page.getByText("Company property").first()).toBeVisible();
    // The company pays and starts a claim.
    await as(page, CO, "#/client/property");
    await page.getByTestId("pay-premium").click();
    await expect(page.getByText(/Paid on/).first()).toBeVisible();
    await page.getByRole("button", { name: "Add a sample photo" }).click();
    await page.getByTestId("claim-what").fill("Water came through the " +
      "roof onto stock");
    await page.getByTestId("send-claim").click();
    await expect(page.getByTestId("claim-msg")).toContainText("was sent");
    await expect(page.getByTestId("company-property-claims"))
      .toContainText("Reported");
  });

test("a change shows its pro-rata charge and reaches the staff page",
  async ({ page }) => {
    await page.goto(`${BROKER}#/client/property`);
    await page.getByTestId("change-form").getByLabel("Name of the new " +
      "location").fill("Warehouse B");
    await page.getByTestId("change-form").getByLabel("Area").fill("Jebel " +
      "Ali");
    await page.getByTestId("change-form").getByLabel("New stock, in AED")
      .fill("2000000");
    await expect(page.getByTestId("change-preview")).toContainText(
      "5% VAT");
    await page.getByTestId("send-change").click();
    await expect(page.getByTestId("company-property-changes"))
      .toContainText("Requested");
    await as(page, "manager", "#/broker-property/p/ppol-001");
    await expect(page.getByTestId("policy-changes")).toContainText(
      "Requested by Rashid Karim".replace("Rashid Karim", "Noura Al Ketbi"));
  });

test("existing policies show in Client 360 and the renewal windows",
  async ({ page }) => {
    await as(page, "manager", "#/broker/renewals");
    await expect(page.getByTestId("property-renewals")).toContainText(
      "Harbour Demo Logistics LLC");
    await expect(page.getByTestId("property-renewals")).toContainText(
      "45-day renewal reminder");
    await page.goto(`${BROKER}#/broker/clients/cli-001`);
    await expect(page.getByTestId("client-property")).toContainText(
      "PN-PRP-2025-0001");
  });

test.describe("the public page", () => {
  test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
    localStorage: [{ name: "opening", value: "seen" }] }] } });
  test("opens with no sign-in", async ({ page }) => {
    await page.goto(`${BROKER}#/get-quote/property`);
    await expect(h1(page)).toContainText("company property");
  });
});
