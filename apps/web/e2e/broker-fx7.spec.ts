import { pastStart } from "./broker-start-helpers";
import { expect, test, type Page } from "@playwright/test";

/**
 * FX7, the health purchase and the campaign links: a recipient's
 * personal link greets them and fills the form, and the campaign's
 * results count it; nothing is chosen for the buyer; the comparison is
 * readable on a phone; a "yes" purchase is held premium for finance
 * and a plain status for the buyer; no raw token is ever shown.
 */
const BROKER = "/?tenant=sahra";
const LINK = `${BROKER}#/get-quote/health`;

async function signInAs(page: Page, who: string): Promise<void> {
  await page.goto(BROKER);
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

async function pick(page: Page, salary = "middle"): Promise<void> {
  await page.getByLabel("Your name").fill("Omar Demo");
  await page.getByLabel("Email").fill("omar@example.test");
  await page.getByLabel("Phone").fill("+971 50 555 0188");
  const me = page.locator('[data-person="p1"]');
  await me.getByLabel("Date of birth").fill("1986-03-12");
  await me.getByLabel("Gender").selectOption("male");
  await page.getByLabel("Nationality group").selectOption("arab");
  await page.getByLabel("Your monthly salary").selectOption(salary);
  await page.getByRole("button", { name: "See plans" }).click();
}

async function payWith(page: Page, yes: string[]): Promise<void> {
  await page.getByRole("button", { name: "Choose this plan" }).first()
    .click();
  for (const q of ["treated", "regular", "pregnant", "planned",
    "declined"]) {
    await page.locator(`[data-question="${q}"]`)
      .getByLabel(yes.includes(q) ? "Yes" : "No").check();
  }
  await page.getByRole("button", { name: "Review and pay" }).click();
  await page.getByRole("button", { name: /Pay AED/ }).click();
}

test("nothing is chosen for the buyer, and the form says what to pick",
  async ({ page }) => {
    await page.goto(LINK);
    const me = page.locator('[data-person="p1"]');
    await expect(me.getByLabel("Gender")).toHaveValue("");
    await expect(page.getByLabel("Nationality group")).toHaveValue("");
    await expect(page.getByLabel("Your monthly salary")).toHaveValue("");
    await page.getByLabel("Your name").fill("Omar Demo");
    await page.getByLabel("Email").fill("omar@example.test");
    await page.getByLabel("Phone").fill("+971 50 555 0188");
    await me.getByLabel("Date of birth").fill("1986-03-12");
    await page.getByRole("button", { name: "See plans" }).click();
    await expect(page.getByRole("alert")).toContainText("gender");
    await page.getByRole("button", { name: "Add a child" }).click();
    const child = page.locator('[data-person="p2"]');
    await expect(child).toContainText("A date after today is not accepted");
  });

test("a campaign recipient's link greets them, fills the form and is " +
  "counted on the results", async ({ page }) => {
  await signInAs(page, "gm");
  await page.evaluate(() => { location.hash = "#/broker-campaigns/new"; });
  await page.getByLabel("Campaign name").fill("Family health, December");
  await page.getByLabel("Goal").selectOption("new-health");
  // The preview names the link and never shows the token.
  await expect(page.getByTestId("cmp-preview"))
    .toContainText("Personal quote link");
  await page.getByRole("button", { name: /^Send/ }).click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Family health, December" })).toBeVisible();
  const results = await page.evaluate(() => location.hash);
  await page.getByRole("button", { name: /^Sent \(/ }).click();
  const first = page.locator("li").filter({
    hasText: "Personal quote link" }).first();
  await expect(first).not.toContainText("qte_");
  const who = (await first.locator("span").first().textContent()) ?? "";
  const token = (await first.locator("button[data-link]")
    .getAttribute("data-link")) ?? "";
  expect(token).toMatch(/^#\/get-quote\/qte_[0-9a-f]{32}$/);
  await page.evaluate((h) => { location.hash = h; }, token);
  const first1 = who.trim().split(/\s+/)[0] ?? "";
  await expect(page.locator("[data-welcome]"))
    .toHaveText(`Welcome, ${first1}`);
  await expect(page.getByLabel("Your name")).toHaveValue(who.trim());
  await expect(page.getByLabel("Email")).toHaveValue(/@/);
  await expect(page.getByLabel("Phone")).toHaveValue(/\d/);
  await pick(page);
  await payWith(page, []);
  await expect(page.getByRole("heading", { name: "Your policy is issued" }))
    .toBeVisible();
  await page.evaluate((h) => { location.hash = h; }, results);
  for (const step of ["Opened", "Started the form", "Saw quotes",
    "Bought"]) {
    await expect(page.getByRole("button", { name: new RegExp(
      `^${step} \\(1\\)`) })).toBeVisible();
  }
});

test("a yes purchase: finance sees held premium and the receipt says " +
  "Total paid", async ({ page }) => {
  await signInAs(page, "gm");
  await page.goto(LINK);
  await pick(page);
  await payWith(page, ["regular"]);
  await expect(page.getByRole("heading",
    { name: "With the insurer for review" })).toBeVisible();
  await expect(page.getByText("Total paid")).toBeVisible();
  await page.evaluate(() => { location.hash = "#/bkprem/premiums"; });
  await expect(page.getByText("Premium held").first()).toBeVisible();
  await expect(page.getByText(/refunded in full/).first()).toBeVisible();
});

test("the buyer's My cover and Documents after a yes purchase",
  async ({ page }) => {
    await page.goto(LINK);
    await pick(page);
    await payWith(page, ["regular"]);
    await page.getByRole("button", { name: "Set up your app" }).click();
    await page.getByLabel("Password", { exact: true }).fill("demo-pass-1");
    await page.getByLabel("Type it again").fill("demo-pass-1");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel(/code/i).fill("482913");
    await page.getByRole("button", { name: /Finish/ }).click();
    await page.getByRole("button", { name: /Sign in/ }).click();
    await page.getByRole("link", { name: "My cover" }).click();
    await expect(page.getByText("Payment received. Your policy is with " +
      "the insurer; cards come when it is issued.").first()).toBeVisible();
    await expect(page.getByText("Not issued yet")).toHaveCount(0);
    await expect(page.getByTestId("insurance-card")).toHaveCount(0);
    await page.getByRole("link", { name: "Documents" }).click();
    const kinds = await page.getByLabel(/Kind|Paper|Type/).first()
      .locator("option").allTextContents();
    expect(kinds.join(" ")).not.toMatch(/Driving licence|Vehicle/);
  });

test.describe("the comparison on a phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("is readable: a hint, sticky labels, 44 px rows, a short page",
    async ({ page }) => {
      await page.goto(LINK);
      await pick(page);
      for (const id of ["najma-enhanced", "sadaf-enhanced",
        "hayat-premier"]) {
        const row = page.locator(`[data-plan="onl-${id}"] label`).last();
        const box = (await row.boundingBox())!;
        expect(box.height).toBeGreaterThanOrEqual(44);
        await page.locator(`[data-plan="onl-${id}"] input[type=checkbox]`)
          .check();
      }
      await page.getByRole("button", { name: /Compare 3 plans side by side/ })
        .last().click();
      await expect(page.locator('[data-compare="open"]')).toBeVisible();
      await expect(page.locator("[data-swipe-hint]")).toBeVisible();
      const label = page.locator('[data-compare="open"] th[scope="row"]')
        .first();
      expect(await label.evaluate((e) => getComputedStyle(e).position))
        .toBe("sticky");
      // The list is closed while comparing: the page stays short.
      await expect(page.locator("[data-plan]")).toHaveCount(0);
      const h = await page.evaluate(() =>
        document.documentElement.scrollHeight);
      expect(h).toBeLessThan(3500);
      expect(await page.evaluate(() => document.documentElement
        .scrollWidth <= window.innerWidth + 1)).toBe(true);
    });
});

test("one invoice number in the book's style, in the app and the " +
  "premium book, with the policy number on its row", async ({ page }) => {
  await page.goto(LINK);
  await pick(page);
  await payWith(page, []);
  await expect(page.getByText("RC-ON-0001").first()).toBeVisible();
  await page.getByRole("button", { name: "Set up your app" }).click();
  await page.getByLabel("Password", { exact: true }).fill("demo-pass-1");
  await page.getByLabel("Type it again").fill("demo-pass-1");
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByLabel(/code/i).fill("482913");
  await page.getByRole("button", { name: /Finish/ }).click();
  await page.getByRole("button", { name: /Sign in/ }).click();
  await page.getByRole("link", { name: "Payments" }).click();
  await expect(page.locator("main")).toContainText(/INV-2026-\d{5}/);
  const body = (await page.locator("main").textContent()) ?? "";
  const no = /INV-2026-\d{5}/.exec(body)?.[0];
  expect(body).not.toMatch(/INV-ON-|RC-OL-/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await pastStart(page, /Sign in as Yousef/);
  await page.getByRole("button", { name: /Sign in as Yousef/ }).click();
  await page.evaluate(() => { location.hash = "#/bkprem/premiums"; });
  const row = page.locator("li, tr").filter({ hasText: no! }).first();
  await expect(row).toContainText(/PN-MED-2026-0001/);
});
