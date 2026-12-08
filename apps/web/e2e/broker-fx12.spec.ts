import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/**
 * FX12: a company's message reaches staff, and the reply comes back.
 * Noura (the company's HR contact) writes in the client app; the
 * principal broker finds it on Client 360 > Client messages, on the
 * staff Messages list and as a task for the account handler; a staff
 * reply is in the company thread. Also: "Take a photo" is 44 px high.
 */
const ORIGIN = process.env["E2E_BASE_URL"] ?? "http://localhost:4173";
const BROKER = "/?tenant=sahra";
const HR = "client:cli-001~ctc-001-hr";
const WORDS = "Please confirm the new van for the fleet. Demo.";
const REPLY = "The van is added from today. Demo reply.";
test.use({ storageState: { cookies: [], origins: [{ origin: ORIGIN,
  localStorage: [{ name: "opening", value: "seen" },
    { name: "signedIn", value: HR }] }] } });

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

async function signInAsStaff(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Sign out" }).click();
  await pastStart(page, /Yousef Al Hammadi/);
  await page.getByRole("button", { name: /Yousef Al Hammadi/ }).click();
}

async function companyWrites(page: Page): Promise<void> {
  await page.goto(`${BROKER}#/client/messages`);
  await page.getByLabel("Write to your account handler").fill(WORDS);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.locator("main")).toContainText(WORDS);
}

test("the company's message is on the staff timeline, list and tasks",
  async ({ page }) => {
    await companyWrites(page);
    await signInAsStaff(page);
    await go(page, "#/broker-comms/client/cli-001");
    await expect(page.locator("main")).toContainText(WORDS);
    await expect(page.locator("main")).toContainText("From client");
    await go(page, "#/broker-comms/client");
    await expect(page.locator("main")).toContainText(
      "Please confirm the new van");
    await go(page, "#/crm/activities");
    await expect(page.locator("main")).toContainText(
      "Reply to Noura Al Ketbi");
  });

test("a staff reply comes back into the company thread",
  async ({ page }) => {
    await companyWrites(page);
    await signInAsStaff(page);
    await go(page, "#/broker-comms/client/cli-001");
    await page.getByLabel("Start from a template")
      .selectOption({ label: "Write your own" });
    await page.getByRole("textbox", { name: "Message" }).fill(REPLY);
    await page.getByRole("button", { name: "Send (simulated)" }).click();
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitem", { name: "Switch view" }).click();
    await page.getByRole("button", { name: /I am a company/ }).click();
    await page.getByRole("button", { name: /Noura Al Ketbi/ }).click();
    await go(page, "#/client/messages");
    await expect(page.locator("main")).toContainText(WORDS);
    await expect(page.locator("main")).toContainText(REPLY);
  });

test.describe("the public fleet form", () => {
  test.use({ storageState: { cookies: [], origins: [] } });
  test("Take a photo is 44 px high", async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("opening", "seen"));
    await page.goto(`${BROKER}#/get-quote/fleet`);
    const photo = page.getByRole("button", { name: "Take a photo" })
      .first();
    await expect(photo).toBeVisible();
    const box = await photo.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  });
});
