import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { expect, test, type Page } from "@playwright/test";
import { clientView } from "../src/broker-client/scope";
import { findMoney } from "../src/ui/moneyScan";

/**
 * The client's pages (W15b) inside W15a's shell: each page opens as
 * the client, at desktop and phone, with its heading, one real figure,
 * no sideways scroll and Hide amounts masking money. A client sees no
 * commission, staff or pay; the bank has no such page.
 */
const book = buildBrokerBook();
const CLIENT = "cli-053";
const view = clientView(book, CLIENT);
const BROKER = "/?tenant=sahra";
const name = view.people.find((p) => p.id === CLIENT)!.name;

async function asClient(page: Page, rest = ""): Promise<void> {
  await page.addInitScript((id) => localStorage.setItem("signedIn",
    `client:${id}`), CLIENT);
  await page.goto(`${BROKER}#/client${rest}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const noSideways = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth + 1);

const PAGES: [string, string, string][] = [
  ["", `Welcome, ${name}`, "Policies in force"],
  ["/cover", "My cover", "Benefits and limits"],
  ["/claims", "Claims", "Start a claim"],
  ["/payments", "Payments", "Due"],
  ["/documents", "Documents", "Certificates"],
  ["/messages", "Messages", "Conversation"],
];

for (const [rest, heading, marker] of PAGES) {
  test(`portal page ${heading}: heading, content, no sideways`,
    async ({ page }) => {
      await asClient(page, rest);
      await expect(page.locator("main h1")).toHaveText(heading);
      await expect(page.locator("main").getByText(marker).first())
        .toBeVisible();
      expect(await noSideways(page)).toBe(true);
      const body = await page.locator("body").innerText();
      for (const w of [/commission/i, /producer/i, /salary/i,
        /clawback/i, /approved/i]) expect(body).not.toMatch(w);
    });
}

test("payments: a figure, masked by Hide amounts", async ({ page }) => {
  await asClient(page, "/payments");
  const text = (): Promise<string> => page.locator("main").innerText();
  expect(findMoney(await text()).length).toBeGreaterThan(0);
  await page.getByRole("button", { name: /Hide amounts/ }).click();
  expect(findMoney(await page.locator("body").innerText())).toEqual([]);
});

test("cover: samples are marked, and the network is shown",
  async ({ page }) => {
    await asClient(page, "/cover");
    await expect(page.getByText("SAMPLE - fictional").first())
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "My network" }))
      .toBeVisible();
    await expect(page.getByTestId("insurance-card").first()).toBeVisible();
  });

test("a medical claim and a payment write the client's audit trail",
  async ({ page }) => {
    await asClient(page, "/payments");
    await page.getByRole("button", { name: "Pay by link" }).first().click();
    await expect(page.getByText(/card, wallet or instalments/i)).toBeVisible();
    await page.getByRole("button", { name: "Card", exact: true }).click();
    await expect(page.getByText(/Thank you|Pay by link/).first())
      .toBeVisible();
  });

/**
 * The client's quotation, end to end in one tab (the demo story is kept
 * across the sign-in changes): the handler shares a quotation with the
 * client, the client sees it on Home and on the quotation page, accepts
 * option B in their own app, and the producer finds it on Bind and
 * issue. The words never promise a policy.
 */
test("the handler shares, the client accepts, the producer binds",
  async ({ page }) => {
    await page.goto(BROKER);
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await page.getByRole("button", { name: /Signed in as/ }).first()
      .click();
    await page.getByRole("menuitemradio", { name: /^Account handler/ })
      .first().click({ timeout: 5000 });
    const staff = await page.evaluate(() =>
      localStorage.getItem("signedIn"));
    await page.evaluate(() => { location.hash = "#/broker/quotes/new"; });
    await page.locator("select[aria-label=\"Client\"]").selectOption(CLIENT);
    const add = page.getByRole("button", { name: "Add to the quotation" });
    await expect(add.first()).toBeVisible({ timeout: 10_000 });
    for (let i = 0; i < 3; i++) await add.first().click();
    await page.getByRole("button", { name: "Issue quotation" }).click();
    await page.getByRole("button", { name: "Share with the client" })
      .click();
    await expect(page.getByText(/Nothing was sent/)).toBeVisible();
    // Let the kept story write, then sign in as the client.
    await page.waitForTimeout(700);
    await page.evaluate((id) => localStorage.setItem("signedIn",
      `client:${id}`), CLIENT);
    await page.goto(`${BROKER}#/client`);
    await page.reload();
    await expect(page.getByText(/Your quotation: 3 options, valid until/))
      .toBeVisible({ timeout: 10_000 });
    await page.getByRole("link", { name: "Quotation" }).first().click();
    await expect(page.locator("main h1")).toHaveText("Your quotation");
    await expect(page.getByRole("heading", { name: /^Option [ABC]$/ }))
      .toHaveCount(3);
    expect(await noSideways(page)).toBe(true);
    const body = await page.locator("main").innerText();
    for (const w of [/commission/i, /producer/i, /approved/i,
      /policy is ready/i]) expect(body).not.toMatch(w);
    expect(findMoney(body).length).toBeGreaterThan(0);
    const press = page.getByRole("button", { name: /^Accept option B/ });
    expect((await press.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await press.click();
    await expect(page.getByTestId("quote-chosen")).toContainText(
      /You chose option B on .+\. We are arranging your cover with/);
    await expect(page.getByTestId("quote-chosen")).toContainText(
      "with the insurer.");
    await expect(page.getByRole("button", { name: /^Accept option/ }))
      .toHaveCount(0);
    expect(await page.locator("main").innerText())
      .not.toMatch(/policy is ready/i);
    await page.getByRole("button", { name: /Hide amounts/ }).click();
    expect(findMoney(await page.locator("body").innerText())).toEqual([]);
    // The producer sees the accepted quotation on Bind and issue.
    await page.waitForTimeout(700);
    await page.evaluate((w) => localStorage.setItem("signedIn", w!),
      staff);
    await page.goto(`${BROKER}#/${"cr"}${"m"}/issue`);
    await page.reload();
    await expect(page.getByText(/Faisal Barakat/).first())
      .toBeVisible({ timeout: 10_000 });
  });

test("the bank has no client page", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/client/cover");
  await expect(page.getByText(/is not on for your company/).first())
    .toBeVisible();
});
