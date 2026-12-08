import { expect, test, type Page } from "@playwright/test";

/**
 * The broker start screen: nobody signed in, no page in the address,
 * three doors; each door opens its dashboard; "Switch view" comes back.
 * The bank never shows it.
 */
const BROKER = "/?tenant=sahra";

async function fresh(page: Page, url = BROKER): Promise<void> {
  await page.addInitScript(() => localStorage.removeItem("signedIn"));
  await page.goto(url);
}

const noSideways = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth + 1);

const DOORS = [/I am a customer/, /I am a company/,
  /I work at the brokerage/];

test("nobody signed in: the start screen with three doors", async ({
  page }) => {
  await fresh(page);
  await expect(page.getByRole("heading", { level: 1,
    name: "Sahra Demo Insurance Brokers" })).toBeVisible();
  for (const d of DOORS) {
    await expect(page.getByRole("button", { name: d })).toBeVisible();
  }
  await expect(page.getByText("Demo: one set of data; each seat sees " +
    "what its role allows.")).toBeVisible();
  expect(await noSideways(page)).toBe(true);
});

test("the customer door opens the customer dashboard", async ({ page }) => {
  await fresh(page);
  await page.getByRole("button", { name: /I am a customer/ }).click();
  for (const n of ["Faisal Barakat", "Nadia Aziz", "Mazen Farouk"]) {
    await expect(page.getByRole("button", { name: new RegExp(n) }))
      .toBeVisible();
  }
  await expect(page.getByText("New visitor, no policy yet")).toBeVisible();
  expect(await noSideways(page)).toBe(true);
  await page.getByRole("button", { name: /Sign in as\s*Faisal Barakat/ })
    .click();
  await expect(page.getByRole("heading", { name: "Welcome, Faisal Barakat" }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Quick actions" }))
    .toBeVisible();
  await expect(page.getByText("Policies in force")).toBeVisible();
  expect(await noSideways(page)).toBe(true);
});

test("the company door opens the company dashboard", async ({ page }) => {
  await fresh(page);
  await page.getByRole("button", { name: /I am a company/ }).click();
  await expect(page.getByRole("heading", { name: "Which company?" }))
    .toBeVisible();
  await expect(page.getByText(/Harbour Demo Logistics LLC/).first())
    .toBeVisible();
  expect(await noSideways(page)).toBe(true);
  await page.getByRole("button", { name: /Sign in as\s*Noura Al Ketbi/ })
    .click();
  await expect(page.getByRole("heading", { name: "Welcome, Noura Al Ketbi" }))
    .toBeVisible();
  await expect(page.getByRole("heading", { name: "Quick actions" }))
    .toBeVisible();
  for (const n of ["Add a joiner", "Add a vehicle", "Pay",
    "Quote a new fleet", "Quote group medical"]) {
    await expect(page.getByText(n, { exact: true })).toBeVisible();
  }
  expect(await noSideways(page)).toBe(true);
  await page.getByRole("button", { name: "Switch view" }).click();
  await expect(page.getByRole("button", { name: /I am a company/ }))
    .toBeVisible();
});

test("the brokerage door opens the staff home", async ({ page }) => {
  await fresh(page);
  await page.getByRole("button", { name: /I work at the brokerage/ })
    .click();
  for (const n of ["Principal broker", "Sales team manager",
    "Account handler", "Finance officer", "Accountant",
    "HR"]) {
    await expect(page.getByText(n, { exact: true }).first()).toBeVisible();
  }
  await page.getByRole("button", { name: /Sign in as\s*Yousef/ }).click();
  await expect(page.getByRole("button", { name: /Signed in as/ }))
    .toBeVisible();
  expect(await noSideways(page)).toBe(true);
});

test("the full sign-in page stays reachable from the brokerage door",
  async ({ page }) => {
    await fresh(page);
    await page.getByRole("button", { name: /I work at the brokerage/ })
      .click();
    await page.getByRole("button", { name: "More sign-in options" }).click();
    await expect(page.getByRole("button",
      { name: /Sign in as\s*Jerome Castillo/ })).toBeVisible();
    await page.getByRole("button", { name: "Back to the start" }).click();
    await expect(page.getByRole("heading",
      { name: "Who works at the brokerage?" })).toBeVisible();
  });

test("Switch view returns to the start screen from each dashboard",
  async ({ page }) => {
    await fresh(page);
    await page.getByRole("button", { name: /I am a customer/ }).click();
    await page.getByRole("button", { name: /Sign in as\s*Nadia Aziz/ })
      .click();
    await page.getByRole("button", { name: "Switch view" }).click();
    await expect(page.getByRole("button", { name: /I am a customer/ }))
      .toBeVisible();
    await page.getByRole("button", { name: /I work at the brokerage/ })
      .click();
    await page.getByRole("button", { name: /Sign in as\s*Vikram/ }).click();
    await page.getByRole("button", { name: /Signed in as/ }).click();
    await page.getByRole("menuitem", { name: "Switch view" }).click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Sahra Demo Insurance Brokers" })).toBeVisible();
  });

test("a deep link and a stored sign-in skip the start screen",
  async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("signedIn", "gm"));
    await page.goto(`${BROKER}#/broker/renewals`);
    await expect(page.getByRole("button", { name: /I am a customer/ }))
      .toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
  });

test("the bank never shows the start screen", async ({ page }) => {
  await fresh(page, "/?tenant=zarqan");
  await expect(page.getByRole("button", { name: /I am a customer/ }))
    .toHaveCount(0);
  await expect(page.getByRole("button", { name: /Sign in as/ }).first())
    .toBeVisible();
});

test("a new visitor goes to the online quote journey", async ({ page }) => {
  await fresh(page);
  await page.getByRole("button", { name: /I am a customer/ }).click();
  const motor = page.getByRole("link", { name: "Get a motor quote" });
  await expect(motor).toHaveAttribute("href", "#/get-quote/motor");
  await motor.click();
  await expect(page.getByRole("button", { name: /Sign in as/ }))
    .toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  expect(await noSideways(page)).toBe(true);
});
