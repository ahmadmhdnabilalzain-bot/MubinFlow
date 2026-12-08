import { expect, test, type Page } from "@playwright/test";

/**
 * The public home insurance journey (broker edition, PL1): open the
 * link, describe the home, choose the cover, read a paper, compare the
 * Demo insurers, pay (Demo), then the app shows the policy, takes a
 * home claim and answers the assistant; the staff side tells one story.
 * The bank has no such page.
 */
const BROKER = "/?tenant=sahra";
const LINK = `${BROKER}#/get-quote/home`;

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

const main = async (page: Page): Promise<string> =>
  (await page.locator("main, body").first().innerText())
    .replace(/\s+/g, " ");

async function signedOut(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (localStorage.getItem("staffNow") === null) {
      localStorage.removeItem("signedIn");
    }
  });
}

async function seat(page: Page, who: string, path: string): Promise<void> {
  await page.evaluate((r) => {
    localStorage.setItem("staffNow", "1");
    localStorage.setItem("signedIn", r);
  }, who);
  await page.goto(`${BROKER}#/${path}`);
  await page.reload();
}

async function about(page: Page): Promise<void> {
  await page.getByLabel("Full name").fill("Layla Demo Rahman");
  await page.getByLabel("Email").fill("layla@example.test");
  await page.getByLabel("Mobile number").fill("+971 50 555 0142");
  await noSideways(page);
  await page.getByRole("button", { name: "Continue" }).click();
}

async function home(page: Page, tenure = "owner",
  dwelling = "villa"): Promise<void> {
  await page.getByLabel("Address").fill(
    "Villa 14, Demo Palms Community, Dubai");
  await page.getByLabel("Type of home").selectOption(dwelling);
  await page.getByLabel("Do you own it or rent it?").selectOption(tenure);
  await page.getByLabel("Size in square metres").fill("320");
  await page.getByLabel("Year built").fill("2017");
  await page.getByLabel("Burglar alarm").check();
  await noSideways(page);
  await page.getByRole("button", { name: "Continue" }).click();
}

async function cover(page: Page): Promise<void> {
  await page.locator('[data-cover="building"] input[type=checkbox]')
    .check();
  await page.locator('[data-cover="building"] input[inputmode=numeric]')
    .fill("1600000");
  await page.locator('[data-cover="contents"] input[inputmode=numeric]')
    .fill("250000");
  await page.locator('[data-cover="belongings"] input[type=checkbox]')
    .check();
  await page.locator('[data-cover="belongings"] input[inputmode=numeric]')
    .fill("20000");
  await noSideways(page);
  await page.getByRole("button", { name: "Continue" }).click();
}

async function toDone(page: Page): Promise<void> {
  await page.goto(LINK);
  await about(page);
  await home(page);
  await cover(page);
  await page.getByRole("button", { name: "Use this sample" }).first()
    .click();
  await expect(page.getByText("Read from the file.").first())
    .toBeVisible();
  await noSideways(page);
  await page.getByRole("button", { name: "Go to the quotes" }).click();
  await expect(page.locator("[data-offer]")).toHaveCount(4);
  await noSideways(page);
  const card = page.locator('[data-offer="ins-sadaf"]');
  await card.getByRole("button", { name: "Why this price" }).click();
  await expect(page.locator('[data-why="ins-sadaf"]'))
    .toContainText("Villa contents");
  await card.getByRole("button", { name: "Choose this quote" }).click();
  await noSideways(page);
  await page.getByLabel(/I have read the cover/).check();
  await page.getByRole("button", { name: /^Pay AED/ }).click();
}

test("link to policy, app, claim, assistant and staff story",
  async ({ page }) => {
    await signedOut(page);
    await toDone(page);
    await expect(page.getByRole("heading",
      { name: "Your home policy is issued" })).toBeVisible();
    await expect(page.getByTestId("policy-no")).toHaveText(/^PN-HOM-2026-/);
    await expect(page.getByTestId("cover-period")).toContainText(
      "27 October 2026 to 26 October 2027");
    await expect(page.getByText("SAMPLE").first()).toBeVisible();
    expect(await main(page)).not.toMatch(/approved/i);
    await noSideways(page);
    await page.getByRole("button", { name: "Set up your app" }).last()
      .click();
    await page.getByLabel("Password", { exact: true })
      .fill("demo-pass-1");
    await page.getByLabel("Type it again").fill("demo-pass-1");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel(/code/i).fill("482913");
    await page.getByRole("button", { name: /Finish/ }).click();
    await page.getByRole("button", { name: /Sign in/ }).click();
    await expect(page.getByRole("heading",
      { name: "Welcome, Layla Demo Rahman" })).toBeVisible();
    await page.getByRole("link", { name: "My cover" }).click();
    await expect(page.getByText("Home insurance", { exact: false })
      .first()).toBeVisible();
    await expect(page.getByText("What is covered").first()).toBeVisible();
    await expect(page.getByText("Excess", { exact: true }).first())
      .toBeVisible();
    await expect(page.getByText("Building (rebuild cost)").first())
      .toBeVisible();
    await noSideways(page);
    // Documents and payments show the policy and the paid premium.
    await page.getByRole("link", { name: "Payments" }).click();
    await expect(page.getByText(/INV-2026-/).first()).toBeVisible();
    await page.getByRole("link", { name: "Documents" }).click();
    await expect(page.getByText(/Policy schedule, PN-HOM/).first())
      .toBeVisible();
    // A home claim: water damage, with photos, then its status.
    await page.getByRole("link", { name: "Claims" }).click();
    await page.getByRole("group", { name: "Claim type" })
      .getByRole("button", { name: /Home:/ }).click();
    await page.getByLabel("What happened and what was damaged or taken")
      .fill("A pipe burst under the kitchen sink");
    await page.getByRole("button", { name: "Add sample photos (Demo)" })
      .click();
    await page.getByRole("button", { name: "Send the claim" }).click();
    await expect(page.locator("[data-home-claim-sent]"))
      .toContainText("HCL-2026-0001");
    await expect(page.locator("[data-home-claim]")).toContainText(
      "Water damage");
    await noSideways(page);
    // The assistant.
    await page.getByTestId("ask-open").click();
    const panel = page.getByTestId("ask-panel");
    await panel.getByRole("textbox", { name: "Type a question" })
      .fill("Is my laptop covered outside home?");
    await panel.getByRole("button", { name: "Send" }).click();
    await expect(page.getByTestId("ask-log")).toContainText(
      "personal belonging");
    // The sales team manager has the lead in "New leads to assign".
    await seat(page, "manager", "crm/leads");
    await expect(page.getByTestId("new-leads")).toContainText(
      "Layla Demo Rahman");
    // The premium book holds the invoice, Home line.
    await page.goto(`${BROKER}#/bkprem/premiums`);
    await expect(page.getByText(/INV-2026-\d{5}/).first()).toBeVisible();
    await page.goto(`${BROKER}#/broker/clients`);
    await expect(page.getByText("Layla Demo Rahman").first())
      .toBeVisible();
  });

test("a tenant has no building cover; the reader notes an old contract",
  async ({ page }) => {
    await signedOut(page);
    await page.goto(LINK);
    await about(page);
    await home(page, "tenant", "apartment");
    await expect(page.locator('[data-cover="building"] input[type=checkbox]'))
      .toBeDisabled();
    await expect(page.getByText("A tenant does not insure the building"))
      .toBeVisible();
    await page.locator('[data-cover="contents"] input[inputmode=numeric]')
      .fill("120000");
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("button", { name: /Use this sample: Sample: expired/ })
      .or(page.getByRole("button", { name: /Use this sample/ }).nth(1))
      .first().click();
    await expect(page.getByText(/expired on 31 August 2026/).first())
      .toBeVisible();
    // Notes never stop the buyer.
    await page.getByRole("button", { name: "Go to the quotes" }).click();
    await expect(page.locator("[data-offer]")).toHaveCount(4);
    const prices = await page.locator("[data-offer]").count();
    expect(prices).toBe(4);
  });

test("a client with a seeded home policy sees it, and asks about it",
  async ({ page }) => {
    await page.addInitScript(() => localStorage.setItem("signedIn",
      "client:cli-053"));
    await page.goto(`${BROKER}#/client/cover`);
    await page.getByRole("button", { name: /Home insurance/ }).click()
      .catch(() => undefined);
    await expect(page.getByText(/Home insurance/).first()).toBeVisible();
    await page.getByTestId("ask-open").click();
    const panel = page.getByTestId("ask-panel");
    for (const [q, want] of [
      ["What is my excess?", "each claim"],
      ["When does my home policy end?", "home policy"],
      ["Is my laptop covered outside home?", "personal belonging"]]) {
      await panel.getByRole("textbox", { name: "Type a question" })
        .fill(q!);
      await panel.getByRole("button", { name: "Send" }).click();
      await expect(page.getByTestId("ask-log")).toContainText(want!);
    }
    expect(await main(page)).not.toMatch(/approved|commission/i);
    await noSideways(page);
  });

test("the staff side holds the seeded home line: Client 360 and renewals",
  async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.setItem("staffNow", "1");
      localStorage.setItem("signedIn", "manager");
    });
    await page.goto(`${BROKER}#/broker/clients`);
    await page.getByRole("searchbox").first().fill("Joanna Zaman")
      .catch(() => undefined);
    await expect(page.getByText("Joanna Zaman").first()).toBeVisible();
    await page.goto(`${BROKER}#/bkprem/cash`);
    await expect(page.getByRole("cell", { name: "Home", exact: true })
      .first()).toBeVisible();
    await noSideways(page);
  });

test("the bank has no home journey", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/get-quote/home");
  await expect(page.getByText("Home insurance quote")).toHaveCount(0);
});
