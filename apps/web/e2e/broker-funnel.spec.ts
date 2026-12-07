import { expect, test, type Page } from "@playwright/test";

/**
 * The public quote journey (broker edition, PF1): a prospect opens a
 * link with no account, adds the car's papers (SAMPLE files), sees the
 * Demo panel's quotes, chooses one, pays (Demo: nothing is charged),
 * gets the policy, and in the client app sees it. The desk's side is
 * checked in the same story. The broker company is `?tenant=sahra`;
 * the bank (`?tenant=zarqan`) has no such link.
 */
const BROKER = "/?tenant=sahra";
const OPEN = `${BROKER}#/get-quote/motor`;

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

async function visitor(page: Page): Promise<void> {
  await page.addInitScript(() => localStorage.removeItem("signedIn"));
}

const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

async function aboutYou(page: Page): Promise<void> {
  await h1(page, "About you");
  await page.getByLabel("Full name").fill("Mariam Al Demo");
  await page.getByLabel("Mobile number").fill("050 123 4567");
  await page.getByLabel("Email").fill("mariam@demo.example");
  await page.getByRole("button", { name: "Continue" }).click();
}

async function yourCar(page: Page): Promise<void> {
  await h1(page, "Your car");
  await page.getByRole("button", { name: /Upload registration card/ })
    .click();
  await page.getByRole("button", { name: /Upload test certificate/ })
    .click();
  await expect(page.getByLabel("Make")).toHaveValue("Toyota");
  await expect(page.getByLabel("Chassis number")).toHaveValue(
    "SMP9C2L3R4N5T6V70");
  await page.getByLabel("Date of birth").fill("1990-05-14");
  await page.getByLabel("Licence issue date").fill("2010-06-01");
  await page.getByLabel("Years without a claim").fill("3");
  await page.getByRole("button", { name: "Continue" }).click();
}

test.describe("the journey", () => {
  test("link, papers, quotes, pay, policy, app", async ({ page }) => {
    await visitor(page);
    await page.goto(OPEN);
    await aboutYou(page);
    await yourCar(page);
    await h1(page, "Your quotes");
    const cards = page.locator("li[data-insurer]");
    expect(await cards.count()).toBeGreaterThanOrEqual(2);
    await expect(page.getByText("Lowest price")).toBeVisible();
    await noSideways(page);
    // Toggling an extra changes the total.
    const first = cards.first();
    const before = await first.locator("span[aria-label]").first()
      .textContent();
    await first.getByRole("checkbox").first().check();
    await expect(first.locator("span[aria-label]").first())
      .not.toHaveText(before ?? "");
    await first.getByRole("button", { name: /Choose this quote/ }).click();
    await h1(page, "Review and pay");
    await expect(page.getByText("Registration card, front and back"))
      .toBeVisible();
    await page.getByRole("button", { name: /Pay by card/ }).first().click();
    await page.getByRole("button", { name: /^Pay AED/ }).click();
    await expect(page.getByText("Tick that you have read")).toBeVisible();
    await page.getByLabel("I have read the terms").check();
    await page.getByRole("button", { name: /^Pay AED/ }).click();
    await h1(page, "Your policy is issued");
    await expect(page.getByTestId("policy-no")).toHaveText(
      /^PN-MOT-2026-F0001$/);
    await noSideways(page);
    // Reload keeps the policy on screen.
    await page.reload();
    await h1(page, "Your policy is issued");
    await page.getByRole("button", { name: "Set up your app" }).click();
    await page.getByLabel("Password", { exact: true }).fill("demo-pass-1");
    await page.getByLabel("Type it again").fill("demo-pass-1");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel("Code").fill("482913");
    await page.getByRole("button", { name: "Finish set-up" }).click();
    await page.getByRole("button", { name: "Sign in to the app" }).click();
    await page.goto(`${BROKER}#/client/cover`);
    await expect(page.getByText("PN-MOT-2026-F0001").first()).toBeVisible();
  });

  test("a wrong chassis number is named, ages are checked", async ({
    page }) => {
    await visitor(page);
    await page.goto(OPEN);
    await aboutYou(page);
    await h1(page, "Your car");
    await page.getByLabel("Chassis number").fill("ABC123");
    await page.getByLabel("Date of birth").fill("2015-01-01");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByText(/17 letters and digits/).first())
      .toBeVisible();
    await expect(page.getByText(/must be 18 to/)).toBeVisible();
    await page.getByRole("button", { name: "Back", exact: true }).click();
    await h1(page, "About you");
  });

  test("an unknown link says so; the bank has no such link", async ({
    page }) => {
    await visitor(page);
    await page.goto(`${BROKER}#/get-quote/qte_00000000000000000000000000000000`);
    await h1(page, "This link is not available");
    await page.goto("/?tenant=zarqan#/get-quote/motor");
    await h1(page, "This link is not available");
    await expect(page.getByText("Quick motor quote")).toHaveCount(0);
  });
});
