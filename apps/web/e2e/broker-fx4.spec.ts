import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { expect, test, type Page } from "@playwright/test";

/**
 * FX4: the customer app's walk fixes (AW11 findings 2, 11, 12, 13, 14,
 * 17, 18, 19), one check each on the page itself. The data and the PDF
 * text are checked in tests/unit/broker-fx4.test.ts. Runs on the broker
 * company (`?tenant=sahra`) as Faisal Barakat (a motor and a medical
 * policy).
 */
const book = buildBrokerBook();
const CLIENT = "cli-053";
const emirate = book.clients.find((c) => c.id === CLIENT)!.emirate;
const BROKER = "/?tenant=sahra";
const REFUSED = "This page is not part of your account";

async function asClient(page: Page, path = ""): Promise<void> {
  await page.addInitScript((id) => localStorage.setItem("signedIn",
    `client:${id}`), CLIENT);
  await page.goto(`${BROKER}#/client${path}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const main = async (page: Page): Promise<string> =>
  (await page.locator("main").innerText()).replace(/\s+/g, " ");

test("Home: the hospital and garage tile opens the network",
  async ({ page }) => {
  await asClient(page);
  await page.getByRole("link", { name: /Find a hospital or garage/ }).click();
  await expect(page).toHaveURL(/#\/client\/cover\/network$/);
  expect(await main(page)).not.toContain(REFUSED);
  const head = page.getByRole("heading", { name: "My network" });
  await expect(head).toBeVisible();
  await expect(head).toBeInViewport();
  // The network route shows the whole network: hospitals and garages.
  const text = await main(page);
  expect(text).toContain("Medical network");
  expect(text).toContain("Garages near me");
});

test("Home: the assistant tile opens the assistant, no Coming next",
  async ({ page }) => {
    await asClient(page);
    expect(await main(page)).not.toContain("Coming next");
    await page.getByRole("link", { name: /Ask the assistant/ }).click();
    await expect(page.getByTestId("ask-panel")).toBeVisible();
    await expect(page).toHaveURL(/#\/client$/);
  });

test("at 390 the floating Ask covers no card and Close fits",
  async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await asClient(page);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const fab = await page.getByTestId("ask-open").boundingBox();
    const last = await page.locator("main").evaluate((el) => {
      const kids = [...el.querySelectorAll("li, p, dl, section")];
      return Math.max(...kids.map((k) => k.getBoundingClientRect().bottom));
    });
    expect(fab).not.toBeNull();
    expect(last).toBeLessThanOrEqual(fab!.y);
    await page.getByTestId("ask-open").click();
    const close = page.getByRole("button", { name: "Close" });
    expect(await close.evaluate((b) => b.scrollWidth <= b.clientWidth))
      .toBe(true);
    const box = (await close.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(390);
  });

test("My cover: hospitals under the medical policy, garages under the motor",
  async ({ page }) => {
    await asClient(page, "/cover");
    const pick = page.getByRole("group", { name: "Policy" });
    await pick.getByRole("button", { name: /^Medical/ }).first().click();
    let text = await main(page);
    expect(text).toContain("Medical network");
    expect(text).not.toContain("Garages near me");
    await pick.getByRole("button", { name: /^Motor/ }).first().click();
    text = await main(page);
    expect(text).toContain("Garages near me");
    expect(text).not.toContain("Medical network");
    await expect(page.getByLabel("Emirate")).toHaveValue(emirate);
  });

test("My cover: the excess row is Excess, with its rule beside it",
  async ({ page }) => {
    await asClient(page, "/cover");
    await page.getByRole("group", { name: "Policy" })
      .getByRole("button", { name: /^Motor/ }).first().click();
    const text = await main(page);
    expect(text).not.toContain("on each claim");
    // Money prints its amount twice (the screen's and the reader's).
    expect(text).toMatch(new RegExp("Excess AED [\\d,.]+ (AED [\\d,.]+ )?"
      + "The excess applies (only when you are at fault|on every claim)"));
  });

test("Documents: each paper names its holder, one heading to add",
  async ({ page }) => {
  await asClient(page, "/documents");
  const papers = page.getByRole("region", { name: "My papers" })
    .getByRole("listitem");
  const n = await papers.count();
  expect(n).toBeGreaterThan(0);
  for (let i = 0; i < n; i++) {
    await expect(papers.nth(i)).toContainText(/Holder: \S+/);
  }
  await expect(page.getByRole("heading", { name: /Add a paper/ }))
    .toHaveCount(1);
  const add = page.getByRole("region", { name: "Add a paper to your file" });
  await expect(add.getByRole("heading", { name: "Emirates ID" }))
    .toHaveCount(0);
});

test("Messages: a note written in the app is labelled App and Demo",
  async ({ page }) => {
    await asClient(page, "/messages");
    await page.getByLabel("Write to your account handler")
      .fill("Please send me my medical card again.");
    await page.getByRole("button", { name: "Send" }).click();
    const sent = page.locator("div", { hasText:
      "Please send me my medical card again." }).last();
    await expect(sent).toContainText("You, App");
    await expect(sent).toContainText("Demo: nothing was sent");
    await expect(sent).toContainText("within one working day");
    const text = await main(page);
    expect(text).not.toContain("I will pay today");
    expect(text).not.toMatch(/Phone call\s*(You|Your handler)/);
  });
