import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";

/**
 * FX11, the three AW15 findings, on the broker company: 1) a signed-in
 * client's "Get a new quote" opens a quote choice, prefilled with their
 * details; 2) signing out of the customer app (and opening any
 * `#/client` address signed out) shows the start screen, never the
 * staff list; 3) an online health buyer has the assistant.
 */
const BROKER = "/?tenant=sahra";
const FAISAL = "cli-053";
const STAFF_ONLY = /Principal broker|Grade \d+/;

async function asClient(page: Page, path = ""): Promise<void> {
  await page.addInitScript((id) => localStorage.setItem("signedIn",
    `client:${id}`), FAISAL);
  await page.goto(`${BROKER}#/client${path}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const onStartScreen = async (page: Page): Promise<void> => {
  await expect(page.getByRole("heading", { level: 1,
    name: "Sahra Demo Insurance Brokers" })).toBeVisible();
  await expect(page.getByRole("button", { name: /I work at the brokerage/ }))
    .toBeVisible();
  await expect(page.locator("body")).not.toContainText(STAFF_ONLY);
};

test("Get a new quote opens the motor or health choice, prefilled",
  async ({ page }) => {
    await asClient(page);
    await page.getByRole("link", { name: /Get a new quote/ }).click();
    await expect(page.getByRole("heading", { name: "Get a new quote" }))
      .toBeVisible();
    await expect(page.locator("body")).not.toContainText(
      "This page is not part of your account");
    await expect(page.getByRole("link", { name: /Motor quote/ }))
      .toBeVisible();
    await page.getByRole("link", { name: /Motor quote/ }).click();
    await expect(page.getByLabel("Full name")).toHaveValue("Faisal Barakat");
    await expect(page.getByLabel("Email")).toHaveValue(/@/);
    await expect(page.getByRole("link", { name: "Back to my account" }))
      .toBeVisible();
    await page.getByRole("link", { name: "Back to my account" }).click();
    await expect(page.getByRole("heading", { name: /Welcome, Faisal/ }))
      .toBeVisible();
    await page.getByRole("link", { name: /Get a new quote/ }).click();
    await page.getByRole("link", { name: /Health quote/ }).click();
    await expect(page.getByLabel("Your name")).toHaveValue("Faisal Barakat");
  });

test("the quote page is not a back door: a staff page still refuses",
  async ({ page }) => {
    await asClient(page);
    await page.evaluate(() => { location.hash = "#/get-quote/nonsense"; });
    await expect(page.getByRole("heading",
      { name: "This page is not part of your account" })).toBeVisible();
    await expect(page.locator("body")).not.toContainText(STAFF_ONLY);
  });

test("Sign out of the customer app returns to the three doors",
  async ({ page }) => {
    await asClient(page);
    await page.getByRole("button", { name: "Sign out" }).click();
    await onStartScreen(page);
    expect(page.url()).not.toContain("#/client");
    expect(await page.evaluate(() => localStorage.getItem("signedIn")))
      .toBeNull();
  });

test("a signed-out visitor at any #/client address sees the start screen",
  async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem("signedIn"));
    for (const path of ["", "/cover", "/claims", "/payments", "/get-quote"]) {
      await page.goto(`${BROKER}#/client${path}`);
      await page.reload();
      await onStartScreen(page);
    }
    // The staff door still reaches the staff list, on purpose.
    await pastStart(page, /Sign in as Yousef/);
    await expect(page.getByRole("button", { name: /Sign in as Yousef/ }))
      .toBeVisible();
  });

test("an online health buyer has the Ask button and the Home tile works",
  async ({ page }) => {
    await page.goto(`${BROKER}#/get-quote/health`);
    await page.getByLabel("Your name").fill("Omar Demo");
    await page.getByLabel("Email").fill("omar@example.test");
    await page.getByLabel("Phone").fill("+971 50 555 0188");
    const me = page.locator('[data-person="p1"]');
    await me.getByLabel("Date of birth").fill("1986-03-12");
    await me.getByLabel("Gender").selectOption("male");
    await page.getByLabel("Nationality group").selectOption("arab");
    await page.getByLabel("Your monthly salary").selectOption("middle");
    await page.getByRole("button", { name: "See plans" }).click();
    await page.getByRole("button", { name: "Choose this plan" }).first()
      .click();
    for (const q of ["treated", "regular", "pregnant", "planned",
      "declined"]) {
      await page.locator(`[data-question="${q}"]`).getByLabel("No").check();
    }
    await page.getByRole("button", { name: "Review and pay" }).click();
    await page.getByRole("button", { name: /Pay AED/ }).click();
    await page.getByRole("button", { name: "Set up your app" }).click();
    await page.getByLabel("Password", { exact: true }).fill("demo-pass-1");
    await page.getByLabel("Type it again").fill("demo-pass-1");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel(/code/i).fill("482913");
    await page.getByRole("button", { name: /Finish/ }).click();
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.getByTestId("ask-open")).toBeVisible();
    // The Home tile opens the same panel.
    await page.getByRole("link", { name: /Ask the assistant/ }).click();
    const panel = page.getByTestId("ask-panel");
    await expect(panel).toBeVisible();
    await page.getByRole("textbox", { name: "Type a question" })
      .fill("who is covered on my policy");
    await page.getByRole("button", { name: "Send" }).click();
    await expect(panel).toContainText("Omar Demo");
    await expect(panel).not.toContainText(/Barakat|Aziz|Farouk/);
  });
