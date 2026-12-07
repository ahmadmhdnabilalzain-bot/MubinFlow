import { expect, test, type Page } from "@playwright/test";

/**
 * Broker client 360 (W1): the list, one profile, a record page and the
 * message timeline, as the seats that may open them, at desktop and phone.
 * The broker company is `?tenant=sahra`; a bank company never shows the
 * pages. Figures: Layla Iyer (cli-102) has AED 5,176.50 overdue.
 */
const LIST = "/?tenant=sahra#/broker/clients";
const PROFILE = "/?tenant=sahra#/broker/clients/cli-102";

async function seat(page: Page, role: string): Promise<void> {
  await page.addInitScript((r) => localStorage.setItem("signedIn", r), role);
}

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

for (const role of ["gm", "manager", "employee", "hr"]) {
  test(`${role} opens the client list and a profile`, async ({ page }) => {
    await seat(page, role);
    await page.goto(LIST);
    await expect(page.getByRole("heading", { level: 1, name: "Clients" }))
      .toBeVisible();
    await expect(page.getByRole("link", { name: /Layla Iyer/ }).first())
      .toBeVisible();
    await noSideways(page);
    await page.goto(PROFILE);
    await expect(page.getByRole("heading", { level: 1,
      name: "Layla Iyer" })).toBeVisible();
    await expect(page.getByText("Premium overdue")).toBeVisible();
    await expect(page.getByText(/5,176\.50/).first()).toBeVisible();
    await expect(page.getByText(/Offer (medical|motor)/)).toBeVisible();
    await noSideways(page);
  });
}

test("a policy row opens its own page and the way back works",
  async ({ page }) => {
    await seat(page, "gm");
    await page.goto(PROFILE);
    await page.getByRole("link", { name: /Ends 20/ }).first().click();
    await expect(page).toHaveURL(/\/clients\/cli-102\/policy\//);
    await expect(page.getByText("Sum insured")).toBeVisible();
    await page.getByRole("link", { name: /Back to Layla Iyer/ }).first()
      .click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Layla Iyer" })).toBeVisible();
  });

test("the message timeline links to the full list", async ({ page }) => {
  await seat(page, "gm");
  await page.goto(PROFILE);
  await expect(page.getByText("Demo: messages are simulated.").first())
    .toBeVisible();
  await page.getByRole("link", { name: /All \d+ messages/ }).click();
  await expect(page).toHaveURL(/\/clients\/cli-102\/messages/);
  await expect(page.getByRole("heading", { level: 1,
    name: /Latest messages: Layla Iyer/ })).toBeVisible();
});

test("the list searches by name",
  async ({ page }) => {
    await seat(page, "gm");
    await page.goto(LIST);
    await page.getByRole("searchbox").fill("Layla");
    await expect(page.getByRole("link", { name: /Layla Iyer/ }).first())
      .toBeVisible();
    await expect(page.getByRole("link", { name: /Harbour Demo/ }))
      .toHaveCount(0);
  });

test("Hide amounts masks the overdue figure", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await seat(page, "gm");
  await page.goto(PROFILE);
  await expect(page.getByText(/5,176\.50/).first()).toBeVisible();
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.getByText(/5,176\.50/)).toHaveCount(0);
});

test("the IT seat is refused by link", async ({ page }) => {
  await seat(page, "it");
  await page.goto(PROFILE);
  await expect(page.getByRole("heading", { level: 1, name: "Layla Iyer" }))
    .toHaveCount(0);
  await expect(page.getByText(/5,176\.50/)).toHaveCount(0);
  await page.goto(LIST);
  await expect(page.getByRole("heading", { level: 1, name: "Clients" }))
    .toHaveCount(0);
});

test("a bank company never shows a broker page", async ({ page }) => {
  await seat(page, "gm");
  await page.goto("/?tenant=zarqan#/broker/clients");
  await expect(page.getByRole("heading", { level: 1, name: "Clients" }))
    .toHaveCount(0);
  await expect(page.getByText(/not on for your company/i).first())
    .toBeVisible();
  await expect(page.getByRole("link", { name: /^Clients$/ }))
    .toHaveCount(0);
});
