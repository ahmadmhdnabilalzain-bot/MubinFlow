import { pastStart } from "./broker-start-helpers";
import { expect, test, type Page } from "@playwright/test";

/**
 * The public health journey (broker edition): open the link, add a
 * family, compare plans, choose, answer, pay (Demo), then the client
 * app shows the members, the network, the benefits and how to claim;
 * the staff side tells one story. The bank has no such page.
 */
const LINK = "/?tenant=sahra#/get-quote/health";
const NO_SIDEWAYS = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth + 1);

async function fillWho(page: Page, salary = "middle"): Promise<void> {
  await page.getByLabel("Your name").fill("Omar Demo");
  await page.getByLabel("Email").fill("omar@example.test");
  await page.getByLabel("Phone").fill("+971 50 555 0188");
  const me = page.locator('[data-person="p1"]');
  await me.getByLabel("Date of birth").fill("1986-03-12");
  await me.getByLabel("Gender").selectOption("male");
  await page.getByLabel("Nationality group").selectOption("arab");
  await page.getByRole("button", { name: "Add a spouse" }).click();
  const sp = page.locator('[data-person="p2"]');
  await sp.getByLabel("Full name").fill("Huda Demo");
  await sp.getByLabel("Date of birth").fill("1990-07-02");
  await sp.getByLabel("Gender").selectOption("female");
  await page.getByRole("button", { name: "Add a child" }).click();
  const ch = page.locator('[data-person="p3"]');
  await ch.getByLabel("Full name").fill("Sami Demo");
  await ch.getByLabel("Date of birth").fill("2016-01-20");
  await ch.getByLabel("Gender").selectOption("male");
  await page.getByLabel("Your monthly salary").selectOption(salary);
  await page.getByRole("button", { name: "See plans" }).click();
}

async function answer(page: Page, yes: string[]): Promise<void> {
  for (const q of ["treated", "regular", "pregnant", "planned",
    "declined"]) {
    await page.locator(`[data-question="${q}"]`)
      .getByLabel(yes.includes(q) ? "Yes" : "No").check();
  }
}

async function toPay(page: Page, yes: string[]): Promise<void> {
  await page.goto(LINK);
  await fillWho(page);
  await expect(page.locator("[data-plan]")).toHaveCount(15);
  for (const id of ["najma-enhanced", "sadaf-enhanced", "hayat-premier"]) {
    await page.locator(`[data-plan="onl-${id}"] input[type=checkbox]`)
      .check();
  }
  await page.locator('[data-plan="onl-najma-enhanced"]')
    .getByRole("button", { name: "Why this price" }).click();
  await expect(page.locator('[data-why="onl-najma-enhanced"]'))
    .toContainText("Maternity loading");
  await page.getByRole("button", { name: /Compare 3 plans side by side/ })
    .last().click();
  await expect(page.locator('[data-compare="open"]')).toBeVisible();
  await page.locator('[data-compare="open"]')
    .getByRole("button", { name: "Choose this plan" }).first().click();
  await answer(page, yes);
  await page.getByRole("button", { name: "Review and pay" }).click();
  await page.getByRole("button", { name: /Pay AED/ }).click();
}

test("link to policy, client app and staff story", async ({ page }) => {
  await toPay(page, []);
  await expect(page.getByRole("heading", { name: "Your policy is issued" }))
    .toBeVisible();
  await expect(page.locator("[data-ecard]")).toHaveCount(3);
  await expect(page.getByText("SAMPLE - fictional").first()).toBeVisible();
  await page.getByRole("button", { name: "Set up your app" }).click();
  await page.getByLabel("Password", { exact: true }).fill("demo-pass-1");
  await page.getByLabel("Type it again").fill("demo-pass-1");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/code/i).fill("482913");
  await page.getByRole("button", { name: /Finish/ }).click();
  await page.getByRole("button", { name: /Sign in/ }).click();
  await expect(page.getByRole("heading", { name: "Welcome, Omar Demo" }))
    .toBeVisible();
  await page.getByRole("link", { name: "My cover" }).click();
  await expect(page.getByText("Annual limit per person",
    { exact: true })).toBeVisible();
  await expect(page.getByText("Huda Demo").first()).toBeVisible();
  await expect(page.getByTestId("how-to-claim")).toContainText(
    "ask for pre-authorisation");
  await expect(page.getByText(/Demo Hospital|Demo Clinic/).first())
    .toBeVisible();
  await page.getByRole("button", { name: "Sign out" }).click();
  await pastStart(page, /Sign in as Yousef/);
  await page.getByRole("button", { name: /Sign in as Yousef/ }).click();
  await page.evaluate(() => { location.hash = "#/crm/leads"; });
  await expect(page.getByText(/Online quote · /).first()).toBeVisible();
  await page.evaluate(() => { location.hash = "#/broker/clients"; });
  await expect(page.getByText("Omar Demo").first()).toBeVisible();
});

test("a yes keeps the policy with the insurer and tasks the handler",
  async ({ page }) => {
    await toPay(page, ["regular"]);
    await expect(page.getByRole("heading",
      { name: "With the insurer for review" })).toBeVisible();
    await expect(page.locator("[data-ecard]")).toHaveCount(0);
    await page.evaluate(() => { location.hash = "#/crm/activities"; });
    await expect(page.getByText(/Send the declaration to the insurer/)
      .first()).toBeVisible();
  });

test("a lower salary sees basic plans only, and 390 px has no " +
  "sideways scroll", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(LINK);
  expect(await NO_SIDEWAYS(page)).toBe(true);
  await fillWho(page, "lower");
  await expect(page.locator("[data-plan]")).toHaveCount(5);
  await expect(page.locator("[data-plan]").first())
    .toContainText("Basic Care");
  expect(await NO_SIDEWAYS(page)).toBe(true);
});

test("the bank has no quote journey", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/get-quote/health");
  await expect(page.getByText("Compare health insurance plans"))
    .toHaveCount(0);
});
