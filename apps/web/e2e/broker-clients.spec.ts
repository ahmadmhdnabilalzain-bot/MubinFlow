import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { expect, test, type Page } from "@playwright/test";
import { crossSellOf, pastDueOf, policiesOf, scopeOf }
  from "../src/broker-clients/model";

/**
 * Broker client 360 (W1): the list, one profile, a record page and the
 * message timeline, as the seats that may open them, at desktop and phone.
 * The broker company is `?tenant=sahra`; a bank company never shows the
 * pages. Tariq Aziz (cli-021) is the sample client for the record and
 * message pages. The overdue client and its figure are read from the
 * data set through the module's own selector (pastDueOf), never typed
 * in: the invoice states move with the data.
 */
const LIST = "/?tenant=sahra#/broker/clients";
const TARIQ = "/?tenant=sahra#/broker/clients/cli-021";

/** The first client (no household, so its page reads only itself) that
 * the Client 360 selector says has money past due. `mine` narrows to a
 * salesperson's own clients (OB1). */
function overdueClient(mine: (c: { handler: string }) => boolean =
  () => true): { id: string; name: string; money: string } {
  const book = buildBrokerBook();
  for (const c of book.clients) {
    if (c.householdId !== undefined || !mine(c)) continue;
    const pd = pastDueOf(book, new Set(scopeOf(book, c).map((x) => x.id)));
    if (pd === null) continue;
    const money = new Intl.NumberFormat("en-AE", { minimumFractionDigits: 2,
      maximumFractionDigits: 2 }).format(Number(pd.total) / 100);
    return { id: c.id, name: c.name, money };
  }
  throw new Error("the data set has no client with a premium past due");
}
const OVERDUE = overdueClient();
const OVERDUE_URL = `/?tenant=sahra#/broker/clients/${OVERDUE.id}`;
const OVERDUE_FIGURE = new RegExp(OVERDUE.money.replace(/[.,]/g, "\\$&"));

/** The employee seat is a salesperson (OB1): Jerome Castillo, the
 * account handler AH-01, sees only his own clients, so his sample
 * client, his overdue client and his figure come from his own book. */
const MINE = (c: { handler: string }): boolean => c.handler === "AH-01";
const MY_OVERDUE = overdueClient(MINE);
const MY_FIGURE = new RegExp(MY_OVERDUE.money.replace(/[.,]/g, "\\$&"));
/** A client of theirs with a cross-sell offer, like Tariq Aziz. */
const MY_SAMPLE = (() => {
  const book = buildBrokerBook();
  return book.clients.find((c) => MINE(c) && c.householdId === undefined
    && crossSellOf(policiesOf(book, new Set(scopeOf(book, c)
      .map((x) => x.id)))).length > 0)!;
})();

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
    const own = role === "employee";
    const sample = own ? MY_SAMPLE.name : "Tariq Aziz";
    const sampleUrl = own ? `/?tenant=sahra#/broker/clients/${MY_SAMPLE.id}`
      : TARIQ;
    const overdue = own ? MY_OVERDUE : OVERDUE;
    await seat(page, role);
    await page.goto(LIST);
    await expect(page.getByRole("heading", { level: 1, name: "Clients" }))
      .toBeVisible();
    await expect(page.getByRole("link", { name: sample }).first())
      .toBeVisible();
    await noSideways(page);
    await page.goto(own ? `/?tenant=sahra#/broker/clients/${overdue.id}`
      : OVERDUE_URL);
    await expect(page.getByRole("heading", { level: 1,
      name: overdue.name })).toBeVisible();
    await expect(page.getByText("Premium overdue")).toBeVisible();
    await expect(page.getByText(own ? MY_FIGURE : OVERDUE_FIGURE).first())
      .toBeVisible();
    await noSideways(page);
    await page.goto(sampleUrl);
    await expect(page.getByRole("heading", { level: 1,
      name: sample })).toBeVisible();
    await expect(page.getByText(/Offer (medical|motor)/)).toBeVisible();
    await noSideways(page);
  });
}

test("a policy row opens its own page and the way back works",
  async ({ page }) => {
    await seat(page, "gm");
    await page.goto(TARIQ);
    await page.getByRole("link", { name: /Ends \d/ }).first().click();
    await expect(page).toHaveURL(/\/clients\/cli-021\/policy\//);
    await expect(page.getByText("Sum insured")).toBeVisible();
    await page.getByRole("link", { name: /Back to Tariq Aziz/ }).first()
      .click();
    await expect(page.getByRole("heading", { level: 1,
      name: "Tariq Aziz" })).toBeVisible();
  });

test("the message timeline links to the full list", async ({ page }) => {
  await seat(page, "gm");
  await page.goto(TARIQ);
  await expect(page.getByText("Demo: messages are simulated.").first())
    .toBeVisible();
  await page.getByRole("link", { name: /All \d+ messages/ }).click();
  await expect(page).toHaveURL(/\/clients\/cli-021\/messages/);
  await expect(page.getByRole("heading", { level: 1,
    name: /Latest messages: Tariq Aziz/ })).toBeVisible();
});

test("the list searches by name",
  async ({ page }) => {
    await seat(page, "gm");
    await page.goto(LIST);
    await page.getByRole("searchbox").fill("Tariq");
    await expect(page.getByRole("link", { name: /Tariq Aziz/ }).first())
      .toBeVisible();
    await expect(page.getByRole("link", { name: /Harbour Demo/ }))
      .toHaveCount(0);
  });

test("Hide amounts masks the overdue figure", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "Hide amounts: top bar");
  await seat(page, "gm");
  await page.goto(OVERDUE_URL);
  await expect(page.getByText(OVERDUE_FIGURE).first()).toBeVisible();
  await page.getByRole("button", { name: /Hide amounts/ }).first().click();
  await expect(page.getByText(OVERDUE_FIGURE)).toHaveCount(0);
});

test("the IT seat is refused by link", async ({ page }) => {
  await seat(page, "it");
  await page.goto(OVERDUE_URL);
  await expect(page.getByRole("heading", { level: 1,
    name: OVERDUE.name })).toHaveCount(0);
  await expect(page.getByText(OVERDUE_FIGURE)).toHaveCount(0);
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
