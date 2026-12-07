import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/* The corporate side of the broker edition (CO1): a company contact
 * signs in and sees only their company, asks for a joiner and a vehicle
 * change that the staff pages show, and a company asks for a group
 * medical quotation on the public page. Runs on the broker company
 * (`?tenant=sahra`); the bank shows none of it. */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const BROKER = "/?tenant=sahra";
const store = (word: string) => ({ storageState: { cookies: [],
  origins: [{ origin: ORIGIN, localStorage: [
    { name: "opening", value: "seen" },
    { name: "signedIn", value: word }] }] } });
const HR = "client:cli-001~ctc-001-hr";
const h1 = (page: Page) => page.getByRole("heading", { level: 1 });
const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);
const noSideways = async (page: Page) => {
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(wide).toBe(false);
};

/** Leaves the current seat and signs in as the principal broker; the
 * demo state of the session is kept (a reload would lose it). */
async function signInAsStaff(page: Page): Promise<void> {
  const out = page.getByRole("button", { name: "Sign out" });
  if (await out.count() > 0) await out.click();
  await pastStart(page, /Yousef Al Hammadi/);
  await page.getByRole("button", { name: /Yousef Al Hammadi/ }).click();
}

test.describe("sign-in", () => {
  test("lists company contacts apart from the clients", async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("opening", "seen");
      localStorage.removeItem("signedIn");
    });
    await page.goto(BROKER);
    await pastStart(page, /Noura Al Ketbi/);
    const group = page.getByTestId("company-contacts");
    await expect(group.getByRole("button")).toHaveCount(3);
    await expect(group).toContainText("Noura Al Ketbi");
    await expect(group).toContainText("Harbour Demo Logistics LLC");
    await group.getByRole("button", { name: /Noura Al Ketbi/ }).click();
    await expect(h1(page)).toHaveText("Welcome, Noura Al Ketbi");
  });
});

test.describe("the company contact", () => {
  test.use(store(HR));

  test("sees the overview of their own company only", async ({ page }) => {
    await page.goto(`${BROKER}#/client`);
    await expect(h1(page)).toHaveText("Welcome, Noura Al Ketbi");
    await expect(page.getByTestId("company-policy")).toHaveCount(2);
    await expect(page.getByText(/AED\s?[\d,]+\.\d\d/).first()).toBeVisible();
    await expect(page.getByText(/commission/i)).toHaveCount(0);
    await expect(page.getByText("Dunes Demo")).toHaveCount(0);
    await noSideways(page);
  });

  test("Hide amounts masks the money", async ({ page }) => {
    await page.goto(`${BROKER}#/client`);
    await page.getByRole("button", { name: "Hide amounts" }).click();
    await expect(page.getByText(/AED\s?[\d,]+\.\d\d/)).toHaveCount(0);
  });

  test("another company's policy and the staff pages are refused",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/cover/pol-gm-02`);
      await expect(h1(page)).toHaveText(
        "This page is not part of your account");
      await go(page, "#/broker-group-medical");
      await expect(h1(page)).toHaveText(
        "This page is not part of your account");
    });

  test("group medical lists members without private detail",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/members`);
      await expect(h1(page)).toHaveText("Group medical");
      await expect(page.getByTestId("member-list").locator("li").first())
        .toBeVisible();
      await expect(page.getByText(/784-/)).toHaveCount(0);
      await page.getByRole("button", { name: /E-card of Imran Younis/ })
        .click();
      await expect(page.getByTestId("member-card")).toContainText(
        "Imran Younis");
      await noSideways(page);
    });

  test("fleet shows plates and a sample certificate", async ({ page }) => {
    await page.goto(`${BROKER}#/client/fleet`);
    await expect(h1(page)).toHaveText("Fleet");
    await expect(page.getByTestId("fleet-list").locator("li"))
      .toHaveCount(20);
    await page.getByRole("button", { name: "Certificate of DX I 5035" })
      .click();
    await expect(page.getByTestId("vehicle-certificate"))
      .toContainText("DX I 5035");
  });

  test("claims show a count of staff medical claims, never the claims",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/claims`);
      await expect(page.getByTestId("medical-count")).toContainText(
        /staff medical claims?/);
    });

  test("a joiner request reaches the staff page, then a vehicle request",
    async ({ page }) => {
      await page.goto(`${BROKER}#/client/members`);
      await page.getByRole("button", { name: "Request a joiner" }).click();
      await page.getByLabel("Full name").fill("Samir Qadri");
      await page.getByLabel("Date of birth").fill("1990-05-05");
      await page.getByLabel("Emirates ID").fill("784-1990-1234567-1");
      await page.getByLabel("Visa ends").fill("2028-01-01");
      await page.getByLabel("Joining date").fill("2026-11-01");
      await page.getByRole("button", { name: "Send the request" }).click();
      await go(page, "#/client");
      await expect(page.getByTestId("company-requests"))
        .toContainText("Samir Qadri");
      await go(page, "#/client/fleet");
      await page.getByRole("button", { name: "Request to add a vehicle" })
        .click();
      await page.getByLabel("Make").fill("Nissan");
      await page.getByLabel("Model").fill("Urvan");
      await page.getByLabel("Year").fill("2026");
      await page.getByLabel("Value (AED)").fill("90000");
      await page.getByLabel("Plate").fill("DX A 9001");
      await page.getByRole("button", { name: "Send the request" }).click();
      await expect(page.getByTestId("fleet-requests"))
        .toContainText("DX A 9001");
      // The staff seat reads both, in the same session (hash changes
      // keep the demo state; a reload would lose it).
      await signInAsStaff(page);
      await go(page, "#/broker-group-medical/cli-001/endorsements");
      await expect(page.getByTestId("by-company").first())
        .toContainText("Requested by the company");
      await go(page, "#/broker-fleets/company:cli-001");
      await expect(page.getByTestId("company-fleet-requests"))
        .toContainText("DX A 9001");
    });
});

test.describe("the public group medical request", () => {
  test("creates an opportunity and a task for the handler",
    async ({ page }) => {
      await page.addInitScript(() => {
        localStorage.setItem("opening", "seen");
        localStorage.removeItem("signedIn");
      });
      await page.goto(`${BROKER}#/get-quote/group-medical`);
      await expect(h1(page)).toHaveText(
        "Get a quotation for your staff medical cover");
      await page.getByLabel("Company name").fill("Falcon Demo Cargo LLC");
      await page.getByRole("button", {
        name: "Use this sample: Sample: trade licence" }).click();
      await page.getByLabel("Contact name").fill("Hind Sabry");
      await page.getByLabel("Email").fill("hind@falcon.demo.example");
      await page.getByLabel("Phone").fill("+971 4 555 0100");
      await page.getByRole("button", { name: "Use the sample file" })
        .click();
      await expect(page.getByTestId("census-summary")).toContainText("8");
      await noSideways(page);
      await page.getByRole("button", { name: "Send the request" }).click();
      await expect(page.getByTestId("quote-done")).toContainText(
        "Your request is with us");
      await go(page, "#/");
      await signInAsStaff(page);
      await go(page, "#/crm/pipeline");
      await expect(page.getByText("Falcon Demo Cargo LLC").first())
        .toBeVisible();
    });

  test("the fleet page reads a vehicle list", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("opening", "seen"));
    await page.goto(`${BROKER}#/get-quote/fleet`);
    await page.getByRole("button", { name: "Use the sample file" }).click();
    await expect(page.getByTestId("vehicle-rows").locator("tbody tr"))
      .toHaveCount(6);
    await noSideways(page);
  });
});

test("the bank has no company contacts and no corporate page",
  async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("opening", "seen");
      localStorage.removeItem("signedIn");
    });
    await page.goto("/?tenant=zarqan");
    await expect(page.getByTestId("company-contacts")).toHaveCount(0);
    await page.goto("/?tenant=zarqan#/get-quote/fleet");
    await expect(page.getByText("Get a quotation for your company vehicles"))
      .toHaveCount(0);
  });
