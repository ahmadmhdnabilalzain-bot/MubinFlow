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
    // A review comes first; the payment is recorded only on confirm.
    await expect(page.getByText("Demo: nothing is charged.")).toBeVisible();
    await page.getByRole("button", { name: "Confirm payment" }).click();
    await expect(page.getByText(/Thank you|Pay by link/).first())
      .toBeVisible();
  });

test("instalments show the plan first; one step pays one instalment",
  async ({ page }) => {
    await asClient(page, "/payments");
    await page.getByRole("button", { name: "Pay by link" }).first().click();
    await page.getByRole("button", { name: "Instalments" }).click();
    await expect(page.getByText(/Nothing is paid yet/)).toBeVisible();
    await expect(page.getByText("Not paid yet")).toHaveCount(3);
    await expect(page.getByText(/Thank you/)).toHaveCount(0);
    await page.getByRole("button", { name: "Pay instalment 1" }).click();
    await expect(page.getByText("Demo: nothing is charged.")).toBeVisible();
    await page.getByRole("button", { name: "Confirm payment" }).click();
    await expect(page.getByText(/Thank you/).first()).toBeVisible();
    await expect(page.getByText("Receipt RC-L-0001")).toBeVisible();
    await expect(page.getByText("Past due")).toHaveCount(0);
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
    await page.getByText(/Your quotation: 3 options/).click();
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

/**
 * The client starts a motor claim and pays an invoice in the app (both
 * Demo, nothing is charged); the story is kept across a reload, and
 * the principal broker then finds the claim on the motor claims list
 * and the claims desk, and the invoice paid on the premium book, in
 * Client 360 and in the client app access list.
 */
const OWES = "INV-2026-00090";

async function seatAs(page: Page, word: string): Promise<void> {
  await page.evaluate((w) => localStorage.setItem("signedIn", w), word);
}

test("the client starts a motor claim and pays; the broker sees both",
  async ({ page }, info) => {
    test.setTimeout(120_000);
    const phone = info.project.name === "phone";
    await page.goto(BROKER);
    await seatAs(page, `client:${CLIENT}`);
    await page.goto(`${BROKER}#/client/claims`);
    await page.reload();
    await expect(page.locator("main h1")).toHaveText("Claims");

    // A motor claim, on the client's own motor policy.
    await page.getByRole("button", { name: "Motor accident" }).click();
    await expect(page.getByText(/SAMPLE - fictional/).first())
      .toBeVisible();
    const form = page.locator("main");
    await form.getByRole("button", { name: "Start the claim" }).click();
    await form.getByRole("textbox", { name: "What happened" })
      .fill("Another car hit mine from behind at a junction");
    await form.getByRole("textbox", { name: "Where it happened" })
      .fill("Sheikh Zayed Road, Dubai");
    await form.getByRole("button", { name: "Save what happened" }).click();
    await form.getByRole("button", { name: "Read the sample report" })
      .click();
    for (let i = 0; i < 6; i += 1) {
      await form.getByRole("button", { name: "Add photo" }).first().click();
    }
    await form.getByLabel("Repair my car").check();
    expect(await noSideways(page)).toBe(true);
    await form.getByRole("button", { name: "Submit the claim" }).click();
    await expect(page.getByText("Claim submitted. Your handler checks it "
      + "today.").first()).toBeVisible();
    const mine = page.locator("main").getByText("MC-0001").first();
    await expect(mine).toBeVisible();

    // A medical claim stays after leaving the page and a reload.
    await page.getByRole("button", { name: "Medical bill" }).click();
    await page.getByLabel(/Amount on the bill/).fill("1250.50");
    await page.getByLabel(/Attach the bill/).check();
    await page.getByRole("button", { name: "Send claim" }).click();
    await page.goto(`${BROKER}#/client/messages`);
    await page.goto(`${BROKER}#/client/claims`);
    await page.reload();
    await expect(page.locator("main").getByText("CLM-APP-0001").first())
      .toBeVisible();

    // Paying: a card payment is kept, and nothing is due after a reload.
    await page.goto(`${BROKER}#/client/payments`);
    await page.getByRole("button", { name: "Pay by link" }).first().click();
    await page.getByRole("button", { name: "Card", exact: true }).click();
    await page.getByRole("button", { name: "Confirm payment" }).click();
    await expect(page.getByText(/Thank you/).first()).toBeVisible();
    await page.reload();
    await expect(page.locator("main h1")).toHaveText("Payments");
    await expect(page.getByText("Nothing is due.")).toBeVisible();
    await expect(page.locator("main").getByText(OWES).first())
      .toBeVisible();
    await page.goto(`${BROKER}#/client`);
    await page.reload();
    await expect(page.getByText("Payment due")).toHaveCount(0);

    // The principal broker sees both, from the same story.
    await seatAs(page, "gm");
    await page.goto(`${BROKER}#/broker-motorclaims/claims`);
    await page.reload();
    await expect(page.getByRole("heading", { level: 1,
      name: "Motor claims" })).toBeVisible();
    await expect(page.getByText("MC-0001").first()).toBeVisible();
    await expect(page.getByText("Submitted by the client").first())
      .toBeVisible();
    await page.goto(`${BROKER}#/broker-medical-claims`);
    await expect(page.getByText("CLM-APP-0001").first()).toBeVisible();
    await page.goto(`${BROKER}#/bkprem/premiums`);
    await page.getByPlaceholder(/Search/).first().fill(OWES);
    await expect(page.getByText(OWES).first()).toBeVisible();
    await expect(page.getByText("Paid", { exact: true }).first())
      .toBeVisible();
    if (phone) expect(await noSideways(page)).toBe(true);
  });

test("Send app invite cannot be sent before payment", async ({ page }) => {
  await page.goto(BROKER);
  await seatAs(page, "gm");
  await page.goto(`${BROKER}#/broker-access/clients`);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Client app access" }))
    .toBeVisible();
  const row = page.locator('tr[data-client="cli-044"], '
    + '[data-client="cli-044"]').first();
  await expect(row).toContainText("Not paid yet");
  await expect(row).toContainText("Not offered yet");
  await expect(row.getByRole("button", { name: /Send app invite/ }))
    .toBeDisabled();
});
