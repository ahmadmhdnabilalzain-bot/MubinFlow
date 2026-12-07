import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { pastStart } from "./broker-start-helpers";
import { expect, test, type Page } from "@playwright/test";

/**
 * Whose book is it (broker edition, OB1). The sales team manager gives a
 * new online lead to a salesperson; signed in as that salesperson the
 * lead and its client show, and another salesperson's client is refused.
 * The broker company is `?tenant=sahra`. Salespeople sign in by their
 * roster id (the sign-in screen lists them by name).
 */
const BROKER = "/?tenant=sahra";
const AISHA = "emp-019";
const OPEN = `${BROKER}#/get-quote/motor`;

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

const main = async (page: Page): Promise<string> =>
  (await page.locator("main").first().innerText()).replace(/\s+/g, " ");

async function visitor(page: Page): Promise<void> {
  await page.addInitScript(() => {
    if (localStorage.getItem("staffNow") === null) {
      localStorage.removeItem("signedIn");
    }
  });
}

/** Sign in as a staff seat from the next load. */
async function asStaff(page: Page, seat: string, path: string)
  : Promise<void> {
  await page.evaluate((r) => {
    localStorage.setItem("staffNow", "1");
    localStorage.setItem("signedIn", r);
  }, seat);
  await page.goto(`${BROKER}#/${path}`);
  await page.reload();
}

const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

/** The whole online journey to a paid policy (a new client and lead). */
async function buyOnline(page: Page): Promise<void> {
  await page.goto(OPEN);
  await h1(page, "About you");
  await page.getByLabel("Full name").fill("Mariam Al Demo");
  await page.getByLabel("Mobile number").fill("050 123 4567");
  await page.getByLabel("Email").fill("mariam@demo.example");
  await page.getByRole("button", { name: "Continue" }).click();
  await h1(page, "Your car");
  await page.getByRole("button", { name: /Upload registration card/ })
    .click();
  await page.getByRole("button", { name: /Upload test certificate/ })
    .click();
  await page.getByLabel("Date of birth").fill("1990-05-14");
  await page.getByLabel("Licence issue date").fill("2010-06-01");
  await page.getByLabel("Years without a claim").fill("3");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.locator("li[data-insurer]").first()
    .getByRole("button", { name: /Choose this quote/ }).click();
  await page.getByLabel("I have read the terms").check();
  await page.getByRole("button", { name: /Pay by card/ }).first().click();
  await page.getByRole("button", { name: /^Pay AED/ }).click();
  await h1(page, "Your policy is issued");
}

/** A client of the other account handler (AH-01), not Aisha's (AH-02). */
const THEIRS = buildBrokerBook().clients.find((c) =>
  c.handler === "AH-01")!;

test.describe("the sales team manager gives out a new online lead", () => {
  test("it is in the queue, then in the salesperson's book, with its " +
    "client; another salesperson's client is refused", async ({ page }) => {
    await visitor(page);
    await buyOnline(page);

    // The manager sees the queue on Home and on the leads page.
    await asStaff(page, "manager", "home");
    await expect(page.getByTestId("new-leads")).toContainText(
      "New leads to assign (1)");
    await expect(page.getByTestId("new-leads")).toContainText(
      "Mariam Al Demo");
    await page.goto(`${BROKER}#/crm/leads`);
    const queue = page.getByTestId("new-leads");
    await expect(queue).toContainText("New leads to assign (1)");
    await noSideways(page);
    await queue.getByRole("combobox").selectOption(AISHA);
    await queue.getByRole("button", { name: "Assign", exact: true })
      .click();
    await expect(queue).toContainText("New leads to assign (0)");
    await expect(queue).toContainText("No new leads are waiting.");

    // Jerome (the other account handler) sees neither lead nor client.
    await asStaff(page, "employee", "crm/leads");
    expect(await main(page)).not.toContain("Mariam Al Demo");
    await page.goto(`${BROKER}#/broker/clients`);
    await expect(page.getByRole("heading", { level: 1, name: "Clients" }))
      .toBeVisible();
    expect(await main(page)).not.toContain("Mariam Al Demo");

    // Aisha sees the lead, its client and her task.
    await asStaff(page, AISHA, "crm/leads");
    expect(await main(page)).toContain("Mariam Al Demo");
    await page.goto(`${BROKER}#/crm/activities`);
    expect(await main(page)).toContain("New lead: Mariam Al Demo");
    await page.goto(`${BROKER}#/broker/clients`);
    expect(await main(page)).toContain("Mariam Al Demo");
    expect(await main(page)).not.toContain(THEIRS.name);

    // Another salesperson's client is refused, plainly.
    await page.goto(`${BROKER}#/broker/clients/${THEIRS.id}`);
    await expect(page.getByTestId("book-refusal")).toContainText(
      new RegExp("This client is in .+'s book\\. Ask the sales team " +
        "manager to reassign it\\."));
    expect(await main(page)).not.toContain(THEIRS.phone);
    await noSideways(page);
  });

  test("the manager sees every client; a salesperson's list is shorter",
    async ({ page }) => {
      await page.goto(BROKER);
      await asStaff(page, "manager", "broker/clients");
      const rows = page.locator("main a[href*='broker/clients/cli-']");
      const count = async (): Promise<number> => {
        await expect(rows.first()).toBeVisible();
        return rows.count();
      };
      const all = await count();
      await asStaff(page, AISHA, "broker/clients");
      const mine = await count();
      expect(all).toBeGreaterThan(mine);
      expect(mine).toBeGreaterThan(0);
    });
});

test.describe("the sign-in screen names the team", () => {
  test("the sales team manager and the salespeople are listed by name",
    async ({ page }) => {
      await page.addInitScript(() => localStorage.removeItem("signedIn"));
      await page.goto(BROKER);
      // The full sign-in page: through the brokerage door and "More
      // sign-in options" (a producer is not on the door's cards).
      await pastStart(page, /Sign in as\s*Rakib/);
      const team = page.getByTestId("sales-team");
      await expect(team).toContainText("Aisha Al Muhairi");
      await expect(team).toContainText("Account handler");
      await expect(team).toContainText("Producer");
      await expect(page.getByRole("button", { name: /Vikram Menon/ }))
        .toBeVisible();
      await noSideways(page);
    });
});
