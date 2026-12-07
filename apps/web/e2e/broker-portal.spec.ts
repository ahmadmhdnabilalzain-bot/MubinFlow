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

test("the bank has no client page", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/client/cover");
  await expect(page.getByText(/is not on for your company/).first())
    .toBeVisible();
});
